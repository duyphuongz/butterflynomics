import { CircleCheck } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useBillingContent } from '../content'

/** Báo "không trừ lượt" khi vừa mở lại một báo cáo cũ. */
export function ReusedNotice() {
  const t = useBillingContent()
  const state = useLocation().state as { reused?: boolean } | null
  if (!state?.reused) return null
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/20"
    >
      <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
      {t.reused}
    </p>
  )
}
