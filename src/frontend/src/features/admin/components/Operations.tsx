import { ChevronDown } from 'lucide-react'
import { Grid } from '@/components/common/Grid'
import { Bad, Chip, None } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { useAdminContent } from '@/features/admin/content'
import { jobTime, stepName } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminMetrics } from '@/types/admin.types'
import { providerForError } from '@/utils/providerForError'
import { AdminLink } from './AdminLink'

export function Operations({
  data,
  period,
  open,
  onOpen,
}: {
  data: AdminMetrics
  period: string
  open?: string
  onOpen: (id?: string) => void
}) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { jobs, recentErrors } = data
  const activity = (running: number, queued: number) =>
    running + ' ' + t.running + ', ' + queued + ' ' + t.queued
  const time = (at: string | null) => jobTime(at, data.generatedAt, lang)
  return (
    <>
      <Panel
        title={t.jobs}
        note={
          jobs.length
            ? activity(
                jobs.reduce((n, j) => n + j.running, 0),
                jobs.reduce((n, j) => n + j.queued, 0),
              )
            : undefined
        }
        className="md:col-span-2 [&_th]:[overflow-wrap:normal]"
      >
        {!jobs.length ? (
          <None>{t.noJobs}</None>
        ) : (
          <Grid
            caption={t.jobStatus}
            cols={[
              { head: t.jobs },
              { head: t.active, end: true, minor: true },
              { head: t.errors, end: true },
              { head: t.last, minor: true },
              { head: t.schedule },
            ]}
            rows={jobs.map((j) => ({
              key: j.type,
              sub: t.jobActivity(j.running, j.queued) + ' · ' + time(j.lastSucceededAt),
              cells: [
                j.type === 'ANALYZE' ? (
                  <AdminLink page="adminLive">{t.jobTypes[j.type]}</AdminLink>
                ) : (
                  t.jobTypes[j.type]
                ),
                j.running + ' / ' + j.queued,
                j.failed ? <Bad>{j.failed}</Bad> : 0,
                time(j.lastSucceededAt),
                <span className="whitespace-nowrap">
                  {j.overdue === null ? t.manual : j.overdue ? <Bad>{t.overdue}</Bad> : t.onTime}
                </span>,
              ],
            }))}
          />
        )}
      </Panel>
      <Panel
        id="errors"
        title={t.recent}
        note={recentErrors.length ? t.showMessage : undefined}
        className="md:col-span-2"
      >
        {!recentErrors.length ? (
          <None>{t.noErrors(period)}</None>
        ) : (
          <Grid
            caption={t.recent}
            cols={[
              { head: t.code },
              { head: t.where, minor: true },
              { head: t.tries, end: true, minor: true },
              { head: t.at, end: true },
            ]}
            rows={recentErrors.map((e) => {
              const where = [t.jobTypes[e.jobType], stepName(t.steps, e.step)]
                .filter(Boolean)
                .join(' · ')
              const expanded = open === e.id
              const provider = providerForError(e.code)
              return {
                key: e.id,
                sub: where + ' · ' + t.attempts(e.attempts),
                cells: [
                  <button
                    id={'error-' + e.id}
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => onOpen(expanded ? undefined : e.id)}
                    className="flex items-center gap-1 rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <Chip>{e.code}</Chip>
                    <ChevronDown
                      aria-hidden
                      className={'size-3.5 shrink-0 ' + (expanded ? 'rotate-180' : '')}
                    />
                  </button>,
                  where,
                  e.attempts,
                  time(e.at),
                ],
                detail: expanded ? (
                  <span className="text-ink-muted">
                    {e.message}{' '}
                    {e.analysisId && (
                      <AdminLink page="adminAnalysis" id={e.analysisId}>
                        {t.viewRun}
                      </AdminLink>
                    )}{' '}
                    {provider && (
                      <AdminLink page="adminProvider" id={provider}>
                        {t.openProvider[provider]}
                      </AdminLink>
                    )}
                  </span>
                ) : null,
              }
            })}
          />
        )}
      </Panel>
    </>
  )
}
