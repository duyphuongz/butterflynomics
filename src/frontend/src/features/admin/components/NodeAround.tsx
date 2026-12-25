import { Link, useLocation } from 'react-router-dom'
import { Panel } from '@/components/common/Panel'
import { useAdminContent } from '@/features/admin/content'
import { nodePath, nodeState } from '@/features/admin/navigation'
import type { AdminNode } from '@/types/admin.types'

const limit = 12

export function NodeAround({ node, sorted }: { node: AdminNode; sorted: AdminNode['edges'] }) {
  const t = useAdminContent()
  const state = nodeState(useLocation())
  const sides = (['IN', 'OUT'] as const).map((direction, i) => {
    const all = node.edges.filter((edge) => edge.direction === direction)
    const truncated = all.length > limit
    return {
      edges: truncated
        ? sorted.filter((edge) => edge.direction === direction).slice(0, limit)
        : all,
      note: truncated ? t.drawn(i ? t.right : t.left, limit, all.length) : '',
    }
  })
  if (!node.edges.length) return null
  const height = Math.max(...sides.map(({ edges }) => edges.length)) * 60
  const y = (index: number, count: number) => ((index + 0.5) * height) / count
  const note = [
    t.edgeTotal(node.edges.length) + '.',
    ...sides.map((side) => side.note),
    t.aroundHint,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <Panel title={t.around} note={note} className="@max-[512px]:hidden">
      <div className="p-4">
        <div className="relative" style={{ height }}>
          <svg
            aria-hidden
            className="absolute inset-0 size-full"
            viewBox={'0 0 100 ' + height}
            preserveAspectRatio="none"
          >
            {sides.map(({ edges }, side) =>
              edges.map((edge, index) => (
                <line
                  key={edge.id}
                  x1={side ? 58 : 42}
                  x2={side ? 72 : 28}
                  y1={height / 2}
                  y2={y(index, edges.length)}
                  stroke="var(--chart-2)"
                  strokeOpacity={0.6}
                  strokeWidth={1 + (edge.weight ?? 0) * 5}
                  vectorEffect="non-scaling-stroke"
                />
              )),
            )}
          </svg>
          <div
            title={node.name}
            className="absolute top-1/2 left-[42%] w-[16%] -translate-y-1/2 rounded-lg bg-primary px-2 py-1.5 text-center text-sm font-medium text-primary-foreground"
          >
            <span className="line-clamp-2">{node.name}</span>
          </div>
          {sides.map(({ edges }, side) =>
            edges.map(({ id, other, type, weight }, index) => {
              const detail = t.edgeTypes[type] + (weight === null ? '' : ' · ' + weight.toFixed(2))
              return (
                <Link
                  key={id}
                  to={nodePath(other.id)}
                  state={state}
                  title={other.name + ' · ' + detail}
                  style={{ top: y(index, edges.length) }}
                  className={
                    'absolute w-[28%] -translate-y-1/2 rounded-lg bg-card px-3 py-1.5 text-sm ring-1 ring-foreground/20 hover:ring-primary focus-visible:outline-2 focus-visible:outline-ring ' +
                    (side ? 'right-0' : 'left-0')
                  }
                >
                  <span className="sr-only">{side ? t.outgoing : t.incoming} </span>
                  <span className="block truncate font-medium">{other.name}</span>
                  <span className="block truncate text-xs text-ink-muted">{detail}</span>
                </Link>
              )
            }),
          )}
        </div>
      </div>
    </Panel>
  )
}
