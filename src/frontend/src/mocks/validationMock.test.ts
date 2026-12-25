import { afterEach, describe, expect, it } from 'vitest'
import { handleMockRequest } from '@/mocks/mockApi'
import { validationFor } from '@/mocks/validationMock'
import type { Estimate, ValidationPeriod, ValidationReport } from '@/types/validation.types'

afterEach(() => localStorage.clear())

const flags = [null, 'win', 'lose', 'calibration-only'] as const

function periods(report: ValidationReport) {
  return [
    { period: report.outOfSample, years: ['2025'] },
    { period: report.calibration, years: ['2018', '2019'] },
  ].filter((p): p is { period: ValidationPeriod; years: string[] } => p.period !== null)
}

function expectInside({ value, low, high }: Estimate) {
  expect(low).toBeLessThanOrEqual(value)
  expect(value).toBeLessThanOrEqual(high)
}

const method = (period: ValidationPeriod, id: string) => period.methods.find((m) => m.id === id)!

describe.each(flags)('dữ liệu kiểm chứng, cờ %s', (flag) => {
  const report = validationFor(flag)!

  it('giá trị nằm trong khoảng tin cậy, Spearman và precision@10 đúng miền', () => {
    for (const { period } of periods(report)) {
      expectInside(period.coefficient!)
      period.windows.forEach((w) => expectInside(w.coefficient))
      period.events.forEach((e) => expectInside(e.coefficient))
      expect(period.methods.map((m) => m.id)).toEqual([
        'SYSTEM',
        'INDUSTRY',
        'SINGLE_FACTOR',
        'BFS',
        'LLM',
        'RANDOM',
      ])
      for (const s of [...period.methods, ...period.events].map((x) => x.spearman)) {
        if (s === null) continue
        expect(s).toBeGreaterThanOrEqual(-1)
        expect(s).toBeLessThanOrEqual(1)
      }
      for (const { precisionAt10 } of period.methods) {
        if (precisionAt10 === null) continue
        expect(precisionAt10).toBeGreaterThanOrEqual(0)
        expect(precisionAt10).toBeLessThanOrEqual(1)
      }
    }
  })

  it('có ba khoảng đo, khoảng chính trùng hệ số chung của giai đoạn', () => {
    for (const { period } of periods(report)) {
      expect(period.windows.map((w) => w.window)).toEqual([
        { from: -1, to: 3 },
        { from: 0, to: 1 },
        { from: -1, to: 5 },
      ])
      expect(period.windows[0].coefficient).toEqual(period.coefficient)
    }
  })

  it('sự kiện đặt tên mẫu, đúng năm của giai đoạn, nguồn là địa chỉ ví dụ', () => {
    for (const { period, years } of periods(report)) {
      expect(new Set(period.events.map((e) => e.id)).size).toBe(period.events.length)
      for (const e of period.events) {
        expect(e.title).toMatch(/^Sự kiện mẫu \d+$/)
        expect(years).toContain(e.announcedAt.slice(0, 4))
        expect(e.sourceUrl).toMatch(/^https:\/\/example\.com\//)
        expect(e.companyCount).toBeGreaterThan(0)
        expect(e.companyCount).toBeLessThanOrEqual(80)
      }
      const mean = period.events.reduce((sum, e) => sum + e.spearman, 0) / period.events.length
      expect(method(period, 'SYSTEM').spearman).toBeCloseTo(mean, 2)
    }
  })

  it('đóng băng trước khi chạy', () => {
    for (const at of [report.frozenAt, report.ranAt])
      expect(at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
    expect(Date.parse(report.frozenAt)).toBeLessThan(Date.parse(report.ranAt))
  })
})

describe('kịch bản kiểm chứng', () => {
  it('mặc định chưa kết luận: khoảng tin cậy chứa số 0', () => {
    const report = validationFor(null)!
    expect(report.verdict).toBe('INCONCLUSIVE')
    expect(report.outOfSample!.coefficient!.low).toBeLessThan(0)
    expect(report.outOfSample!.coefficient!.high).toBeGreaterThan(0)
  })

  it('số liệu win và lose hợp với câu kết luận', () => {
    const win = validationFor('win')!
    expect(win.verdict).toBe('BEATS_BASELINE')
    expect(win.outOfSample!.coefficient!.low).toBeGreaterThan(0)
    expect(method(win.outOfSample!, 'SYSTEM').spearman!).toBeGreaterThan(
      method(win.outOfSample!, 'SINGLE_FACTOR').spearman!,
    )
    const lose = validationFor('lose')!
    expect(lose.verdict).toBe('DOES_NOT_BEAT')
    expect(method(lose.outOfSample!, 'SYSTEM').spearman!).toBeLessThan(
      method(lose.outOfSample!, 'SINGLE_FACTOR').spearman!,
    )
  })

  it('chưa chạy, và chỉ có giai đoạn hiệu chỉnh', () => {
    expect(validationFor('empty')).toBeNull()
    const only = validationFor('calibration-only')!
    expect(only.outOfSample).toBeNull()
    expect(only.verdict).toBeNull()
    expect(only.calibration).not.toBeNull()
  })

  it('GET /api/validation không cần đăng nhập, theo cờ và cờ lỗi', async () => {
    const response = handleMockRequest('/api/validation')
    expect(response.status).toBe(200)
    expect((await response.json()).data.verdict).toBe('INCONCLUSIVE')

    localStorage.setItem('bfn.mock.validation', 'empty')
    expect((await handleMockRequest('/api/validation').json()).data).toBeNull()

    localStorage.setItem('bfn.mock.fail', 'validation')
    expect(handleMockRequest('/api/validation').status).toBe(503)
  })
})
