import type { AdminAi, AdminMetrics } from '@/types/admin.types'
import { getLanguage } from '@/hooks/useLanguage'
import type { adminScenario } from '@/mocks/adminMock'
import { activity, at, promptHistory, type Run } from './activity'
import { graphSummary } from './graph'
import { graphRecords } from './graphRecords'
import { systemContent } from './run'
import { currentBudget } from './budgetStore'
import { limitOf } from '@/features/admin/budget/config'

function errors(runs: Run[]): AdminMetrics['recentErrors'] {
  const english = getLanguage() === 'en'
  const price = [25, 24].map((day) => ({
    id: 'price-' + day,
    at: at(day, day === 25 ? 13 : 23, 5),
    jobType: 'SCORE' as const,
    step: 'PRICE',
    code: 'PRICE_TIMEOUT',
    attempts: 3,
    analysisId: null,
    message: english
      ? 'The price feed did not respond within 30 seconds.'
      : 'Nguồn giá không trả lời sau 30 giây.',
  }))
  const failed = runs
    .filter((run) => run.status === 'FAILED')
    .map((run) => {
      const write = run.step === 'WRITE'
      return {
        id: 'error-' + run.id,
        at: write ? at(25, 9, 41) : at(24, 14, 11),
        jobType: 'ANALYZE' as const,
        step: run.step,
        code: write ? 'LLM_RATE_LIMIT' : 'FETCH_FAILED',
        attempts: write ? 3 : 1,
        analysisId: run.id,
        message: english
          ? write
            ? 'The model provider rejected the request because the rate limit was exceeded.'
            : 'The source blocked the article download.'
          : write
            ? 'Nhà cung cấp model từ chối vì gọi quá dày.'
            : 'Trang nguồn không cho tải bài.',
      }
    })
  return [...price, ...failed].sort((a, b) => b.at.localeCompare(a.at))
}

function schedules(runs: Run[], healthy: boolean): Omit<AdminMetrics['jobs'][number], 'failed'>[] {
  return [
    {
      type: 'NEWS_COLLECT',
      running: 1,
      queued: 0,
      lastSucceededAt: at(25, 14, 30),
      overdue: false,
    },
    {
      type: 'ANALYZE',
      running: runs.filter((r) => r.status === 'PROCESSING').length,
      queued: 2,
      lastSucceededAt: at(25, 14, 28),
      overdue: false,
    },
    {
      type: 'SCORE',
      running: 0,
      queued: 0,
      lastSucceededAt: at(healthy ? 24 : 23, 23, 10),
      overdue: !healthy,
    },
    { type: 'SEC_INGEST', running: 0, queued: 0, lastSucceededAt: at(25, 2, 15), overdue: false },
    { type: 'BACKTEST', running: 0, queued: 0, lastSucceededAt: at(9, 16, 40), overdue: null },
  ]
}

function evaluations(): AdminAi['evaluations'] {
  const test = { at: '2026-12-12', sample: 50 }
  return [
    { target: 'EVENT', result: { ...test, accuracy: 0.91, precision: null, recall: null } },
    { target: 'LINKING', result: { ...test, accuracy: null, precision: 0.88, recall: 0.81 } },
    { target: 'RELATION_10K', result: null },
    { target: 'HOT_NEWS', result: null },
  ]
}

export function adminData(scenario: ReturnType<typeof adminScenario>) {
  const empty = scenario === 'empty'
  const healthy = scenario === 'healthy'
  const { runs, charges } = empty ? { runs: [], charges: [] } : activity(healthy)
  const records = empty ? [] : graphRecords(healthy)
  const budget = currentBudget(scenario === 'no-budget')
  let systemIndex = 0
  return {
    generatedAt: at(25, 14, 32),
    promptHistory,
    evaluations: empty ? [] : evaluations(),
    limitUsd: budget ? limitOf(budget) : null,
    reusedCount: empty ? 0 : 28,
    runs: runs.map((run) => ({
      ...run,
      content: run.origin === 'SYSTEM' ? systemContent(run, systemIndex++) : null,
    })),
    charges,
    jobs: empty ? [] : schedules(runs, healthy),
    errors: empty || healthy ? [] : errors(runs),
    records,
    graph: empty ? null : graphSummary(records),
  }
}
export type AdminData = ReturnType<typeof adminData>
