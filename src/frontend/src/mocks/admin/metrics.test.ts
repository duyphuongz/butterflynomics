import { expect, it } from 'vitest'
import { adminData } from './data'
import { metricsFor, period, qualityFor, usdTotal } from './metrics'

const data = adminData('alerts')
it('khớp tổng 7 ngày, từng bước, số lượt và trích dẫn theo ngày với mẫu 014', () => {
  const { runs, charges } = period(data, '7d')
  const m = metricsFor(data, '7d')
  expect(runs).toHaveLength(53)
  expect(runs.filter((r) => r.status === 'COMPLETED')).toHaveLength(50)
  expect(m.failedAnalyses).toBe(2)
  expect(m.jobs.find((j) => j.type === 'ANALYZE')).toMatchObject({ running: 1, failed: 2 })
  expect(m.recentErrors.map((e) => e.analysisId)).toEqual([null, 'an-7fd', null, 'an-7f9'])
  expect(m.costUsd).toBe(3.96)
  expect(m.quality).toEqual({
    averageCostUsd: 3.27 / 52,
    citations: { cited: 768, speculative: 38, dropped: 13 },
    durationMs: { median: 42000, p95: 88000 },
  })
  expect(m.previous).toMatchObject({
    costUsd: 4.31,
    averageCostUsd: 3.5 / 50,
    durationMs: { median: 45000, p95: 81000 },
  })
  expect(m.graph).toMatchObject({ companies: { complete: 71, total: 80 }, nodes: 200, edges: 892 })
  expect(
    m.costSeries.map((b) => {
      const day = runs.filter((r) => r.createdAt.slice(0, 10) === b.start.slice(0, 10))
      const c = qualityFor(day, []).citations
      return [b.systemUsd, b.userUsd, c.cited, c.cited + c.dropped + c.speculative]
    }),
  ).toEqual([
    [0.42, 0.18, 118, 123],
    [0.31, 0.1, 86, 90],
    [0.28, 0.12, 78, 82],
    [0.55, 0.26, 150, 160],
    [0.61, 0.22, 158, 171],
    [0.47, 0.15, 120, 131],
    [0.22, 0.07, 58, 62],
  ])
  expect(
    ['WRITE', 'EXTRACT', 'NEWS_SUMMARY', 'NEWS_FILTER'].map((task) => {
      const rows = charges.filter((c) => c.task === task)
      return [usdTotal(rows), rows.reduce((sum, r) => sum + r.calls, 0)]
    }),
  ).toEqual([
    [2.32, 54],
    [0.95, 55],
    [0.48, 160],
    [0.21, 420],
  ])
})

it('khớp chi phí tháng của mẫu 016 theo việc, model và nguồn', () => {
  const { charges } = data
  expect(
    (['task', 'model', 'origin'] as const).map((key) =>
      Object.fromEntries(
        [...new Set(charges.map((c) => c[key]))].map((v) => [
          v,
          usdTotal(charges.filter((c) => c[key] === v)),
        ]),
      ),
    ),
  ).toEqual([
    { WRITE: 7.26, EXTRACT: 2.98, NEWS_SUMMARY: 1.5, NEWS_FILTER: 0.66 },
    { big: 6.95, lite: 5.14, mid: 0.31 },
    { SYSTEM: 8.92, USER: 3.48 },
  ])
  const paid = new Set(charges.flatMap((c) => (c.runId ? [c.runId] : [])))
  expect(paid.size).toBe(160)
  expect(data.runs.filter((r) => paid.has(r.id) && r.origin === 'USER')).toHaveLength(45)
})
it.each(['24h', '7d', '30d'] as const)(
  'đủ từng ô %s, giữ tháng UTC và kỳ liền trước không trùng',
  (range) => {
    const m = metricsFor(data, range)
    expect(m.costSeries).toHaveLength(parseInt(range))
    expect(m.costSeries.reduce((sum, b) => sum + b.systemUsd + b.userUsd, 0)).toBeCloseTo(m.costUsd)
    expect(m.budget).toEqual({ month: '2026-12', limitUsd: 30, spentUsd: 12.4, warnUsd: 24 })
    const previous = period(data, range, true)
    expect(previous.start + previous.count * previous.size).toBe(period(data, range).start)
    if (range === '24h') {
      expect(m.costSeries.some((b) => !b.systemUsd && !b.userUsd)).toBe(true)
      expect(m.failedAnalyses).toBe(1)
    }
    const healthy = metricsFor(adminData('healthy'), range)
    expect(healthy.recentErrors).toEqual([])
    const c = healthy.quality.citations
    expect(c.cited / (c.cited + c.speculative + c.dropped)).toBeGreaterThanOrEqual(0.95)
    expect(healthy.graph?.checks.every((c) => !c.count)).toBe(true)
  },
)
it('phân biệt không có dữ liệu với chưa đặt ngân sách', () => {
  expect(metricsFor(adminData('empty'), '7d')).toMatchObject({
    graph: null,
    jobs: [],
    previous: null,
    quality: { durationMs: null, averageCostUsd: null },
  })
  expect(metricsFor(adminData('no-budget'), '7d').budget).toMatchObject({
    limitUsd: null,
    spentUsd: 12.4,
  })
})
