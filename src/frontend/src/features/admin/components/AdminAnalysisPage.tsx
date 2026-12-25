import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Circle, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { None } from '@/components/common/Feedback'
import { Stats } from '@/components/common/Metrics'
import { Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSiteContent } from '@/config/siteContent'
import { useAdminContent } from '@/features/admin/content'
import { adminDate, claims, duration, runCost } from '@/features/admin/format'
import { getAdminRun } from '@/features/admin/services/adminApi'
import { useOverviewContent } from '@/features/workspace/content'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import type { AdminRun } from '@/types/admin.types'
import type { AnalysisStep } from '@/types/analysis.types'
import { localTime } from '@/utils/workspaceTime'
import { RunDetail } from './RunDetail'
import { AdminBack } from './AdminLink'

function Summary({ run }: { run: AdminRun }) {
  const t = useAdminContent()
  const { family } = useOverviewContent()
  const lang = useLanguage()
  const { status, step, citations, createdAt } = run
  const time = adminDate(createdAt, lang) + ', ' + localTime(createdAt)
  return (
    <Panel
      title={run.origin === 'USER' ? t.submitted : run.content?.title}
      note={
        <>
          {run.family ? family[run.family] : '—'} · <time dateTime={createdAt}>{time}</time>
        </>
      }
    >
      <Stats
        rows={[
          {
            label: t.state,
            note:
              status === 'COMPLETED' ? t.locked : step ? t.atStep + ' ' + t.steps[step] : t.queued,
            value: (
              <span aria-live="polite">
                {status === 'COMPLETED'
                  ? t.done
                  : status === 'FAILED'
                    ? t.failedStep
                    : t.processing}
              </span>
            ),
          },
          { label: t.time, note: t.totalTime, value: duration(run.durationMs, t.seconds) },
          { label: t.fee, note: t.totalFee, value: runCost(run) },
          {
            label: t.citations,
            note: t.validClaims,
            value: citations && claims(citations) ? citations.cited + '/' + claims(citations) : '—',
          },
        ]}
      />
    </Panel>
  )
}

const icons = {
  DONE: CircleCheck,
  FAILED: CircleAlert,
  RUNNING: LoaderCircle,
  WAITING: Circle,
  SKIPPED: Circle,
}

function Steps({ run }: { run: AdminRun }) {
  const t = useAdminContent()
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const detail = useRef<HTMLDivElement>(null)
  const { steps } = run
  const selected =
    steps.find((s) => s.step === state?.step) ??
    steps.find((s) => s.status === 'FAILED' || s.status === 'RUNNING') ??
    steps[steps.length - 1]
  const total = Math.max(1, run.durationMs ?? 0)
  function select(step: AnalysisStep) {
    void navigate({ pathname, search }, { replace: true, state: { ...state, step } })
    requestAnimationFrame(() => {
      const panel = detail.current
      if (
        panel &&
        panel.getBoundingClientRect().top >
          (panel.previousElementSibling?.getBoundingClientRect().top ?? Infinity)
      )
        panel.scrollIntoView({ block: 'nearest' })
    })
  }
  return (
    <div className="grid shrink-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <Panel
        title={t.stepsTitle}
        note={
          <>
            <span className="hidden xl:inline">{t.chooseStep}</span>
            <span className="xl:hidden">{t.chooseBelow}</span>
          </>
        }
      >
        <ol className="p-1">
          {steps.map(({ step, status, durationMs }, i) => {
            const Icon = icons[status]
            const elapsed = duration(durationMs, t.seconds)
            const label = {
              DONE: elapsed,
              FAILED: t.failedAfter + ' ' + elapsed,
              RUNNING: t.working,
              SKIPPED: t.notRun,
              WAITING: t.notRun,
            }[status]
            const start = steps.slice(0, i).reduce((sum, s) => sum + (s.durationMs ?? 0), 0)
            const active = selected.step === step
            return (
              <li key={step}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls="run-detail"
                  onClick={() => select(step)}
                  className="flex w-full flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground/8"
                >
                  <span className="flex w-full items-center gap-2">
                    <Icon
                      aria-hidden
                      className={
                        'size-4 shrink-0 ' +
                        (status === 'FAILED'
                          ? 'dark:text-destructive'
                          : Icon === Circle
                            ? 'text-ink-muted'
                            : 'text-(--link) dark:text-chart-3')
                      }
                    />
                    <span className={'flex-1 ' + (active ? 'font-semibold' : '')}>
                      {t.steps[step]}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">{label}</span>
                  </span>
                  <span
                    aria-hidden
                    className="ml-6 h-1.5 overflow-hidden rounded-full bg-foreground/8"
                  >
                    <span
                      className="block h-full rounded-full bg-(--chart-2)"
                      style={{
                        width: ((durationMs ?? 0) / total) * 100 + '%',
                        marginLeft: (start / total) * 100 + '%',
                      }}
                    />
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </Panel>
      <div id="run-detail" ref={detail} className="min-w-0 scroll-m-4 [overflow-wrap:anywhere]">
        <Panel
          title={t.steps[selected.step]}
          note={t.stepNumber(steps.indexOf(selected) + 1, steps.length)}
        >
          <RunDetail run={run} item={selected} />
        </Panel>
      </div>
    </div>
  )
}

function Loading() {
  const { routeLoading } = useSiteContent()
  return (
    <div aria-busy="true" className="grid shrink-0 grid-cols-1 gap-4 xl:grid-cols-2">
      <span role="status" className="sr-only">
        {routeLoading}
      </span>
      {['col-span-full', '', ''].map((span, i) => (
        <Card key={i} className={'gap-4 p-4 ' + span}>
          <Skeleton className="h-5 w-1/3 bg-foreground/10" />
          <Skeleton className="h-40 bg-foreground/10" />
        </Card>
      ))}
    </div>
  )
}

export function AdminAnalysisPage({ id }: { id: string }) {
  const t = useAdminContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const lang = useLanguage()
  const { data, error, refreshing, reload, status } = useResource(
    async () => ({
      run: await getAdminRun(id),
      receivedAt: new Date().toISOString(),
    }),
    { key: lang },
  )
  const missing = error instanceof ApiError && error.status === 404
  useEffect(() => {
    if (data?.run.status !== 'PROCESSING' || refreshing || missing) return
    const timer = window.setTimeout(reload, 3000)
    return () => window.clearTimeout(timer)
  }, [data, refreshing, missing, reload])

  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <AdminBack page="adminAnalysis" />
      <Title
        title={
          <>
            {t.jobTypes.ANALYZE} <span className="font-mono">{id}</span>
          </>
        }
      />
      {status === 'loading' && <Loading />}
      {missing ? (
        <Panel title={t.notFound}>
          <None>{t.unknownId}</None>
        </Panel>
      ) : (
        <>
          {error !== undefined && (
            <>
              <ReadError error={error} reload={reload} />
              {data && (
                <p className="text-sm text-ink-muted">
                  {t.updated} <time dateTime={data.receivedAt}>{localTime(data.receivedAt)}</time>
                </p>
              )}
            </>
          )}
          {data && (
            <>
              <Summary run={data.run} />
              <Steps run={data.run} />
            </>
          )}
        </>
      )}
    </div>
  )
}
