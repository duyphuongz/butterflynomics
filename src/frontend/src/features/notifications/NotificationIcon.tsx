import {
  CalendarX2,
  CircleAlert,
  CircleCheck,
  CircleDollarSign,
  CreditCard,
  Plug,
} from 'lucide-react'
import type { NotificationKind } from '@/types/notification.types'

const icons = {
  REPORT_DONE: CircleCheck,
  ANALYSIS_FAILED: CircleAlert,
  JOB: CalendarX2,
  PROVIDER: Plug,
  COST: CircleDollarSign,
  BILLING: CreditCard,
}

export function NotificationIcon({ kind, bad }: { kind: NotificationKind; bad: boolean }) {
  const Icon = icons[kind]
  const color = bad ? 'dark:text-destructive' : 'text-primary dark:text-positive'
  return <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${color}`} />
}
