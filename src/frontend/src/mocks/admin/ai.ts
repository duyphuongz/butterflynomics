import type { AdminAi, Range, RunFilter, AdminRunRow } from '@/types/admin.types'
import { citationRate } from '@/features/admin/format'
import { stepOrder, type Charge, type Run } from './activity'
import type { AdminData } from './data'
import { citationsFor, median, period, usdTotal } from './metrics'

function costsFor(charges: Charge[]): AdminAi['costs'] {
  return (['WRITE', 'EXTRACT', 'NEWS_SUMMARY', 'NEWS_FILTER'] as const).flatMap((task) => {
    const rows = charges.filter((c) => c.task === task)
    return [...new Set(rows.map((c) => c.model))].map((model) => {
      const group = rows.filter((c) => c.model === model)
      return {
        task,
        model,
        calls: group.reduce((sum, c) => sum + c.calls, 0),
        costUsd: usdTotal(group),
      }
    })
  })
}

function stepsFor(runs: Run[], charges: Charge[]): AdminAi['steps'] {
  return stepOrder.map((step) => {
    const entered = runs.filter((r) => r.steps.some((s) => s.step === step))
    const durations = entered
      .flatMap((r) => {
        if (r.status === 'PROCESSING' && r.step === step) return []
        return r.steps.filter((s) => s.step === step).map((s) => s.durationMs)
      })
      .sort((a, b) => a - b)
    const paid = charges.filter((c) => c.task === step)
    return {
      step,
      model: [...new Set(paid.map((c) => c.model))].join(', ') || null,
      in: entered.length,
      failed: entered.filter((r) => r.status === 'FAILED' && r.step === step).length,
      retries: paid.reduce((sum, c) => sum + c.calls - 1, 0),
      medianMs: durations.length ? median(durations) : null,
      costUsd: usdTotal(paid),
    }
  })
}

function versionsFor(
  runs: Run[],
  history: AdminData['promptHistory']['WRITE'],
): AdminAi['promptVersions'] {
  const groups = new Map<string, Run[]>()
  for (const run of runs) {
    const version = run.steps.find((s) => s.step === 'WRITE')?.promptVersion
    if (!version) continue
    const group = groups.get(version) ?? []
    group.push(run)
    groups.set(version, group)
  }
  return history.flatMap(({ name, from }, i) => {
    const group = groups.get(name)
    return group ? [{ name, from, to: history[i - 1]?.from ?? null, ...citationsFor(group) }] : []
  })
}

export function runRow(
  { id, origin, family, status, step, createdAt, durationMs, citations }: Run,
  charges: Charge[],
): AdminRunRow {
  return {
    id,
    origin,
    family,
    status,
    step,
    createdAt,
    durationMs,
    citations,
    costUsd: usdTotal(charges.filter((c) => c.runId === id)),
  }
}

export function aiFor(data: AdminData, range: Range, filter: RunFilter): AdminAi {
  const { runs, charges, count, start, size } = period(data, range)
  const buckets = Array.from({ length: count }, (): Run[] => [])
  for (const run of runs) buckets[Math.floor((Date.parse(run.createdAt) - start) / size)].push(run)
  const matching = runs.filter((r) => {
    if (filter === 'failed') return r.status === 'FAILED'
    if (filter === 'low')
      return r.status === 'COMPLETED' && r.citations && (citationRate(r.citations) ?? 100) < 95
    return true
  })
  return {
    generatedAt: data.generatedAt,
    runs: {
      total: runs.length,
      completed: runs.filter((r) => r.status === 'COMPLETED').length,
      failed: runs.filter((r) => r.status === 'FAILED').length,
      running: runs.filter((r) => r.status === 'PROCESSING').length,
    },
    steps: stepsFor(runs, charges),
    citationSeries: buckets.map((group, i) => ({
      start: new Date(start + i * size).toISOString(),
      ...citationsFor(group),
    })),
    promptVersions: versionsFor(runs, data.promptHistory.WRITE),
    costs: costsFor(charges),
    evaluations: data.evaluations,
    analyses: matching.slice(0, 20).map((run) => runRow(run, charges)),
  }
}
