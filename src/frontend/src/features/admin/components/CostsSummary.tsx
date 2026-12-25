import { Bad } from '@/components/common/Feedback'
import { Stats } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { costForecast } from '@/features/admin/forecast'
import { usd } from '@/features/admin/format'
import { localTime } from '@/utils/workspaceTime'
import { AdminLink } from './AdminLink'
import type { AdminCosts } from '@/types/admin.types'
import type { CostsCopy } from './CostsTypes'

export function CostsSummary({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  const limit = data.budget ? data.budget.monthlyUsd + data.budget.extraUsd : null
  const { count } = costForecast(data.days, data.asOf)
  const start = new Date(data.asOf)
  start.setUTCHours(0, 0, 0, 0)
  return (
    <Panel
      title={`${t.month} ${Number(data.month.slice(5))}`}
      note={t.asOf(localTime(data.asOf))}
      action={
        <AdminLink page="adminBudget" more>
          {data.budget ? t.editBudget : t.setBudget}
        </AdminLink>
      }
    >
      <Stats
        rows={[
          {
            label: t.spent,
            note: t.fromDay(Number(data.month.slice(5))),
            value: usd(data.spentUsd),
            foot: limit ? t.budgetPercent(Math.round((data.spentUsd / limit) * 100)) : undefined,
          },
          {
            label: t.forecast,
            note: t.recentDays(count),
            value: data.forecastUsd === null ? t.insufficient : usd(data.forecastUsd),
            foot:
              limit !== null && data.forecastUsd !== null ? (
                data.forecastUsd > limit ? (
                  <Bad>
                    {t.exceeded} {usd(data.forecastUsd - limit)}
                  </Bad>
                ) : (
                  t.remainingForecast(usd(limit - data.forecastUsd))
                )
              ) : undefined,
          },
          {
            label: t.budget,
            note: data.budget?.extraUsd ? t.extra(usd(data.budget.extraUsd)) : t.monthly,
            value: limit === null ? t.noBudget : usd(limit),
            foot:
              limit === null
                ? undefined
                : `${t.remaining} ${usd(Math.max(0, limit - data.spentUsd))}`,
          },
          {
            label: t.today,
            note: t.fromTime(localTime(start.toISOString())),
            value: usd(data.todayUsd),
            foot: data.budget ? (
              data.todayUsd >= data.budget.dailyUsd ? (
                <Bad>{t.reachedLimit(usd(data.budget.dailyUsd))}</Bad>
              ) : (
                `${t.limit} ${usd(data.budget.dailyUsd)}`
              )
            ) : undefined,
          },
        ]}
      />
    </Panel>
  )
}
