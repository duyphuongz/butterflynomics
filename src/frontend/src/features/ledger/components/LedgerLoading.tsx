import { Skeleton } from '@/components/ui/skeleton'
import { useLedgerContent } from '@/features/ledger/content'

/** Khung chờ trong một khối, riêng cho tổng kết và danh sách. */
export function LedgerLoading({ lines }: { lines: number }) {
  const t = useLedgerContent()
  return (
    <div aria-busy="true" className="space-y-3 p-4">
      <span role="status" className="sr-only">
        {t.loading}
      </span>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="h-5 w-full bg-foreground/10" />
      ))}
    </div>
  )
}
