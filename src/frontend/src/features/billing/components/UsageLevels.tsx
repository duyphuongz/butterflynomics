import { useId, type ReactNode } from 'react'
import { Bad } from '@/components/common/Feedback'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Skeleton } from '@/components/ui/skeleton'
import type { ResourceState } from '@/hooks/useResource'
import type { Billing, Usage } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { localTime } from '@/utils/workspaceTime'
import { useBillingContent } from '../content'
import { quotaState } from '../quota'
import { BlockState } from './BlockState'

function Meter({
  label,
  used,
  total,
  children,
}: {
  label: string
  used: number
  total: number
  children?: ReactNode
}) {
  const t = useBillingContent()
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span id={id} className="font-medium">
          {label}
        </span>
        <span className="tabular-nums">
          <span className="font-semibold">{used}</span>
          <span className="text-ink-muted">
            /{total} {t.unit}
          </span>
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(used, total)}
        aria-valuetext={`${used}/${total} ${t.unit}`}
        className="h-2 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className="h-full rounded-full bg-(--chart-2)"
          style={{ width: `${Math.min(100, total ? (used / total) * 100 : 0)}%` }}
        />
      </div>
      <div className="text-xs text-ink-muted">{children}</div>
    </div>
  )
}

function Forecast({
  usage,
  used,
  total,
}: {
  usage: ResourceState<Usage>
  used: number
  total: number
}) {
  const t = useBillingContent()
  if (used >= total) return t.usedUp
  if (usage.error !== undefined) return <ReadError error={usage.error} reload={usage.reload} />
  if (!usage.data) return <Skeleton className="h-3 w-2/3" />
  const { forecast } = usage.data
  if (forecast === null) return t.noForecast
  return forecast > total ? <Bad>{t.runOut}</Bad> : t.forecast(forecast)
}

export function UsageLevels({
  billing,
  quota,
  usage,
}: {
  billing: ResourceState<Billing>
  quota: ResourceState<AnalysisQuota>
  usage: ResourceState<Usage>
}) {
  const t = useBillingContent()
  const data = quota.data
  const carried = billing.data?.cycle.carried ?? 0
  return (
    <Panel title={t.usage}>
      <BlockState of={[quota]} />
      {data && (
        <div className="grid gap-5 p-4">
          <Meter label={t.today} used={data.used} total={quotaState(data).dayLimit}>
            <p>
              {quotaState(data).dayLimit < data.limit
                ? t.selfNote(quotaState(data).dayLimit, data.limit)
                : t.dayNote(localTime(data.resetsAt))}
            </p>
          </Meter>
          {data.cycle && (
            <Meter label={t.thisCycle} used={data.cycle.used} total={data.cycle.limit}>
              <Forecast usage={usage} used={data.cycle.used} total={data.cycle.limit} />
            </Meter>
          )}
          {carried > 0 && data.cycle && (
            <p className="text-xs text-ink-muted">
              {t.carried(data.cycle.limit - carried, carried)}
            </p>
          )}
        </div>
      )}
    </Panel>
  )
}
