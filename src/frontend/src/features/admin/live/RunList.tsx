import type { ReactNode } from 'react'
import { ArrowUp, CircleCheck, CircleX, OctagonX } from 'lucide-react'
import { Bad, Chip, None } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { useAdminContent } from '@/features/admin/content'
import { AdminLink } from '@/features/admin/components/AdminLink'
import { useOverviewContent } from '@/features/workspace/content'
import { useLanguage } from '@/hooks/useLanguage'
import type { AnalysisStep } from '@/types/analysis.types'
import type { LiveRun } from '@/types/live.types'
import { liveContent } from './content'
import { clock, money, SLOW_MS } from './format'

const STEPS: AnalysisStep[] = ['READ', 'EXTRACT', 'PROPAGATE', 'WRITE', 'VERIFY']
const ROW =
  'rounded-lg text-left hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground/5'

/** "Hệ thống tự chạy · Thương mại, thuế quan" */
export function useOrigin() {
  const t = liveContent[useLanguage()]
  const { family } = useOverviewContent()
  return (run: LiveRun) =>
    (run.origin === 'USER' ? t.user : t.system) + (run.family ? ` · ${family[run.family]}` : '')
}

type ListProps = {
  runs: LiveRun[]
  selected: string | null
  onSelect: (id: string) => void
}

function Progress({ step }: { step: AnalysisStep | null }) {
  const { steps } = useAdminContent()
  const current = step ? STEPS.indexOf(step) : -1
  return (
    <span className="block w-full">
      <span aria-hidden className="grid grid-cols-5 gap-1">
        {STEPS.map((key, index) => (
          <span
            key={key}
            className={
              'h-1.5 rounded-full ' +
              (index < current
                ? 'bg-(--chart-2)'
                : index === current
                  ? 'bg-(--chart-2) motion-safe:animate-pulse'
                  : 'bg-foreground/10')
            }
          />
        ))}
      </span>
      {step && (
        <span className="mt-1.5 block text-xs">
          {current + 1}/{STEPS.length} · {steps[step]}
        </span>
      )}
    </span>
  )
}

export function RunningList({
  runs,
  selected,
  onSelect,
  elapsed,
  holding,
}: ListProps & { elapsed: number; holding: boolean }) {
  const t = liveContent[useLanguage()]
  const origin = useOrigin()
  return (
    <Panel title={t.running}>
      {runs.length === 0 ? (
        <None>{holding ? t.holding : t.noRunning}</None>
      ) : (
        <ul className="flex flex-col p-1">
          {runs.map((run) => {
            const age = (run.durationMs ?? 0) + elapsed
            return (
              <li key={run.id}>
                <button
                  type="button"
                  aria-pressed={selected === run.id}
                  onClick={() => onSelect(run.id)}
                  className={'flex w-full flex-col gap-3 p-3 ' + ROW}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span>
                      <Chip>{run.id}</Chip>
                      <span className="mt-1 block text-xs text-ink-muted">{origin(run)}</span>
                    </span>
                    <span className="shrink-0 text-right font-medium tabular-nums">
                      {clock(age)}
                      <span className="block text-xs font-normal text-ink-muted">
                        {money(run.costUsd)}
                      </span>
                    </span>
                  </span>
                  <Progress step={run.step} />
                  {age > SLOW_MS && <Bad>{t.slow}</Bad>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

export function WaitingList({
  runs,
  sending,
  onFirst,
  onRemove,
}: {
  runs: LiveRun[]
  sending: boolean
  onFirst: (run: LiveRun) => void
  onRemove: (run: LiveRun) => void
}) {
  const t = liveContent[useLanguage()]
  const origin = useOrigin()
  return (
    <Panel title={`${t.waiting} (${runs.length})`}>
      {runs.length === 0 ? (
        <None>{t.noWaiting}</None>
      ) : (
        <ol className="divide-y">
          {runs.map((run, index) => (
            <li
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <p>
                {index + 1}. <Chip>{run.id}</Chip>
                <span className="mt-1 block text-xs text-ink-muted">{origin(run)}</span>
              </p>
              <div className="flex gap-1">
                {index > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={sending}
                    aria-label={t.firstRun(run.id)}
                    onClick={() => onFirst(run)}
                  >
                    <ArrowUp aria-hidden />
                    {t.first}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={sending}
                  aria-label={t.removeRun(run.id)}
                  onClick={() => onRemove(run)}
                >
                  {t.remove}
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

const endIcon: Partial<Record<LiveRun['status'], ReactNode>> = {
  DONE: <CircleCheck aria-hidden className="size-4 text-primary dark:text-positive" />,
  FAILED: <CircleX aria-hidden className="size-4 dark:text-destructive" />,
  STOPPED: <OctagonX aria-hidden className="size-4" />,
}

export function EndedList({ runs, selected, onSelect }: ListProps) {
  const t = liveContent[useLanguage()]
  return (
    <Panel title={t.ended} action={<AdminLink page="adminAi">{t.allRuns}</AdminLink>}>
      {runs.length === 0 ? (
        <None>{t.noEnded}</None>
      ) : (
        <ul className="p-1">
          {runs.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                aria-pressed={selected === run.id}
                onClick={() => onSelect(run.id)}
                className={
                  'flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 ' + ROW
                }
              >
                <span className="flex items-center gap-2">
                  {endIcon[run.status]}
                  <Chip>{run.id}</Chip>
                  {t.statuses[run.status]}
                </span>
                <span className="text-xs text-ink-muted tabular-nums">
                  {run.durationMs ? `${clock(run.durationMs)} · ` : ''}
                  {money(run.costUsd)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
