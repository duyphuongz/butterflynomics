import { Stats, type Stat } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import type { ResourceState } from '@/hooks/useResource'
import type { Billing } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { localTime } from '@/utils/workspaceTime'
import { useBillingContent, type BillingCopy } from '../content'
import { dayMonth, daysUntil, fullDate } from '../format'
import { quotaState } from '../quota'
import { BlockState } from './BlockState'
import { More } from '@/components/common/PageHeader'
import { ROUTES } from '@/config/appConfig'
import { usePlansContent } from './plans/content'
import { Link } from 'react-router-dom'

function figures(
  t: BillingCopy,
  billing: Billing,
  quota: AnalysisQuota,
  closedToday: string,
): Stat[] {
  const state = quotaState(quota)
  const { next, status, cycle } = billing
  const charge = next && next.amountVnd > 0 ? next : null
  const rows: (Stat | false)[] = [
    {
      label: t.leftToday,
      // Hết lượt của kỳ thì sang ngày mới cũng chưa có lượt.
      note:
        state.reason === 'CLOSED'
          ? closedToday
          : state.reason === 'CYCLE'
            ? t.newFrom(fullDate(state.availableAt))
            : t.resetNote(localTime(quota.resetsAt)),
      value: state.left,
      foot: t.used(quota.used, state.dayLimit),
    },
    !!quota.cycle && {
      label: t.leftCycle,
      note: t.daysLeft(daysUntil(cycle.to)),
      value: Math.max(0, quota.cycle.limit - quota.cycle.used),
      foot: t.used(quota.cycle.used, quota.cycle.limit),
    },
    {
      label: t.nextCharge,
      note:
        status === 'PAST_DUE'
          ? t.waitingPayment
          : charge
            ? t.onDate(fullDate(charge.at))
            : t.noCharge,
      value: t.money(charge?.amountVnd ?? 0),
      foot: charge ? t.withTax : t.noAutoCharge,
    },
    {
      label: t.totalPaid,
      note: t.noRefunds,
      value: t.money(billing.totalPaidVnd),
      foot: (
        <Link className="underline" to={ROUTES.billingInvoices}>
          {t.invoices(billing.invoiceCount)}
        </Link>
      ),
    },
  ]
  return rows.filter((row): row is Stat => !!row)
}

export function PlanSummary({
  billing,
  quota,
}: {
  billing: ResourceState<Billing>
  quota: ResourceState<AnalysisQuota>
}) {
  const t = useBillingContent()
  const p = usePlansContent()
  const data = billing.data
  return (
    <Panel
      action={<More to={ROUTES.billingPlans}>{p.changePlan}</More>}
      title={data ? t.planTitle(t.plans[data.plan]) : t.currentPlan}
      note={
        data &&
        [
          t.cycleNote(dayMonth(data.cycle.from), fullDate(data.cycle.to)),
          data.status === 'PAST_DUE' && t.onFree,
        ]
          .filter(Boolean)
          .join(' ')
      }
    >
      <BlockState of={[billing, quota]} />
      {data && quota.data && (
        <Stats
          className="grid-cols-2 @3xl:grid-cols-4"
          rows={figures(t, data, quota.data, p.closedToday)}
        />
      )}
    </Panel>
  )
}
