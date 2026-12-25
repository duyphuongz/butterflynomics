import { Stats } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { useBillingContent } from '@/features/billing/content'
import { useLanguage } from '@/hooks/useLanguage'
import type { Usage } from '@/types/billing.types'
import { useUsageContent } from './content'

export function UsageStats({ data, current }: { data: Usage; current: boolean }) {
  const t = useUsageContent()
  const { money } = useBillingContent()
  const locale = useLanguage() === 'vi' ? 'vi-VN' : 'en-US'
  const { cycle, charged, sent, refunded, paidVnd, days } = data
  const reports = data.splits.OUTCOME.find((item) => item.key === 'COMPLETED')?.count ?? 0
  const average = (charged / Math.max(1, days.length)).toLocaleString(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const left = Math.max(0, cycle.limit - charged)
  return (
    <Panel title={current ? t.thisCycle : t.pastCycle}>
      <Stats
        className="grid-cols-2 @3xl:grid-cols-4"
        rows={[
          {
            label: t.charged,
            note: t.ofLimit(cycle.limit),
            value: charged,
            foot: current ? t.left(left) : t.unused(left),
          },
          { label: t.sent, note: t.sentNote, value: sent, foot: t.reports(reports) },
          { label: t.refunded, note: t.refundedNote, value: refunded, foot: t.refundedFoot },
          paidVnd
            ? {
                label: t.cost,
                note: charged ? t.costNote(money(paidVnd), charged) : t.costNone,
                value: charged ? money(Math.round(paidVnd / charged)) : '—',
                foot: current ? t.costNow : t.costPast,
              }
            : { label: t.average, note: t.averageNote, value: average, foot: t.free },
        ]}
      />
    </Panel>
  )
}
