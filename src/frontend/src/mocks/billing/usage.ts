import { fail, ok, unavailable } from '@/mocks/responses'
import { failing } from '@/mocks/mockFlags'
import { billingContent } from '@/features/billing/content'
import { usageContent } from '@/features/billing/components/usage/content'
import { chargeOf, entriesOfRecord, usageOfRecord, type BillingRecord } from './ledger'
import type { LedgerRow } from './sample'

const filters = ['all', 'charged', 'refunded', 'none']
export function csvCell(value: string | number): string {
  let text = String(value)
  if (/^[=+\-@\t\r\n]/.test(text)) text = "'" + text
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
export function usageResponse(
  path: string,
  params: URLSearchParams,
  record: BillingRecord,
  rows: LedgerRow[],
  now: number,
): Response {
  if (
    failing('usage') ||
    (path === '/api/me/usage' && params.has('history') && failing('usage-history')) ||
    (path !== '/api/me/usage' && failing('usage-entries'))
  )
    return unavailable()
  const cycle = params.get('cycle')
  const usage = usageOfRecord(record, rows, now, cycle)
  if (!usage && (cycle || path === '/api/me/usage'))
    return fail(404, 'NOT_FOUND', 'Cycle not found')
  if (path === '/api/me/usage') return ok(usage)
  const filter = params.get('filter') || 'all'
  const day = params.get('day')
  if (!filters.includes(filter)) return fail(400, 'VALIDATION_FAILED', 'Invalid filter')
  if (
    day &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !usage ||
      day < usage.cycle.from ||
      day > usage.cycle.to ||
      Number.isNaN(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day)
  )
    return fail(400, 'VALIDATION_FAILED', 'Invalid day')
  const q = (params.get('q') || '').trim().toLocaleLowerCase()
  let items = entriesOfRecord(record, rows, now, cycle).filter(
    (row) =>
      (!day || row.at.startsWith(day)) &&
      row.title.toLocaleLowerCase().includes(q) &&
      (filter === 'all' ||
        (filter === 'charged'
          ? chargeOf(row) > 0
          : filter === 'none'
            ? row.outcome === 'REUSED'
            : row.events.some((event) => event.amount === 1))),
  )
  if (path.endsWith('/export')) {
    const lang = params.get('lang') === 'en' ? 'en' : 'vi'
    const t = usageContent[lang]
    const { outcomes } = billingContent[lang]
    const csv = [
      [t.date + ' (UTC)', t.article, t.origin, t.outcome, t.turns, t.remaining],
      ...items.map((row) => [
        row.at.slice(0, 16).replace('T', ' '),
        row.title,
        t.origins[row.origin],
        outcomes[row.outcome ?? 'PROCESSING'],
        -chargeOf(row),
        row.remaining,
      ]),
    ]
      .map((line) => line.map(csvCell).join(','))
      .join('\r\n')
    return new Response('\ufeff' + csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
  }
  const before = params.get('before')
  if (before) {
    const index = items.findIndex((row) => row.id === before)
    items = index < 0 ? [] : items.slice(index + 1)
  }
  const limit = params.get('limit')
  if (limit !== null && !/^[1-9]\d*$/.test(limit))
    return fail(400, 'VALIDATION_FAILED', 'Invalid limit')
  const count = limit ? Number(limit) : params.has('page') ? 20 : items.length
  const page = items.slice(0, count)
  return ok({ items: page, nextBefore: items.length > count ? page.at(-1)?.id : null })
}
