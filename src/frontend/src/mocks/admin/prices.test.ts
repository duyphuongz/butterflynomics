import { afterEach, expect, it } from 'vitest'
import { handleAdminRequest } from '@/mocks/adminMock'
import { currentBudget, saveBudget } from './budgetStore'
import { metricsFor } from './metrics'
import { adminData } from './data'
import { pricesData } from './prices'
const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
const call = (method: string, path: string, body: Record<string, unknown> = {}) =>
  handleAdminRequest(method, new URL('http://localhost/api/admin/costs' + path), admin, body)
const today = () => new Date().toISOString().slice(0, 10)
const next = () => {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10)
}
afterEach(() => localStorage.clear())
it('lưu giá ngay và lên lịch, không tính lại chi phí đã ghi', async () => {
  const before = (await call('GET', '').json()).data
  expect(call('PUT', '/prices/big', { inputUsd: 3, outputUsd: 13, from: today() }).status).toBe(200)
  expect(pricesData().prices[0].price?.inputUsd).toBe(3)
  expect(call('PUT', '/prices/big', { inputUsd: 4, outputUsd: 14, from: next() }).status).toBe(200)
  expect(pricesData().prices[0].next?.inputUsd).toBe(4)
  expect((await call('GET', '').json()).data).toEqual(before)
})
it('kiểm tra dữ liệu, tháng và quyền', async () => {
  for (const value of [-1, NaN, 'a'])
    expect(
      call('PUT', '/prices/big', { inputUsd: value, outputUsd: 2, from: today() }).status,
    ).toBe(400)
  expect(call('PUT', '/prices/big', { inputUsd: 1, outputUsd: 2, from: '2000-01-01' }).status).toBe(
    400,
  )
  expect(call('PUT', '/prices/unknown', {}).status).toBe(404)
  expect(call('PUT', '/invoices/2000-01', {}).status).toBe(404)
  expect(call('PUT', '/invoices/2026-11', { actualUsd: -1 }).status).toBe(400)
  expect(call('PUT', '/invoices/2026-11', { actualUsd: 10 }).status).toBe(200)
  expect(pricesData().invoices[0].actualUsd).toBe(10)
  expect(
    handleAdminRequest('GET', new URL('http://localhost/api/admin/costs/prices'), {
      ...admin,
      role: 'USER',
    }).status,
  ).toBe(403)
})
it('ngưỡng cảnh báo lấy từ mức đã lưu và tắt được', () => {
  const b = currentBudget()!
  saveBudget({
    ...b,
    monthlyUsd: 20,
    rungs: b.rungs.map((r) => (r.kind === 'WARN' ? { ...r, percent: 60 } : r)),
  })
  expect(metricsFor(adminData('alerts'), '7d').budget.warnUsd).toBe(12)
  saveBudget({
    ...b,
    rungs: b.rungs.map((r) => (r.kind === 'WARN' ? { ...r, enabled: false } : r)),
  })
  expect(metricsFor(adminData('alerts'), '7d').budget.warnUsd).toBeNull()
})
it('model thiếu giá được ước từ cùng nguồn, lưu giá xóa cảnh báo', async () => {
  const data = pricesData()
  data.prices[1].price = null
  localStorage.setItem(
    'bfn.mock.prices.v1',
    JSON.stringify({ schema: 1, prices: data.prices, invoices: data.invoices }),
  )
  expect(pricesData().unpricedModels).toEqual(['mid'])
  expect((await call('GET', '').json()).data.unpricedModels).toEqual(['mid'])
  expect(call('PUT', '/prices/mid', { inputUsd: 1, outputUsd: 2, from: today() }).status).toBe(200)
  expect((await call('GET', '').json()).data.unpricedModels).toEqual([])
})
it('kịch bản trống và có lỗi', () => {
  localStorage.setItem('bfn.mock.admin', 'empty')
  expect(pricesData(true).prices).toEqual([])
  localStorage.setItem('bfn.mock.fail', 'prices,prices-save')
  expect(call('GET', '/prices').status).toBe(503)
  expect(call('PUT', '/invoices/2026-11', { actualUsd: 1 }).status).toBe(503)
})
