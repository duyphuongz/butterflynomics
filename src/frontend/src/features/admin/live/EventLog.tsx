import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, LoaderCircle, OctagonX, Shuffle } from 'lucide-react'
import { None } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { useAdminContent } from '@/features/admin/content'
import { modelName } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { LiveEvent, LiveRun } from '@/types/live.types'
import { eventText, liveContent } from './content'
import { clock, money } from './format'
import { useOrigin } from './RunList'

function Line({ event, current }: { event: LiveEvent; current: boolean }) {
  const language = useLanguage()
  const t = liveContent[language]
  const { steps, models } = useAdminContent()
  const icon = event.failed ? (
    <CircleAlert aria-hidden className="mt-0.5 size-4 dark:text-destructive" />
  ) : current ? (
    <LoaderCircle
      aria-hidden
      className="mt-0.5 size-4 text-(--link) motion-safe:animate-spin dark:text-chart-3"
    />
  ) : (
    <CircleCheck aria-hidden className="mt-0.5 size-4 text-(--link) dark:text-chart-3" />
  )
  const details = [
    steps[event.step],
    t.actors[event.actor],
    event.model && modelName(models, event.model),
    event.tokens && t.tokens(event.tokens.in, event.tokens.out),
    event.costUsd !== null && money(event.costUsd),
  ].filter(Boolean)
  return (
    <li className="grid grid-cols-[2.5rem_1rem_minmax(0,1fr)] gap-2 px-4 py-2.5">
      <span className="text-xs leading-5 text-ink-muted tabular-nums">{clock(event.atMs)}</span>
      {icon}
      <span>
        <span className={current ? 'font-medium' : ''}>{eventText(event, language)}</span>
        <span className="block text-xs text-ink-muted">{details.join(' · ')}</span>
      </span>
    </li>
  )
}

type Props = {
  run: LiveRun
  /** undefined: nhật ký của bài này chưa tải xong lần nào. */
  events: LiveEvent[] | undefined
  sending: boolean
  error: ReactNode
  onBackup: () => void
  onStop: () => void
}

export function EventLog({ run, events, sending, error, onBackup, onStop }: Props) {
  const t = liveContent[useLanguage()]
  const origin = useOrigin()
  return (
    <Panel
      title={
        <>
          {t.log} <span className="font-mono">{run.id}</span>
        </>
      }
      note={run.origin === 'USER' ? t.userNote : origin(run)}
      action={
        run.status === 'RUNNING' && (
          <div className="flex flex-wrap justify-end gap-1">
            {run.canUseBackup && (
              <Button size="sm" variant="outline" disabled={sending} onClick={onBackup}>
                <Shuffle aria-hidden />
                {t.backup}
              </Button>
            )}
            <Button size="sm" variant="outline" disabled={sending} onClick={onStop}>
              <OctagonX aria-hidden />
              {t.stop}
            </Button>
          </div>
        )
      }
    >
      {error}
      {!events ? (
        <None>{t.loading}</None>
      ) : events.length === 0 ? (
        <None>{run.status === 'WAITING' ? t.notStarted : t.noLog}</None>
      ) : (
        <ol aria-label={t.logLabel(run.id)} className="divide-y">
          {events.toReversed().map((event, index) => (
            <Line key={event.seq} event={event} current={index === 0 && run.status === 'RUNNING'} />
          ))}
        </ol>
      )}
    </Panel>
  )
}
