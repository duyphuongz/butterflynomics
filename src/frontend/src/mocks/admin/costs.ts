import type { AdminCosts } from '@/types/admin.types'
import type { AdminData } from './data'
import type { Charge } from './activity'
import { runRow } from './ai'
import { usdTotal } from './metrics'
import { readBudget, configFor } from './budgetStore'
import { pricesData } from './prices'
import { costForecast } from '@/features/admin/forecast'

export function costsFor(data: AdminData, month: string, noBudget: boolean): AdminCosts {
  const charges = data.charges.filter((c) => c.at.startsWith(month))
  const store = readBudget(noBudget)
  const days = Array.from({ length: Number(data.generatedAt.slice(8, 10)) }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    return { date, costUsd: usdTotal(charges.filter((c) => c.at.startsWith(date))) }
  })
  const groups = (key: (charge: Charge) => string) =>
    [...new Set(charges.map(key))]
      .map((name) => {
        const items = charges.filter((charge) => key(charge) === name)
        return {
          key: name,
          costUsd: usdTotal(items),
          count: items.reduce((n, c) => n + c.calls, 0),
        }
      })
      .sort((a, b) => b.costUsd - a.costUsd)
  const paid = charges.filter((c) => c.runId !== null)
  const paidRuns = new Set(paid.map((c) => c.runId))
  const average = paidRuns.size ? usdTotal(paid) / paidRuns.size : null
  const userCosts = new Map<string, number>()
  for (const run of data.runs) {
    if (run.userId && run.createdAt.startsWith(month))
      userCosts.set(
        run.userId,
        (userCosts.get(run.userId) ?? 0) + usdTotal(charges.filter((c) => c.runId === run.id)),
      )
  }
  const users = [...userCosts.values()]
  const failed = new Set(data.runs.filter((r) => r.status === 'FAILED').map((r) => r.id))
  return {
    month,
    asOf: data.generatedAt,
    spentUsd: usdTotal(charges),
    forecastUsd: costForecast(days, data.generatedAt).total,
    analysisCount: paidRuns.size,
    todayUsd: usdTotal(charges.filter((c) => c.at.startsWith(data.generatedAt.slice(0, 10)))),
    budget: configFor(store, month),
    autoPaused: store.autoPaused,
    days,
    splits: {
      TASK: groups((c) => c.task).map((row) => ({
        ...row,
        count:
          row.key === 'WRITE' || row.key === 'EXTRACT'
            ? new Set(
                charges.filter((c) => c.runId !== null && c.task === row.key).map((c) => c.runId),
              ).size
            : row.count,
      })),
      MODEL: groups((c) => c.model),
      ORIGIN: groups((c) => c.origin),
      PROVIDER: [
        ...groups(() => 'gemini'),
        ...['tinyfish', 'sec', 'price'].map((key) => ({ key, costUsd: 0, count: null })),
      ],
    },
    perAnalysisUsd: average,
    perUser: users.length
      ? {
          users: users.length,
          averageUsd: users.reduce((a, b) => a + b, 0) / users.length,
          maxUsd: Math.max(...users),
        }
      : null,
    wastedUsd: usdTotal(charges.filter((c) => c.runId !== null && failed.has(c.runId))),
    reused: { count: data.reusedCount, savedUsd: data.reusedCount * (average ?? 0) },
    topAnalyses: data.runs
      .filter((r) => r.createdAt.startsWith(month) && paidRuns.has(r.id))
      .map((r) => runRow(r, charges))
      .sort((a, b) => b.costUsd - a.costUsd)
      .slice(0, 5),
    unpricedModels: pricesData(data.charges.length === 0).unpricedModels,
  }
}
