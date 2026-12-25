import { CircleCheck, RotateCcw } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import type { Invoice } from '@/types/billing.types'
import { useInvoicesContent } from './content'

export function InvoiceStatus({ status }: { status: Invoice['status'] }) {
  const t = useInvoicesContent()
  if (status === 'UNPAID') return <Bad>{t.statuses[status]}</Bad>
  const Icon = status === 'PAID' ? CircleCheck : RotateCcw
  return (
    <span className="inline-flex items-center gap-1 align-bottom">
      <Icon
        aria-hidden
        className={
          'size-3.5 shrink-0' + (status === 'PAID' ? ' text-primary dark:text-positive' : '')
        }
      />
      {t.statuses[status]}
    </span>
  )
}
