import {
  CalendarDays,
  CircleHelp,
  CircleMinus,
  CirclePlus,
  FileText,
  History,
  Info,
  Library,
  TriangleAlert,
  Workflow,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useSiteContent } from '@/config/siteContent'
import { useWorkspaceContent } from '@/features/workspace/content'
import type { AnalysisDetail, SourceDocument } from '@/types/analysis.types'
import { shortDate } from '@/utils/workspaceTime'
import { Paragraph, Sentence, type References } from './Claims'
import { OpenSource, Paper, Section } from './Paper'
import { ExposureGroups } from './Ranking'
import { ReportInfo } from './ReportInfo'

function Sources({ sources }: { sources: SourceDocument[] }) {
  const {
    workspace: { overview },
  } = useWorkspaceContent()
  return (
    <ul className="divide-y text-sm">
      {sources.map((source) => (
        <li
          key={source.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0"
        >
          <span>
            {[source.title, source.publisher, source.publishedAt && shortDate(source.publishedAt)]
              .filter(Boolean)
              .join(' · ')}
          </span>
          {source.url ? <OpenSource url={source.url} /> : overview.pasted}
        </li>
      ))}
    </ul>
  )
}

export function ReportPaper({
  item,
  wide,
  refs,
}: {
  item: Extract<AnalysisDetail, { status: 'COMPLETED' }>
  wide: boolean
  refs: References
}) {
  const {
    workspace: { analysis: copy, overview },
  } = useWorkspaceContent()
  const { LIMIT_STATEMENT } = useSiteContent()
  const { report } = item
  const { ranking } = report
  const { sections } = copy
  const watchlist = report.watchlist.toSorted((a, b) => Number(!a.date) - Number(!b.date))
  return (
    <Paper item={item} fill={wide}>
      <div lang={report.language}>
        {report.coverage.confidence === 'LOW' && (
          <p className="mt-6 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {copy.lowConfidence}
          </p>
        )}
        <Section id="summary" title={sections.summary} icon={FileText}>
          <Paragraph claims={report.summary} refs={refs} />
        </Section>
        {!wide && (
          <Section id="info" title={sections.info} icon={Info}>
            <ReportInfo report={report} inPaper />
          </Section>
        )}
        {ranking ? (
          <>
            <Section id="mechanisms" title={sections.mechanisms} icon={Workflow}>
              {report.mechanisms.map(({ channel, claims }) => (
                <div key={channel}>
                  <h3 className="font-semibold">{copy.channel[channel]}</h3>
                  <Paragraph claims={claims} refs={refs} />
                </div>
              ))}
            </Section>
            <Section id="adverse" title={sections.adverse} icon={CircleMinus}>
              <ExposureGroups id="adverse" rows={ranking.adverse} hint refs={refs} />
            </Section>
            <Section id="beneficial" title={sections.beneficial} icon={CirclePlus}>
              <ExposureGroups
                id="beneficial"
                rows={ranking.beneficial}
                hint={!ranking.adverse.length}
                refs={refs}
              />
            </Section>
          </>
        ) : (
          <p className="mt-8 rounded-lg border px-4 py-3 text-sm text-ink-muted">{copy.noModel}</p>
        )}
        <Section id="similar" title={sections.similar} icon={History}>
          {report.similarEvents.length === 0 && (
            <p className="text-ink-muted">{copy.similar.empty}</p>
          )}
          {report.similarEvents.map((event) => (
            <div key={event.id} className="space-y-1">
              <h3 className="font-semibold">{event.title}</h3>
              <p className="text-xs text-ink-muted tabular-nums">{shortDate(event.date)}</p>
              <p className="max-w-[72ch]">
                {copy.similar.why} <Sentence claim={event.similarity} refs={refs} />
              </p>
              <p className="max-w-[72ch]">
                {copy.similar.reaction} <Sentence claim={event.reaction} refs={refs} />
              </p>
            </div>
          ))}
        </Section>
        <Section id="caveats" title={sections.caveats} icon={CircleHelp}>
          <ul className="max-w-[72ch] list-disc space-y-1.5 pl-5 marker:text-ink-muted">
            {report.caveats.map((claim, i) => (
              <li key={i}>
                <Sentence claim={claim} refs={refs} />
              </li>
            ))}
          </ul>
        </Section>
        <Section id="watchlist" title={sections.watchlist} icon={CalendarDays}>
          {watchlist.length === 0 ? (
            <p className="text-ink-muted">{copy.watch.empty}</p>
          ) : (
            <ul className="divide-y">
              {watchlist.map(({ kind, date, description }, i) => (
                <li
                  key={i}
                  className="grid gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[7rem_1fr]"
                >
                  <span className="text-sm leading-7 font-medium tabular-nums">
                    {date ? shortDate(date) : copy.watch.noDate}
                  </span>
                  <span>
                    <Badge variant="outline" className="mr-2 align-[2px]">
                      {overview.kind[kind]}
                    </Badge>
                    <Sentence claim={description} refs={refs} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section id="sources" title={sections.sources} icon={Library}>
          <Sources sources={report.sources} />
        </Section>
      </div>
      <Separator className="mt-8 mb-4" />
      <p className="text-xs leading-relaxed text-ink-muted">{LIMIT_STATEMENT}</p>
    </Paper>
  )
}
