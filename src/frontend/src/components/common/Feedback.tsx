import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { useSiteContent } from '@/config/siteContent'

export function None({ children }: { children?: ReactNode }) {
  const { ui } = useSiteContent()
  return (
    <p className="grid min-h-24 flex-1 place-items-center p-4 text-center text-ink-muted">
      {children ?? ui.empty}
    </p>
  )
}
export const Chip = ({ children }: { children: ReactNode }) => (
  <span className="w-fit [overflow-wrap:anywhere] rounded border bg-foreground/5 px-1 py-px font-mono text-xs">
    {children}
  </span>
)
export const Bad = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1 align-bottom font-medium dark:text-destructive">
    <CircleAlert aria-hidden className="size-3.5 shrink-0" />
    {children}
  </span>
)
