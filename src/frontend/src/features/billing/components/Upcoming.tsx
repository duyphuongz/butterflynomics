import { Panel } from '@/components/common/Panel'
import type { ResourceState } from '@/hooks/useResource'
import type { Billing, Plan } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { useBillingContent, type BillingCopy } from '../content'
import { dayAfter, dayMonth, fullDate, resetMoment } from '../format'
import { quotaState } from '../quota'
import { BlockState } from './BlockState'

type Item = { when: string; what: string; note: string }

function schedule(t: BillingCopy, billing: Billing, plans: Plan[], quota: AnalysisQuota): Item[] {
  const { status, next, cycle, plan } = billing
  const perCycle = (id: Plan['id']) => plans.find((item) => item.id === id)?.perCycle ?? 0
  const card = billing.card?.last4 ?? ''
  const state = quotaState(quota)
  const items: Item[] = []
  // Hết lượt kỳ thì mai cũng không có lượt ngày mới.
  if (state.reason !== 'CYCLE') {
    items.push({
      when: resetMoment(quota.resetsAt, t),
      what: t.dayReset(state.dayLimit),
      note: t.dayResetNote,
    })
  }
  if (status === 'PAST_DUE' && next) {
    items.push(
      {
        when: fullDate(billing.retries[0] ?? next.at),
        what: t.retryCharge(t.money(next.amountVnd)),
        note: t.fromCard(card),
      },
      {
        when: t.whenPaid,
        what: t.whenPaidTitle(t.plans[plan]),
        note: t.whenPaidNote(perCycle(plan), dayMonth(cycle.from)),
      },
    )
    return items
  }
  if (next && next.amountVnd > 0) {
    items.push({
      when: fullDate(next.at),
      what: t.charge(t.money(next.amountVnd), t.plans[next.plan]),
      note: t.chargeNote(card),
    })
  }
  items.push({
    when: fullDate(dayAfter(cycle.to)),
    what: t.refill(perCycle(next?.plan ?? plan)),
    note: t.noCarry,
  })
  return items
}

export function Upcoming({
  billing,
  plans,
  quota,
}: {
  billing: ResourceState<Billing>
  plans: ResourceState<Plan[]>
  quota: ResourceState<AnalysisQuota>
}) {
  const t = useBillingContent()
  return (
    <Panel title={t.upcoming}>
      <BlockState of={[billing, plans, quota]} />
      {billing.data && plans.data && quota.data && (
        <ol className="divide-y">
          {schedule(t, billing.data, plans.data, quota.data).map((item) => (
            <li
              key={item.what}
              className="grid gap-x-4 gap-y-0.5 px-4 py-3 @md:grid-cols-[8.5rem_minmax(0,1fr)]"
            >
              <p className="text-ink-muted tabular-nums">{item.when}</p>
              <p>
                <span className="font-medium">{item.what}</span>
                <span className="block text-xs text-ink-muted">{item.note}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
