import type { AdminMetrics, Range, Quality } from '@/types/admin.types'
import type { Run, Charge } from './activity'
import type { AdminData } from './data'
import { currentBudget } from './budgetStore'

export const usdTotal = (charges: Charge[]) => charges.reduce((sum, c) => sum + c.cents, 0) / 100

export function citationsFor(runs: Run[]) {
  const citations = { cited: 0, speculative: 0, dropped: 0 }
  for (const run of runs) {
    if (!run.citations) continue
    citations.cited += run.citations.cited
    citations.speculative += run.citations.speculative
    citations.dropped += run.citations.dropped
  }

  return citations
}

export function median(sorted: number[]) {
  const n = sorted.length
  return (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2
}

export function qualityFor(runs: Run[], charges: Charge[]): Quality {
  const durations = runs
    .filter((r) => r.status === 'COMPLETED')
    .map((r) => r.durationMs)
    .sort((a, b) => a - b)
  const n = durations.length
  const paid = charges.filter((c) => c.runId !== null)
  return {
    citations: citationsFor(runs),
    durationMs: n
      ? {
          median: median(durations),
          p95: durations[Math.ceil(n * 0.95) - 1],
        }
      : null,
    averageCostUsd: paid.length ? usdTotal(paid) / new Set(paid.map((c) => c.runId)).size : null,
  }
}

// Cùng mốc UTC cho các màn và ngân sách. Bao gồm ô giờ/ngày hiện tại.
export function period(data: AdminData, range: Range, previous = false) {
  const size = range === '24h' ? 3600000 : 86400000
  const count = range === '24h' ? 24 : range === '7d' ? 7 : 30
  const end =
    (Math.floor(Date.parse(data.generatedAt) / size) + 1) * size - (previous ? count * size : 0)
  const start = end - count * size
  const includes = (iso: string) => Date.parse(iso) >= start && Date.parse(iso) < end
  return {
    start,
    size,
    count,
    charges: data.charges.filter((c) => includes(c.at)),
    runs: data.runs.filter((r) => includes(r.createdAt)),
    errors: data.errors.filter((e) => includes(e.at)),
  }
}

export function metricsFor(data: AdminData, range: Range): AdminMetrics {
  const { generatedAt, graph, limitUsd } = data
  const month = generatedAt.slice(0, 7)
  const spentUsd = usdTotal(data.charges.filter((c) => c.at.startsWith(month)))
  const budget = currentBudget(limitUsd === null, month)
  const warn = budget?.rungs.find((r) => r.kind === 'WARN' && r.enabled)
  const warnUsd =
    budget && warn ? ((budget.monthlyUsd + budget.extraUsd) * warn.percent) / 100 : null
  const { charges, runs, errors, start, size, count } = period(data, range)
  const prior = period(data, range, true)
  const buckets = Array.from({ length: count }, (_, i) => ({
    start: new Date(start + i * size).toISOString(),
    system: 0,
    user: 0,
  }))
  for (const c of charges) {
    const bucket = buckets[Math.floor((Date.parse(c.at) - start) / size)]
    bucket[c.origin === 'USER' ? 'user' : 'system'] += c.cents
  }
  return {
    generatedAt,
    graph,
    budget: {
      month,
      spentUsd,
      limitUsd: budget ? budget.monthlyUsd + budget.extraUsd : null,
      warnUsd,
    },
    costUsd: usdTotal(charges),
    costSeries: buckets.map(({ start, system, user }) => ({
      start,
      systemUsd: system / 100,
      userUsd: user / 100,
    })),
    quality: qualityFor(runs, charges),
    previous:
      prior.charges.length || prior.runs.length
        ? { ...qualityFor(prior.runs, prior.charges), costUsd: usdTotal(prior.charges) }
        : null,
    failedAnalyses: runs.filter((r) => r.status === 'FAILED').length,
    jobs: data.jobs.map((job) => ({
      ...job,
      failed: errors.filter((e) => e.jobType === job.type).length,
    })),
    recentErrors: errors.slice(0, 20),
  }
}
