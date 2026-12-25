import { ROUTES } from '@/config/appConfig'
import { useUsageContent } from './usage/content'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { More } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import type { ResourceState } from '@/hooks/useResource'
import type { UsageEntry } from '@/types/billing.types'
import { useBillingContent } from '../content'
import { dayMonthTime } from '../format'
import { BlockState } from './BlockState'

export function Charge({ entry }: { entry: UsageEntry }) {
  const t = useBillingContent()
  if (entry.events.reduce((sum, event) => sum - event.amount, 0) > 0) {
    return <span className="font-medium">−1</span>
  }
  return (
    <span className="whitespace-nowrap text-ink-muted">
      {entry.outcome === 'REUSED' ? t.notCharged : t.refunded}
    </span>
  )
}

export function RecentUsage({ entries }: { entries: ResourceState<UsageEntry[]> }) {
  const t = useBillingContent()
  const recent = entries.data?.slice(0, 5)
  const usage = useUsageContent()
  return (
    <Panel title={t.recent} action={<More to={ROUTES.billingUsage}>{usage.viewAll}</More>}>
      <BlockState of={[entries]} />
      {recent &&
        (recent.length === 0 ? (
          <None>{t.noUsage}</None>
        ) : (
          <Grid
            caption={t.recentCaption}
            cols={[{ head: t.post }, { head: t.result, minor: true }, { head: t.turns, end: true }]}
            rows={recent.map((entry) => {
              const outcome = t.outcomes[entry.outcome ?? 'PROCESSING']
              return {
                key: entry.id,
                sub: outcome,
                cells: [
                  <>
                    {entry.title}
                    <span className="block text-xs text-ink-muted">{dayMonthTime(entry.at)}</span>
                  </>,
                  outcome,
                  <Charge entry={entry} />,
                ],
              }
            })}
          />
        ))}
    </Panel>
  )
}
