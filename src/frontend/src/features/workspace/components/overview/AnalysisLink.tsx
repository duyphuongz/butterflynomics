import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'
import { analysisPath } from '@/config/appConfig'

type Props = {
  id: string
  title: string
  className?: string
  children?: ReactNode
}

export function AnalysisLink({ id, title, className, children }: Props) {
  return (
    <Link
      to={analysisPath(id)}
      title={title}
      className={cn(
        'block rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      {children ?? title}
    </Link>
  )
}
