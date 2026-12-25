import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Circle, CircleCheck, LoaderCircle, ListChecks } from 'lucide-react'
import { ReadError } from '@/components/common/ReadError'
import { ReusedNotice } from '@/features/billing/components/ReusedNotice'
import { ScoreResult } from '@/features/ledger/components/ScoreResult'
import { useAnalysisContent } from '@/features/workspace/content'
import { getAnalysis } from '@/features/workspace/services/analysisApi'
import { useResource } from '@/hooks/useResource'
import type { AnalysisStep } from '@/types/analysis.types'
import { AnalysisNavigation } from './AnalysisNavigation'
import { AnalysisTopBar } from './AnalysisTopBar'
import { Failure } from './Failure'
import { AnalysisLoadError, AnalysisLoading } from './LoadStates'
import { Paper, Section } from './Paper'
import { Report } from './Report'

const steps: AnalysisStep[] = ['READ', 'EXTRACT', 'PROPAGATE', 'WRITE', 'VERIFY']

function Progress({ step }: { step: AnalysisStep | null }) {
  const { progress } = useAnalysisContent()
  const current = step ? steps.indexOf(step) : -1
  return (
    <Section id="progress" title={progress.title} icon={ListChecks}>
      {!step && <p>{progress.queued}</p>}
      <ol className="divide-y text-sm">
        {steps.map((key, i) => {
          const active = i === current
          return (
            <li
              key={key}
              aria-current={active ? 'step' : undefined}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              {active ? (
                <LoaderCircle
                  aria-hidden
                  className="size-4 animate-spin text-(--link) motion-reduce:animate-none dark:text-chart-3"
                />
              ) : i < current ? (
                <CircleCheck aria-hidden className="size-4 text-(--link) dark:text-chart-3" />
              ) : (
                <Circle aria-hidden className="size-4 text-ink-muted/60" />
              )}
              <span
                className={`flex-1 ${active ? 'font-semibold' : i > current ? 'text-ink-muted' : ''}`}
              >
                {progress.steps[key]}
              </span>
              <span
                className={
                  active
                    ? 'text-xs font-medium text-(--link) dark:text-chart-3'
                    : 'text-xs text-ink-muted'
                }
              >
                {active ? progress.current : i < current ? progress.done : progress.waiting}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="pt-2 text-sm leading-relaxed text-ink-muted">{progress.note}</p>
    </Section>
  )
}

export function AnalysisPage({ id }: { id: string }) {
  const copy = useAnalysisContent()
  const { data, error, reload, refreshing, status } = useResource(() => getAnalysis(id))
  const ranked = useLocation().state?.ranked === true
  useEffect(() => {
    if (data?.status !== 'PROCESSING' || refreshing) return
    const timer = window.setTimeout(reload, 3000)
    return () => window.clearTimeout(timer)
  }, [data, refreshing, reload])
  const announcement =
    data?.status === 'PROCESSING'
      ? data.step
        ? copy.progress.steps[data.step]
        : copy.progress.queued
      : data?.status === 'COMPLETED'
        ? copy.progress.ready
        : ''
  const sections =
    status === 'loading' ? ranked : data?.status === 'COMPLETED' && !!data.report.ranking
  return (
    <>
      <AnalysisTopBar />
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
      {sections && <AnalysisNavigation id={id} current="report" />}
      <ReusedNotice />
      {status === 'loading' && <AnalysisLoading />}
      {status === 'error' && (
        <AnalysisLoadError error={error} reload={reload} title={copy.loadFailed} />
      )}
      {data?.status === 'PROCESSING' && (
        <Paper item={data}>
          <Progress step={data.step} />
          {error !== undefined && <ReadError error={error} reload={reload} />}
        </Paper>
      )}
      {data?.status === 'FAILED' && (
        <Paper item={data}>
          <Failure item={data} />
        </Paper>
      )}
      {data?.status === 'COMPLETED' && (
        <Report
          item={data}
          before={
            // Kết quả chấm chỉ hiện với bài đã chấm và có chi tiết điểm (spec 013 mục 6).
            data.scoring?.state === 'SCORED' && data.score ? <ScoreResult item={data} /> : undefined
          }
        />
      )}
    </>
  )
}
