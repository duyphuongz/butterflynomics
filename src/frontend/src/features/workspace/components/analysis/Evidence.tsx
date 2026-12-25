import { useEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { useAnalysisContent } from '@/features/workspace/content'
import type { AnalysisReport } from '@/types/analysis.types'
import { shortDate } from '@/utils/workspaceTime'
import { OpenSource } from './Paper'

export type Selection = { n: number; origin?: HTMLButtonElement }

export function Evidence({
  report,
  selection,
  onPick,
  onReturn,
  inSheet,
}: {
  report: AnalysisReport
  selection?: Selection
  onPick: (choice?: Selection) => void
  onReturn: () => void
  inSheet: boolean
}) {
  const { evidence } = useAnalysisContent()
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const previous = useRef<number>(0)
  useEffect(() => {
    if (selection) {
      previous.current = selection.origin ? 0 : selection.n
      const box = heading.current?.closest('.workspace-scroll')
      if (box) box.scrollTop = 0
      heading.current?.focus({ preventScroll: true })
    } else if (previous.current) {
      list.current?.querySelectorAll('button')[previous.current - 1]?.focus()
    }
  }, [selection])
  const sources = new Map(report.sources.map((source) => [source.id, source]))
  if (!selection)
    return (
      <ol ref={list} className="divide-y">
        {report.citations.map((entry, i) => (
          <li key={entry.id} className="py-1 first:pt-0 last:pb-0">
            <Button
              variant="ghost"
              onClick={() => onPick({ n: i + 1 })}
              className="grid h-auto w-full grid-cols-[2.25rem_1fr] items-start justify-start gap-0 px-1.5 py-2 text-left leading-snug font-normal whitespace-normal"
            >
              <span className="font-semibold text-(--link) tabular-nums dark:text-chart-3">
                [{i + 1}]
              </span>
              <span>
                <span className="font-medium">{sources.get(entry.sourceId)?.title}</span>
                <span
                  lang={entry.language}
                  className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-muted"
                >
                  {entry.excerpt}
                </span>
              </span>
            </Button>
          </li>
        ))}
      </ol>
    )
  const Heading = inSheet ? 'h3' : 'h2'
  return (
    <div className="space-y-4 text-sm leading-normal">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2"
        onClick={() => {
          previous.current = selection.n
          onPick()
        }}
      >
        <ArrowLeft aria-hidden />
        {evidence.all}
      </Button>
      <Heading
        ref={heading}
        tabIndex={-1}
        className="text-base font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
      >
        {evidence.title(selection.n)}
      </Heading>
      <EvidenceQuote report={report} n={selection.n} />
      {selection.origin && (
        <Button variant="outline" onClick={onReturn}>
          {evidence.return}
        </Button>
      )}
    </div>
  )
}

/** Một đoạn bằng chứng: đoạn trích gốc, tài liệu, vị trí và link. */
export function EvidenceQuote({ report, n }: { report: AnalysisReport; n: number }) {
  const { evidence } = useAnalysisContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const entry = report.citations[n - 1]
  const source = report.sources.find((item) => item.id === entry.sourceId)
  const meta = [
    source?.publisher,
    source?.publishedAt && shortDate(source.publishedAt),
    entry.location,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <blockquote
        lang={entry.language}
        className="border-l-2 border-primary pl-3.5 text-base leading-relaxed"
      >
        {entry.excerpt}
      </blockquote>
      <div>
        <p className="font-medium">{source?.title}</p>
        {meta && <p className="text-xs text-ink-muted">{meta}</p>}
      </div>
      <p>{source?.url ? <OpenSource url={source.url} /> : evidence.noLink}</p>
      {__MOCK_API__ && <p className="text-xs text-ink-muted">{SAMPLE_LABEL}</p>}
    </>
  )
}
