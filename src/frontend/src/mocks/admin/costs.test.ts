import { describe, expect, it } from 'vitest'
import { adminData } from './data'
import { aiFor } from './ai'
import { costsFor } from './costs'
import { costForecast } from '@/features/admin/forecast'

const forecast = (days: Parameters<typeof costForecast>[0], asOf: string) =>
  costForecast(days, asOf).total
import { metricsFor } from './metrics'
import { currentBudget, saveBudget } from './budgetStore'
import { handleAdminRequest } from '@/mocks/adminMock'

const days = (n: number, todayCost = 0.5) =>
  Array.from({ length: n }, (_, i) => ({
    date: `2026-12-${String(i + 1).padStart(2, '0')}`,
    costUsd: i === n - 1 ? todayCost : 1,
  }))

describe('dự báo chi phí theo ngày UTC', () => {
  it('dùng bảy ngày trọn gần nhất', () => {
    const values = days(10)
    values[0].costUsd = 8
    expect(forecast(values, '2026-12-10T12:00:00Z')).toBeCloseTo(38)
  })
  it('dùng ba đến sáu ngày trọn khi chưa đủ bảy', () => {
    expect(forecast(days(4), '2026-12-04T00:00:00Z')).toBeCloseTo(31)
    expect(forecast(days(7), '2026-12-07T00:00:00Z')).toBeCloseTo(31)
  })
  it('không dự báo khi chưa đủ ba ngày trọn', () => {
    expect(forecast(days(3), '2026-12-03T23:59:59Z')).toBeNull()
  })
  it('không cộng thêm phần hôm nay nếu đã vượt trung bình', () => {
    expect(forecast(days(4, 2), '2026-12-04T12:00:00Z')).toBeCloseTo(32)
  })
  it('ngày cuối tháng không cộng thêm ngày sau', () => {
    expect(forecast(days(31), '2026-12-31T12:00:00Z')).toBeCloseTo(31)
  })
})

it('các cách chia khớp tổng, Tổng quan và Hệ thống AI', () => {
  const data = adminData('alerts')
  const result = costsFor(data, '2026-12', false)
  expect(result.spentUsd).toBe(12.4)
  expect(result.todayUsd).toBe(0.29)
  for (const rows of Object.values(result.splits))
    expect(rows.reduce((sum, row) => sum + row.costUsd, 0)).toBeCloseTo(result.spentUsd)
  expect(metricsFor(data, '30d').budget.spentUsd).toBe(result.spentUsd)
  expect(aiFor(data, '30d', 'all').costs.reduce((sum, row) => sum + row.costUsd, 0)).toBeCloseTo(
    result.spentUsd,
  )
  const paid = data.charges.filter((c) => c.runId !== null)
  expect(result.perAnalysisUsd).toBeCloseTo(
    paid.reduce((sum, c) => sum + c.cents, 0) / 100 / new Set(paid.map((c) => c.runId)).size,
  )
  expect(result.perUser?.users).toBe(18)
  expect(JSON.stringify(result)).not.toContain('user-')
})

it('kho ngân sách dùng chung với Tổng quan và giữ sau khi đọc lại', () => {
  const original = currentBudget()!
  try {
    saveBudget({ ...original, monthlyUsd: 10 })
    expect(currentBudget()?.monthlyUsd).toBe(10)
    expect(metricsFor(adminData('healthy'), '7d').budget.limitUsd).toBe(10)
    expect(costsFor(adminData('healthy'), '2026-12', false).budget?.monthlyUsd).toBe(10)
  } finally {
    localStorage.removeItem('bfn.mock.budget')
  }
})

it('chặn thiếu quyền, trả 404 tháng khác và xử lý tháng sai định dạng', () => {
  const url = (month: string) => new URL(`http://localhost/api/admin/costs?month=${month}`)
  const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
  expect(handleAdminRequest('GET', url('2026-12'), null).status).toBe(401)
  expect(handleAdminRequest('GET', url('2026-12'), { ...admin, role: 'USER' }).status).toBe(403)
  expect(handleAdminRequest('GET', url('2026-11'), admin).status).toBe(404)
  expect(handleAdminRequest('GET', url('wrong'), admin).status).toBe(200)
})
