import { useEffect, useMemo, useRef, useState } from 'react'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import type { MapGraph } from './buildMap'
import { DirectionMark } from './DirectionMark'
import { layoutMap, SIZE } from './layoutMap'

export type Highlight = { nodes: Set<string>; edges: Set<string> }

type Props = {
  graph: MapGraph
  language: string
  /** undefined: chưa chọn gì, không làm mờ phần nào. */
  highlight?: Highlight
  selectedNode?: string
  onNode: (name: string, from: HTMLButtonElement) => void
  onEdge: (key: string) => void
}

function useFrameWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

export function MapDiagram({ graph, language, highlight, selectedNode, onNode, onEdge }: Props) {
  const copy = useMapContent()
  const { relation } = useAnalysisContent()
  const { ref, width } = useFrameWidth()
  const layout = useMemo(() => (width ? layoutMap(graph, width) : undefined), [graph, width])
  // Đường đang chọn vẽ sau cùng để nằm trên các đường khác.
  const edges = layout?.edges.toSorted(
    (a, b) => Number(highlight?.edges.has(a.key)) - Number(highlight?.edges.has(b.key)),
  )
  return (
    <>
      {layout && layout.width > width && (
        <p className="pb-2 text-xs text-ink-muted">{copy.scrollHint}</p>
      )}
      <div
        ref={ref}
        role="group"
        aria-label={copy.diagramLabel}
        className="overflow-x-auto overflow-y-hidden"
      >
        {layout && (
          <div className="relative" style={{ width: layout.width, height: layout.height }}>
            <svg
              aria-hidden="true"
              width={layout.width}
              height={layout.height}
              className="absolute inset-0"
              fill="none"
            >
              {edges!.map((edge) => {
                const on = highlight?.edges.has(edge.key)
                return (
                  <g key={edge.key} className="group/edge">
                    <path
                      d={edge.d}
                      strokeWidth={on ? 2.5 : 1.25}
                      className={`group-hover/edge:stroke-primary group-hover/edge:stroke-[2.5px] group-hover/edge:opacity-100 dark:group-hover/edge:stroke-chart-3 ${
                        on
                          ? 'stroke-primary dark:stroke-chart-3'
                          : `stroke-foreground/35 ${highlight ? 'opacity-30' : ''}`
                      }`}
                    />
                    <path
                      data-edge={edge.key}
                      d={edge.d}
                      stroke="transparent"
                      strokeWidth={14}
                      pointerEvents="stroke"
                      className="cursor-pointer"
                      onClick={() => onEdge(edge.key)}
                    >
                      <title>{`${edge.from} → ${edge.to} · ${relation[edge.relation]}`}</title>
                    </path>
                  </g>
                )
              })}
            </svg>
            {layout.columns.map(({ depth, x, w }) => (
              <p
                key={depth}
                className="absolute flex items-end text-xs leading-4 font-medium text-ink-muted"
                style={{ left: x, top: SIZE.pad, width: w, height: SIZE.header - 8 }}
              >
                {copy.columns[Math.min(depth, copy.columns.length - 1)]}
              </p>
            ))}
            {layout.nodes.map((node) => {
              const dim = highlight && !highlight.nodes.has(node.name)
              return (
                <button
                  key={node.name}
                  type="button"
                  data-node={node.name}
                  data-dim={dim || undefined}
                  aria-pressed={selectedNode === node.name}
                  onClick={(event) => onNode(node.name, event.currentTarget)}
                  className="absolute flex cursor-pointer flex-col justify-center rounded-lg border border-foreground/20 bg-background px-2 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary data-dim:border-foreground/10 data-dim:*:opacity-45"
                  style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
                >
                  <span lang={language} className="text-[13px] leading-[17px] font-semibold">
                    {node.name}
                  </span>
                  {node.exposure ? (
                    <DirectionMark node={node} />
                  ) : (
                    <span className="sr-only">{node.depth ? copy.target : copy.policy}</span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
