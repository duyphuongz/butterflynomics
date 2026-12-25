import { CircleMinus, CirclePlus } from 'lucide-react'
import { useMapContent } from '@/features/workspace/mapContent'
import type { MapNode } from './buildMap'

/** Chiều tác động và điểm: biểu tượng giống mục Bất lợi, Hưởng lợi của báo cáo, luôn kèm chữ. */
export function DirectionMark({ node, className = '' }: { node: MapNode; className?: string }) {
  const copy = useMapContent()
  if (!node.exposure || !node.direction) return null
  const Icon = node.direction === 'adverse' ? CircleMinus : CirclePlus
  return (
    <span className={`flex items-center gap-1 text-xs leading-[18px] text-ink-muted ${className}`}>
      <Icon aria-hidden className="size-3.5 shrink-0 text-primary dark:text-chart-3" />
      <span>{copy[node.direction]}</span>{' '}
      <span className="ml-auto font-medium text-foreground tabular-nums">
        {node.exposure.score.toFixed(2)}
      </span>
    </span>
  )
}
