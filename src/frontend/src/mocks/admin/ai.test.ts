import { expect, it } from 'vitest'
import type { Citations } from '@/types/admin.types'
import { adminData } from './data'
import { aiFor } from './ai'
import { metricsFor, period, usdTotal } from './metrics'

const data = adminData('alerts')
const sum = (rows: { costUsd: number }[]) => rows.reduce((a, b) => a + b.costUsd, 0)
function totals(rows: Citations[]) {
  return rows.reduce(
    (a, b) => ({
      cited: a.cited + b.cited,
      speculative: a.speculative + b.speculative,
      dropped: a.dropped + b.dropped,
    }),
    { cited: 0, speculative: 0, dropped: 0 },
  )
}

it.each(['24h', '7d', '30d'] as const)(
  'đối chiếu từng lượt, chi phí, thời gian và trích dẫn với Tổng quan trong %s',
  (range) => {
    const ai = aiFor(data, range, 'all')
    const metrics = metricsFor(data, range)
    const { runs, charges } = period(data, range)
    const job = metrics.jobs.find((j) => j.type === 'ANALYZE')
    expect(ai.runs.failed).toBe(metrics.failedAnalyses)
    expect(ai.runs.running).toBe(job?.running)
    expect(ai.runs.total).toBe(ai.runs.completed + ai.runs.failed + ai.runs.running)
    expect(ai.steps.reduce((sum, s) => sum + s.failed, 0)).toBe(job?.failed)
    expect(sum(ai.steps) + sum(ai.costs.filter((c) => c.task.startsWith('NEWS_')))).toBeCloseTo(
      metrics.costUsd,
    )
    expect(sum(ai.costs)).toBeCloseTo(metrics.costUsd)
    expect(ai.citationSeries.map((c) => c.start)).toEqual(metrics.costSeries.map((c) => c.start))
    const citations = metrics.quality.citations
    expect(totals(ai.citationSeries)).toEqual(citations)
    expect(totals(ai.promptVersions)).toEqual(citations)
    expect(citations.cited + citations.speculative + citations.dropped).toBe(
      { '24h': 100, '7d': 819, '30d': 2564 }[range],
    )
    expect(ai.evaluations).toEqual(data.evaluations)
    for (const run of runs) {
      expect(run.steps.reduce((n, s) => n + s.durationMs, 0)).toBe(run.durationMs)
      expect(run.steps.at(-1)?.step).toBe(run.step ?? 'VERIFY')
    }
    for (const filter of ['all', 'low', 'failed'] as const) {
      const result = aiFor(data, range, filter)
      const expected = runs
        .filter((r) => {
          if (filter === 'failed') return r.status === 'FAILED'
          const c = r.citations
          return filter === 'all' || (c && c.cited / (c.cited + c.speculative + c.dropped) < 0.95)
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      expect(result.analyses.map((r) => r.id)).toEqual(expected.slice(0, 20).map((r) => r.id))
      expect(result).toEqual({ ...ai, analyses: result.analyses })
      for (const row of result.analyses) {
        expect(row.costUsd).toBe(usdTotal(charges.filter((c) => c.runId === row.id)))
        expect(row).not.toHaveProperty('steps')
        expect(row).not.toHaveProperty('content')
      }
    }
  },
)
it('khớp bảng bước và hai bản hướng dẫn của mẫu tuần', () => {
  const ai = aiFor(data, '7d', 'all')
  expect(ai.steps.map((s) => [s.step, s.in, s.failed, s.retries, s.medianMs, s.costUsd])).toEqual([
    ['READ', 53, 1, 0, 3000, 0],
    ['EXTRACT', 52, 0, 3, 8000, 0.95],
    ['PROPAGATE', 52, 0, 0, 1000, 0],
    ['WRITE', 52, 1, 2, 24000, 2.32],
    ['VERIFY', 50, 0, 0, 6000, 0],
  ])
  expect(
    ai.promptVersions.map((v) => [v.name, v.cited, v.cited + v.speculative + v.dropped]),
  ).toEqual([
    ['v7', 486, 524],
    ['v6', 282, 295],
  ])
  expect(ai.costs.reduce((a, c) => a + c.calls, 0)).toBe(689)
})
it('lọc trước khi giới hạn, không làm tròn 94.96% hoặc coi 0 câu là dưới 95%', () => {
  const sample = adminData('alerts')
  const complete = sample.runs.filter((r) => r.status === 'COMPLETED')
  for (const r of complete) r.citations = { cited: 19, dropped: 0, speculative: 1 }
  complete[0].citations = { cited: 0, dropped: 0, speculative: 0 }
  complete[30].citations = { cited: 9496, dropped: 4, speculative: 500 }
  expect(aiFor(sample, '7d', 'low').analyses.map((r) => r.id)).toEqual([complete[30].id])
})
