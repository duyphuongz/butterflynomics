import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import type { AnalysisReport } from '@/types/analysis.types'
import { buildMap, filterMap, mapRows, pathKeys, type MapFilter, type MapGraph } from './buildMap'
import { buildTree } from './buildTree'
import { MapDetails, useSelectionTitle } from './MapDetails'
import { MapDiagram, type Highlight } from './MapDiagram'
import { MapList } from './MapList'
import { useMedia } from './useMedia'

type Selected = { node: string } | { edge: string }

function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([key, text]) => (
        <Button
          key={key}
          size="sm"
          variant={value === key ? 'default' : 'outline'}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {text}
        </Button>
      ))}
    </div>
  )
}

/** Phần được tô đậm: đường tới nút đang chọn, hoặc đường nối đang chọn với hai đầu. */
function selectionParts(graph: MapGraph, keys: string[], selected?: Selected) {
  if (!selected) return { hops: [], highlight: undefined }
  const byKey = new Map(graph.edges.map((edge) => [edge.key, edge]))
  if ('edge' in selected) {
    const edge = byKey.get(selected.edge)!
    const highlight: Highlight = {
      nodes: new Set([edge.from, edge.to]),
      edges: new Set([edge.key]),
    }
    return { edge, hops: [], highlight }
  }
  const node = graph.nodes.find((item) => item.name === selected.node)!
  // Chính sách là gốc của mọi đường đi: hiện các chặng đi ra, không làm mờ gì.
  if (node.depth === 0)
    return {
      node,
      hops: graph.edges.filter((edge) => edge.from === node.name),
      highlight: undefined,
    }
  const hops = keys.map((key) => byKey.get(key)!)
  const highlight: Highlight = {
    nodes: new Set([node.name, ...hops.flatMap((hop) => [hop.from, hop.to])]),
    edges: new Set(keys),
  }
  return { node, hops, highlight }
}

export function MapView({ report }: { report: AnalysisReport }) {
  const copy = useMapContent()
  const { exposure } = useAnalysisContent()
  const title = useSelectionTitle()
  const wide = useMedia('(min-width: 1280px)')
  const roomy = useMedia('(min-width: 768px)')
  const full = useMemo(() => buildMap(report), [report])
  const [filter, setFilter] = useState<MapFilter>('all')
  const [view, setView] = useState<'diagram' | 'list'>('diagram')
  const [selected, setSelected] = useState<Selected>()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)

  const rows = useMemo(() => mapRows(report, filter), [report, filter])
  const graph = useMemo(() => filterMap(full, rows), [full, rows])
  const tree = useMemo(() => buildTree(rows, full.nodes), [rows, full])
  const { node, edge, hops, highlight } = selectionParts(
    graph,
    selected && 'node' in selected ? pathKeys(rows, selected.node) : [],
    selected,
  )
  const diagram = roomy && view === 'diagram'

  function pick(next: Selected) {
    setSelected(next)
    setOpen(!wide)
  }
  function pickNode(name: string, from: HTMLButtonElement) {
    opener.current = from
    pick({ node: name })
  }
  function pickEdge(key: string) {
    // Đường nối không nhận focus: Esc trả focus về nút ở đầu đến.
    opener.current = null
    pick({ edge: key })
  }
  function clear() {
    setSelected(undefined)
    setOpen(false)
  }
  function giveBack() {
    const name = node?.name ?? edge?.to
    const target = opener.current?.isConnected
      ? opener.current
      : [...(root.current?.querySelectorAll<HTMLElement>('[data-node]') ?? [])].find(
          (item) => item.dataset.node === name,
        )
    target?.focus()
    clear()
  }
  function changeFilter(next: MapFilter) {
    setFilter(next)
    if (!selected) return
    const shown = filterMap(full, mapRows(report, next))
    const kept =
      'node' in selected
        ? shown.nodes.some((item) => item.name === selected.node)
        : shown.edges.some((item) => item.key === selected.edge)
    if (!kept) clear()
  }

  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    giveBack()
  })
  const listening = wide && !!selected
  useEffect(() => {
    if (!listening) return
    const onKey = (event: KeyboardEvent) => escape(event)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [listening])

  const details = (node || edge) && (
    <MapDetails
      key={JSON.stringify(selected)}
      report={report}
      node={node}
      edge={edge}
      hops={hops}
    />
  )
  return (
    <div ref={root} className="mx-auto flex w-full max-w-[90rem] shrink-0 flex-col gap-3">
      <div className="flex flex-wrap justify-between gap-2">
        <Choices
          label={copy.filterLabel}
          value={filter}
          onChange={changeFilter}
          options={[
            ['all', copy.all],
            ['adverse', copy.adverse],
            ['beneficial', copy.beneficial],
          ]}
        />
        {roomy && (
          <Choices
            label={copy.viewLabel}
            value={view}
            onChange={setView}
            options={[
              ['diagram', copy.diagram],
              ['list', copy.list],
            ]}
          />
        )}
      </div>
      <div
        className={`grid min-w-0 items-start gap-4 ${wide ? 'grid-cols-[minmax(0,1fr)_320px]' : 'grid-cols-1'}`}
      >
        <Card className="min-w-0 gap-0 p-3">
          {!graph.nodes.length ? (
            <p className="text-ink-muted">{exposure.empty}</p>
          ) : diagram ? (
            <MapDiagram
              graph={graph}
              language={report.language}
              highlight={highlight}
              selectedNode={node?.name}
              onNode={pickNode}
              onEdge={pickEdge}
            />
          ) : (
            <MapList
              tree={tree}
              language={report.language}
              highlight={highlight}
              selectedNode={node?.name}
              onNode={pickNode}
            />
          )}
        </Card>
        {wide && (
          <aside aria-label={copy.details} className="sticky top-0 min-w-0">
            <Card className="workspace-scroll max-h-[calc(100svh-6.5rem)] gap-4 overflow-y-auto p-4">
              {details ? (
                <>
                  <h2 className="text-base font-semibold tracking-tight [overflow-wrap:anywhere]">
                    {title(node, edge)}
                  </h2>
                  {details}
                </>
              ) : (
                <div className="space-y-2 text-ink-muted">
                  <p>{copy.hint}</p>
                  {diagram && <p>{copy.lineHint}</p>}
                </div>
              )}
            </Card>
          </aside>
        )}
      </div>
      {!wide && (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            className="max-h-[70svh] gap-0 rounded-t-xl [overflow-wrap:anywhere]"
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              giveBack()
            }}
          >
            <SheetHeader className="shrink-0 border-b py-3 pr-12">
              <SheetTitle>{title(node, edge)}</SheetTitle>
            </SheetHeader>
            <div className="workspace-scroll overflow-y-auto p-4">{details}</div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
