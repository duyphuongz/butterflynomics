/**
 * Endpoint của "Gói và sử dụng". workspaceMock gọi sau khi đã đăng nhập và đã chốt các bài
 * chạy xong, rồi lưu kho một lần. Cờ lỗi `bfn.mock.fail`: billing, billing-settings, usage.
 */
import { failing } from '@/mocks/mockFlags'
import { fail, ok, unavailable } from '@/mocks/responses'
import type { BillingSettings } from '@/types/billing.types'
import { billingOfRecord, quotaOfRecord, type BillingRecord } from './ledger'
import { PAYMENT_PATHS, paymentResponse } from './payments'
import { plans } from './plans'
import type { LedgerRow } from './sample'
import { usageResponse } from './usage'
import { invoiceResponse } from './invoices'

export const BILLING_PATHS = [
  '/api/me/billing',
  '/api/me/billing/settings',
  '/api/me/billing/buyer',
  '/api/me/billing/card',
  '/api/me/invoices',
  ...PAYMENT_PATHS,
  '/api/me/usage',
  '/api/me/usage/entries',
  '/api/me/usage/export',
]

/** GET /api/plans, công khai. */
export function plansResponse(): Response {
  return failing('billing') ? unavailable() : ok({ items: Object.values(plans()) })
}

function saveSettings(
  record: BillingRecord,
  body: Record<string, unknown>,
  dayLimit: number,
): Response {
  const { notifyNear, notifyOut, notifyBefore, selfLimit } = body
  const invalid = (field: string, message: string) =>
    fail(400, 'VALIDATION_FAILED', 'Invalid data', [{ field, message }])
  for (const [field, value] of Object.entries({ notifyNear, notifyOut, notifyBefore })) {
    if (typeof value !== 'boolean') return invalid(field, 'must be a boolean')
  }
  // Giá trị đã lưu từ gói cao hơn vẫn giữ được, để đổi ô nhắc nhở không bị chặn.
  const unchanged = selfLimit === record.settings.selfLimit
  if (
    !unchanged &&
    selfLimit !== null &&
    !(Number.isInteger(selfLimit) && Number(selfLimit) >= 1 && Number(selfLimit) <= dayLimit)
  ) {
    return invalid('selfLimit', `must be between 1 and ${dayLimit}`)
  }
  record.settings = { notifyNear, notifyOut, notifyBefore, selfLimit } as BillingSettings
  return ok(record.settings)
}

export function billingResponse(
  method: string,
  path: string,
  params: URLSearchParams,
  body: Record<string, unknown>,
  record: BillingRecord,
  rows: LedgerRow[],
  now: number,
): Response | null {
  if (path === '/api/me/billing/card' && method === 'POST') {
    if (failing('card')) return unavailable()
    if (!record.sub.card) return fail(409, 'NO_CARD', 'No card')
    const id = `card-${crypto.randomUUID()}`
    ;(record.sub.cardSessions ??= []).push({ id, closed: false })
    return ok({ redirectUrl: `/mock-checkout/${id}` })
  }
  if (
    path === '/api/me/invoices' ||
    path.startsWith('/api/me/invoices/') ||
    path === '/api/me/billing/buyer'
  )
    return invoiceResponse(method, path, body, record)
  if (path === '/api/me/billing/settings') {
    if (method !== 'GET' && method !== 'PUT') return null
    if (failing('billing-settings')) return unavailable()
    return method === 'GET'
      ? ok(record.settings)
      : saveSettings(record, body, quotaOfRecord(record, rows, now).limit)
  }
  if (PAYMENT_PATHS.includes(path)) return paymentResponse(method, path, body, record, rows, now)
  if (method !== 'GET') return null
  if (path === '/api/me/billing') {
    return failing('billing') ? unavailable() : ok(billingOfRecord(record, rows, now))
  }
  return usageResponse(path, params, record, rows, now)
}
