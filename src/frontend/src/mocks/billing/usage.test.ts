import { beforeEach, describe, expect, it } from 'vitest'
import { openRecord, ledgerRows, chargeOf, usageOfRecord } from './ledger'
import { usageResponse } from './usage'
import { handleWorkspaceRequest } from '@/mocks/workspaceMock'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import type { LedgerRow } from './sample'

const now = Date.parse('2026-12-15T12:00:00Z')
const record = () => openRecord(undefined, 'paid', true, [], now, 'demo@example.com')
const response = (path: string, query: string, extra: LedgerRow[] = []) => {
  const r = record()
  return usageResponse(
    path,
    new URLSearchParams(query),
    r,
    [...ledgerRows(r, [], new Set()), ...extra],
    now,
  )
}
const read = async (response: Response) => (await response.json()).data
beforeEach(() => localStorage.clear())
describe('lịch sử dùng', () => {
  it('lọc, tìm, theo ngày và phân trang từ cùng sổ', async () => {
    const r = record(),
      rows = ledgerRows(r, [], new Set()),
      usage = usageOfRecord(r, rows, now)!
    const query = `cycle=${usage.cycle.from}`
    const all = (await read(response('/api/me/usage/entries', query))).items
    expect(all.reduce((sum: number, row: LedgerRow) => sum + chargeOf(row), 0)).toBe(usage.charged)
    const page = await read(response('/api/me/usage/entries', query + '&limit=2'))
    const next = await read(
      response('/api/me/usage/entries', query + '&limit=2&before=' + page.nextBefore),
    )
    expect([...page.items, ...next.items]).toEqual(all.slice(0, 4))
    const filtered = await read(response('/api/me/usage/entries', query + '&filter=refunded'))
    expect(filtered.items.length).toBeGreaterThan(0)
    expect(filtered.items.every((row: LedgerRow) => row.events.some((e) => e.amount === 1))).toBe(
      true,
    )
    const day = all[0].at.slice(0, 10)
    const selected = await read(
      response(
        '/api/me/usage/entries',
        query + '&day=' + day + '&q=' + encodeURIComponent(all[0].title),
      ),
    )
    expect(selected.items.some((row: LedgerRow) => row.id === all[0].id)).toBe(true)
    expect(response('/api/me/usage/entries', query + '&filter=bad').status).toBe(400)
    expect(response('/api/me/usage/entries', query + '&day=2026-02-30').status).toBe(400)
    expect(response('/api/me/usage/entries', 'cycle=2000-01-01').status).toBe(404)
  })
  it('CSV có BOM và vô hiệu công thức, trích dẫn dấu phẩy và nháy', async () => {
    const r = record(),
      usage = usageOfRecord(r, ledgerRows(r, [], new Set()), now)!
    const row: LedgerRow = {
      id: 'special',
      analysisId: null,
      at: '2026-12-15T11:30:00.000Z',
      title: '=SUM(1,2) "test"',
      origin: 'TEXT',
      family: null,
      outcome: 'COMPLETED',
      events: [{ at: '2026-12-15T11:30:00.000Z', amount: -1 }],
    }
    const result = response(
      '/api/me/usage/export',
      'cycle=' + usage.cycle.from + '&q=' + encodeURIComponent('=SUM'),
      [row],
    )
    const bytes = new Uint8Array(await result.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([239, 187, 191])
    expect(new TextDecoder().decode(bytes)).toContain(`"'=SUM(1,2) ""test"""`)
  })
  it('cờ lỗi tách biệt giữa tổng hợp và sổ', () => {
    localStorage.setItem('bfn.mock.fail', 'usage-history')
    expect(response('/api/me/usage', 'history=1').status).toBe(503)
    expect(response('/api/me/usage', '').status).toBe(200)
    expect(response('/api/me/usage/entries', '').status).toBe(200)
    localStorage.setItem('bfn.mock.fail', 'usage-entries')
    expect(response('/api/me/usage/entries', '').status).toBe(503)
    expect(response('/api/me/usage', 'history=1').status).toBe(200)
  })
  it('mỗi tài khoản chỉ thấy sổ của mình và chưa đăng nhập bị từ chối', async () => {
    const url = new URL('http://mock.local/api/me/usage/entries')
    const call = (user: { userId: string; email: string } | null) =>
      handleWorkspaceRequest('GET', url.pathname, url.searchParams, {}, user, now)!
    expect(call(null).status).toBe(401)
    const demo = await read(call({ userId: 'demo-user', email: DEMO_ACCOUNT.email }))
    const other = await read(call({ userId: 'other-private', email: 'other@example.com' }))
    expect(demo.items.length).toBeGreaterThan(0)
    expect(other.items).toEqual([])
  })
})
