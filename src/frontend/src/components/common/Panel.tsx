import type { ReactNode } from 'react'
import { Card, CardHeader } from '@/components/ui/card'

export function Panel({
  title,
  note,
  action,
  className = '',
  id,
  children,
}: {
  title: ReactNode
  note?: ReactNode
  action?: ReactNode
  className?: string
  id?: string
  children: ReactNode
}) {
  return (
    <Card
      id={id}
      className={`@container min-w-0 shrink-0 gap-0 pb-0 [overflow-wrap:anywhere] ${className}`}
    >
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b">
        <div className="min-w-0">
          <h2 className="font-heading text-base leading-snug font-medium">{title}</h2>
          {note && <p className="text-sm text-pretty text-ink-muted">{note}</p>}
        </div>
        {action}
      </CardHeader>
      {children}
    </Card>
  )
}
