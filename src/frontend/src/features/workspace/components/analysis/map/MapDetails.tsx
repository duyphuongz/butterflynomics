import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import type { AnalysisReport } from '@/types/analysis.types'
import { Cites, Sentence, type References } from '../Claims'
import { EvidenceQuote } from '../Evidence'
import type { MapEdge, MapNode } from './buildMap'
import { DirectionMark } from './DirectionMark'

type Props = {
  report: AnalysisReport
  node?: MapNode
  edge?: MapEdge
  /** Các chặng của nút đang chọn, theo thứ tự đi từ chính sách. */
  hops: MapEdge[]
}

/** Tên của thứ đang chọn, dùng làm tiêu đề bảng và Sheet. */
export function useSelectionTitle() {
  const { relation } = useAnalysisContent()
  return (node?: MapNode, edge?: MapEdge) =>
    node ? node.name : edge ? `${edge.from} → ${edge.to} · ${relation[edge.relation]}` : ''
}

export function MapDetails({ report, node, edge, hops }: Props) {
  const copy = useMapContent()
  const { relation, evidence } = useAnalysisContent()
  const [cited, setCited] = useState<number>()
  const origin = useRef<HTMLButtonElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const numbers = new Map(report.citations.map((entry, i) => [entry.id, i + 1]))
  const refs: References = {
    numbers,
    selected: cited,
    open: (n, from) => {
      origin.current = from
      setCited(n)
    },
  }
  useEffect(() => {
    if (cited) heading.current?.focus()
    else {
      origin.current?.focus()
      origin.current = null
    }
  }, [cited])
  const exposure = node?.exposure
  return (
    <div className="space-y-4 text-sm leading-normal [overflow-wrap:anywhere]">
      {/* Giữ trong DOM khi xem bằng chứng, để quay lại đúng số vừa bấm. */}
      <div hidden={!!cited} className="space-y-4">
        {node && (
          <>
            {exposure ? (
              <>
                <div className="flex items-center gap-3">
                  <DirectionMark node={node} className="w-32 text-sm" />
                  {exposure.ticker && (
                    <span className="text-xs text-ink-muted">{exposure.ticker}</span>
                  )}
                </div>
                <p lang={report.language}>
                  <Sentence claim={exposure.explanation} refs={refs} />
                </p>
              </>
            ) : (
              <p className="text-ink-muted">{node.depth ? copy.target : copy.policy}</p>
            )}
          </>
        )}
        {edge &&
          edge.citationIds.map((id) => {
            const n = numbers.get(id)
            return (
              n && (
                <section key={id} className="space-y-3 border-t pt-3 first:border-t-0 first:pt-0">
                  <h3 className="font-semibold">{evidence.title(n)}</h3>
                  <EvidenceQuote report={report} n={n} />
                </section>
              )
            )
          })}
        {node && hops.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <h3 className="font-semibold">{copy.path}</h3>
            <ol className="space-y-3">
              {hops.map((hop) => (
                <li key={hop.key}>
                  <p lang={report.language} className="font-medium">
                    {hop.from} → {hop.to}
                  </p>
                  <p className="text-ink-muted">
                    {relation[hop.relation]} <Cites ids={hop.citationIds} refs={refs} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      {cited && (
        <div className="space-y-4">
          <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setCited(undefined)}>
            <ArrowLeft aria-hidden />
            {copy.backToPath}
          </Button>
          <h3
            ref={heading}
            tabIndex={-1}
            className="text-base font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
          >
            {evidence.title(cited)}
          </h3>
          <EvidenceQuote report={report} n={cited} />
        </div>
      )}
    </div>
  )
}
