import { Separator } from '@/components/ui/separator'
import { Term } from '@/components/common/WorkspaceTerm'
import { useAnalysisContent } from '@/features/workspace/content'
import type { AnalysisReport } from '@/types/analysis.types'
import { shortDate } from '@/utils/workspaceTime'

export function ReportInfo({
  report,
  inPaper = false,
}: {
  report: AnalysisReport
  inPaper?: boolean
}) {
  const { info } = useAnalysisContent()
  const { event, coverage } = report
  const Heading = inPaper ? 'h3' : 'h2'
  function field(label: string, values: string[], hint?: string) {
    return (
      <div>
        <dt className="text-xs text-ink-muted">{label}</dt>
        {values.length ? (
          values.map((value, i) => (
            <dd key={i}>{hint ? <Term hint={hint} label={value} /> : value}</dd>
          ))
        ) : (
          <dd>{info.notStated}</dd>
        )}
      </div>
    )
  }
  return (
    <div className={inPaper ? 'grid gap-6 sm:grid-cols-2' : 'space-y-4'}>
      <div>
        <Heading className="text-sm font-semibold">{info.event}</Heading>
        <dl className="mt-2 space-y-2.5 text-sm leading-normal">
          {field(info.type, [event.eventType])}
          {field(info.actor, [event.actor ?? info.notStated])}
          {field(info.targets, event.targets)}
          {field(info.magnitude, [event.magnitude ?? info.notStated])}
          {field(info.announced, event.announcedAt ? [shortDate(event.announcedAt)] : [])}
          {field(info.effective, event.effectiveAt ? [shortDate(event.effectiveAt)] : [])}
        </dl>
      </div>
      {!inPaper && <Separator />}
      <div>
        <Heading className="text-sm font-semibold">{info.coverage}</Heading>
        <dl className="mt-2 space-y-2.5 text-sm leading-normal">
          {field(info.matchedLabel, [info.matched(coverage.matched, coverage.total)])}
          {coverage.missing.length > 0 && field(info.missing, coverage.missing)}
          {field(info.confidence, [info.level[coverage.confidence]], info.confidenceHint)}
          {field(info.asOf, [shortDate(coverage.graphAsOf)])}
        </dl>
      </div>
    </div>
  )
}
