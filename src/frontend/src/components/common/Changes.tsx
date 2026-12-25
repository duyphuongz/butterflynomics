import type { ReactNode } from 'react'
import { useSiteContent } from '@/config/siteContent'

export type Change = { label: string; from: ReactNode; to: ReactNode }

export function Changes({ list }: { list: Change[] }) {
  const { edit } = useSiteContent()
  return (
    <ul className="space-y-1">
      {list.map((change) => (
        <li key={change.label}>
          <span className="font-medium">{change.label}:</span>{' '}
          <span className="text-ink-muted line-through">{change.from}</span>{' '}
          <span aria-hidden>→</span>
          <span className="sr-only">{edit.to}</span> {change.to}
        </li>
      ))}
    </ul>
  )
}
