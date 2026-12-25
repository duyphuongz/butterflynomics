import { CircleCheck, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import type { AdminMetrics, Range } from '@/types/admin.types'
import { useAdminContent } from '@/features/admin/content'
import { claims, citationRate, jobTime, stepName, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import { AdminLink } from './AdminLink'

export function Attention({
  data,
  range,
  onError,
}: {
  data: AdminMetrics
  range: Range
  onError: (id: string) => void
}) {
  const t = useAdminContent()
  const language = useLanguage()
  const {
    recentErrors,
    jobs,
    budget,
    failedAnalyses,
    quality: { citations },
    graph,
    generatedAt,
  } = data
  const rows: { title: string; detail: ReactNode; action: ReactNode }[] = []
  for (const job of jobs) {
    if (job.type === 'ANALYZE' || (!job.overdue && !job.failed)) continue
    const error = recentErrors.find((e) => e.jobType === job.type)
    rows.push({
      title: t.jobTypes[job.type] + ' ' + (job.overdue ? t.late : t.failedJob),
      detail: (
        <>
          {job.failed} {t.failures}, {t.last.toLowerCase()}{' '}
          {jobTime(job.lastSucceededAt, generatedAt, language)}
        </>
      ),
      action: error && (
        <button
          type="button"
          onClick={() => onError(error.id)}
          className="rounded-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
        >
          {t.viewErrors}
        </button>
      ),
    })
  }
  if (failedAnalyses) {
    const latest = recentErrors.find((e) => e.jobType === 'ANALYZE')
    rows.push({
      title: t.failed(failedAnalyses),
      detail: latest && (
        <>
          {latest.step && t.latest + ' ' + stepName(t.steps, latest.step) + ', '}
          {jobTime(latest.at, generatedAt, language)}
        </>
      ),
      action: (
        <AdminLink page="adminAi" suffix={`?range=${range}&filter=failed`}>
          {t.viewFailed}
        </AdminLink>
      ),
    })
  }
  const rate = citationRate(citations)
  if (rate !== null && rate < 95)
    rows.push({
      title: t.low,
      detail: (
        <>
          {citations.cited}/{claims(citations)} {t.claims} {rate.toFixed(1)}%
        </>
      ),
      action: (
        <AdminLink page="adminAi" suffix={`?range=${range}&filter=low`}>
          {t.viewLow}
        </AdminLink>
      ),
    })
  if (budget.warnUsd !== null && budget.spentUsd >= budget.warnUsd)
    rows.push({
      title: t.high,
      detail: (
        <>
          {usd(budget.spentUsd)}{' '}
          {budget.limitUsd !== null && (
            <>
              {t.of} {usd(budget.limitUsd)}
            </>
          )}
        </>
      ),
      action: (
        <AdminLink page="adminCosts" suffix={'?month=' + budget.month}>
          {t.monthCost}
        </AdminLink>
      ),
    })
  for (const check of graph?.checks ?? []) {
    if (!check.count) continue
    const revenue = check.kind === 'REVENUE_OVER_100'
    rows.push({
      title: revenue ? t.mismatch(check.count) : t.checks[check.kind] + ' (' + check.count + ')',
      detail: revenue ? t.checks[check.kind] : check.nodes.map((n) => n.name).join(', '),
      action:
        check.nodes.length === 1 ? (
          <AdminLink page="adminNode" id={check.nodes[0].id}>
            {t.viewGraph}
          </AdminLink>
        ) : (
          <AdminLink page="adminGraph">{t.viewGraph}</AdminLink>
        ),
    })
  }
  if (!rows.length)
    return !jobs.length && !graph && !data.costUsd ? null : (
      <p className="flex items-center gap-2 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
        <CircleCheck aria-hidden className="size-4 text-primary dark:text-positive" />
        {t.clear}
      </p>
    )
  return (
    <Card role="region" aria-labelledby="attention" className="shrink-0 gap-3">
      <CardHeader>
        <h2 id="attention" className="flex items-center gap-2 text-base font-medium">
          <TriangleAlert aria-hidden className="size-4 dark:text-caution" />
          {t.attention(rows.length)}
        </h2>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
          {rows.map((row) => (
            <li key={row.title} className="flex flex-col items-start border-l-2 pl-3">
              <p className="font-medium">{row.title}</p>
              <p className="text-ink-muted">{row.detail}</p>
              {row.action}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
