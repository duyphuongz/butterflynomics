import { Bad, Chip } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Stats } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { costForecast, reachDay } from '@/features/admin/forecast'
import { jobTime, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminCosts } from '@/types/admin.types'
import { AdminLink } from './AdminLink'
import type { CostsCopy } from './CostsTypes'

export function CostsRungs({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  const budget = data.budget
  const forecast = costForecast(data.days, data.asOf)
  if (!budget) return null
  const limit = budget.monthlyUsd + budget.extraUsd
  const when = (amount: number) => {
    const day = reachDay(amount, data.spentUsd, forecast)
    if (day === 'hit') return t.hit
    if (day === 'unknown') return t.insufficient
    return day === 'never' ? t.never : `${day}/${Number(data.month.slice(5))}`
  }
  return (
    <Panel
      title={t.rungs}
      note={t.rungNote}
      action={
        <AdminLink page="adminBudget" more>
          {t.editRungs}
        </AdminLink>
      }
    >
      <Grid
        caption={t.rungs}
        cols={[
          { head: t.level },
          { head: t.threshold, end: true },
          { head: t.expected, end: true, minor: true },
        ]}
        rows={budget.rungs.map((r) => {
          const reached = when((limit * r.percent) / 100)
          return {
            key: r.kind,
            sub: r.enabled ? reached : undefined,
            cells: [
              t[r.kind],
              r.enabled ? `${usd((limit * r.percent) / 100)} (${r.percent}%)` : t.disabled,
              r.enabled ? reached === t.hit ? <Bad>{reached}</Bad> : reached : '—',
            ],
          }
        })}
      />
    </Panel>
  )
}

export function CostsPerUnit({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  return (
    <Panel title={t.each} note={t.eachNote}>
      <Stats
        className="grid-cols-2"
        rows={[
          {
            label: t.analysis,
            note: t.averageAnalyses(data.analysisCount),
            value: data.perAnalysisUsd === null ? '—' : usd(data.perAnalysisUsd),
          },
          {
            label: t.user,
            note: data.perUser ? t.userCount(data.perUser.users) : undefined,
            value: data.perUser ? usd(data.perUser.averageUsd) : '—',
            foot: data.perUser ? `${t.max} ${usd(data.perUser.maxUsd)}` : undefined,
          },
          { label: t.wasted, note: t.wastedNote, value: usd(data.wastedUsd) },
          {
            label: t.saved,
            note: t.savedNote(data.reused.count),
            value: usd(data.reused.savedUsd),
          },
        ]}
      />
    </Panel>
  )
}

export function CostsTop({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  const language = useLanguage()
  return (
    <Panel title={t.top} note={t.topNote}>
      <Grid
        caption={t.top}
        cols={[
          { head: t.code },
          { head: t.origin, minor: true },
          { head: t.time, end: true, minor: true },
          { head: t.cost, end: true },
        ]}
        rows={data.topAnalyses.map((r) => ({
          key: r.id,
          cells: [
            <AdminLink page="adminAnalysis" id={r.id}>
              <Chip>{r.id}</Chip>
            </AdminLink>,
            r.origin === 'SYSTEM' ? t.system : t.submitted,
            jobTime(r.createdAt, data.asOf, language),
            usd(r.costUsd),
          ],
        }))}
      />
    </Panel>
  )
}
