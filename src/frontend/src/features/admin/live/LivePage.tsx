import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Bad, None } from '@/components/common/Feedback'
import { Stats } from '@/components/common/Metrics'
import { Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { useAdminContent } from '@/features/admin/content'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminLive, LiveRun } from '@/types/live.types'
import { liveContent } from './content'
import { EventLog } from './EventLog'
import { actionPath, clock, money, type LiveAction } from './format'
import { EndedList, RunningList, WaitingList } from './RunList'
import { StopDialog } from './StopDialog'
import { useLive } from './useLive'

const NOTE = 'rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10'

/** Câu cho trình đọc màn hình: chỉ khi bài đang xem đổi bước hoặc kết thúc, không đọc mỗi giây. */
function useAnnouncement(run: LiveRun | undefined) {
  const t = liveContent[useLanguage()]
  const { steps } = useAdminContent()
  const [text, setText] = useState('')
  const last = useRef<{ id: string; state: string } | null>(null)
  const id = run?.id
  const state =
    run && (run.status === 'RUNNING' && run.step ? steps[run.step] : t.statuses[run.status])
  useEffect(() => {
    if (!id || !state) return
    if (last.current?.id === id && last.current.state !== state) setText(`${id}: ${state}`)
    last.current = { id, state }
  }, [id, state])
  return text
}

function Now({ data, elapsed }: { data: AdminLive; elapsed: number }) {
  const t = liveContent[useLanguage()]
  const longest = Math.max(...data.running.map((run) => (run.durationMs ?? 0) + elapsed))
  const spent = data.running.reduce((sum, run) => sum + run.costUsd, 0)
  return (
    <Panel title={t.now} note={data.holding ? t.holding : t.autoUpdate}>
      <Stats
        rows={[
          { label: t.running, note: t.limit(data.maxConcurrent), value: data.running.length },
          { label: t.waiting, note: t.order, value: data.waiting.length },
          {
            label: t.longest,
            note: t.usual,
            value: data.running.length ? clock(longest) : '—',
          },
          { label: t.cost, note: t.costNote, value: money(spent) },
        ]}
      />
    </Panel>
  )
}

export function LivePage() {
  const t = liveContent[useLanguage()]
  const { SAMPLE_LABEL } = useSiteContent()
  const [params, setParams] = useSearchParams()
  const explicit = params.get('run')
  const [automatic, setAutomatic] = useState<string | null>(null)
  const selected = explicit ?? automatic
  const live = useLive(selected)
  const { data, sending } = live
  const [stopping, setStopping] = useState<LiveRun | null>(null)
  const [notice, setNotice] = useState('')

  const runs = data ? [...data.running, ...data.waiting, ...data.ended] : []
  const run = runs.find((item) => item.id === selected)
  const announcement = useAnnouncement(run)
  const fallback = (data?.running[0] ?? data?.ended[0])?.id
  useEffect(() => {
    // Giữ bài được chọn sẵn ở lần tải đầu, kể cả khi thứ tự đổi hoặc bài đó đã xong.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!explicit && !automatic && fallback) setAutomatic(fallback)
  }, [explicit, automatic, fallback])

  function select(id: string) {
    const next = new URLSearchParams(params)
    next.set('run', id)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  async function send(path: string, done: string, body?: object) {
    setNotice('')
    const ok = await live.act(path, body)
    if (ok) setNotice(done)
    return ok
  }
  const act = (target: LiveRun, action: LiveAction, done: string) =>
    send(actionPath(target, action), done)

  async function confirmStop() {
    if (!stopping) return
    const done = stopping.status === 'WAITING' ? t.removed(stopping.id) : t.stopped(stopping.id)
    if (await act(stopping, 'stop', done)) setStopping(null)
  }

  const errorText =
    live.actionError && (live.actionError === 'finished' ? t.finished : t.actionError)
  const atRun = run && live.actionPath === actionPath(run, 'use-backup')
  const alert = errorText && !stopping && (
    <p role="alert" className={atRun ? 'px-4 pt-3' : NOTE}>
      <Bad>{errorText}</Bad>
    </p>
  )

  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Title
        title={t.title}
        note={t.note}
        side={
          data && (
            <Button
              variant={data.holding ? 'default' : 'outline'}
              disabled={sending}
              onClick={() =>
                void send('live/hold', data.holding ? t.releasedNote : t.heldNote, {
                  holding: !data.holding,
                })
              }
            >
              {data.holding ? <Play aria-hidden /> : <Pause aria-hidden />}
              {data.holding ? t.release : t.hold}
            </Button>
          )
        }
      />
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
      <p role="status" className={NOTE + ' empty:hidden'}>
        {notice}
      </p>
      {!data && live.error === undefined && <AdminLoading spans={['', '']} />}
      {!data && live.error !== undefined && <ReadError error={live.error} reload={live.reload} />}
      {data && (
        <>
          {live.error !== undefined && (
            <p role="alert" className={NOTE}>
              <Bad>{t.lost}</Bad>
            </p>
          )}
          {!atRun && alert}
          <Now data={data} elapsed={live.elapsed} />
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="flex min-w-0 flex-col gap-4">
              <RunningList
                runs={data.running}
                selected={selected}
                onSelect={select}
                elapsed={live.elapsed}
                holding={data.holding}
              />
              <WaitingList
                runs={data.waiting}
                sending={sending}
                onFirst={(target) => void act(target, 'move-first', t.movedFirst(target.id))}
                onRemove={setStopping}
              />
              <EndedList runs={data.ended} selected={selected} onSelect={select} />
            </div>
            {run ? (
              <EventLog
                run={run}
                events={live.events}
                sending={sending}
                error={atRun && alert}
                onBackup={() => void act(run, 'use-backup', t.swapped(run.id))}
                onStop={() => setStopping(run)}
              />
            ) : (
              <Panel title={t.log}>
                <None>{explicit ? t.missing(explicit) : t.nothing}</None>
              </Panel>
            )}
          </div>
        </>
      )}
      {stopping && (
        <StopDialog
          run={
            runs.find((item) => item.id === stopping.id && item.status === stopping.status) ??
            stopping
          }
          sending={sending}
          errorText={errorText || undefined}
          onClose={() => {
            live.clearActionError()
            setStopping(null)
          }}
          onConfirm={() => void confirmStop()}
        />
      )}
    </div>
  )
}
