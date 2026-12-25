import { Stats } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { useLedgerContent } from '@/features/ledger/content'
import { fraction, percent } from '@/features/ledger/format'
import { getLedgerSummary } from '@/features/ledger/services/ledgerApi'
import { useResource } from '@/hooks/useResource'
import type { HitCount, LedgerSummary } from '@/types/ledger.types'
import { shortDate } from '@/utils/workspaceTime'
import { LedgerLoading } from './LedgerLoading'
import { LedgerTrend } from './LedgerTrend'

/** Từ số sự kiện so được này mới hiện phần trăm và biểu đồ. */
export const MIN_COMPARABLE = 10

function Totals({ summary }: { summary: LedgerSummary }) {
  const t = useLedgerContent()
  const { comparison, scoredEvents } = summary
  const enough = !!comparison && comparison.events >= MIN_COMPARABLE
  // Phân số đi trước phần trăm.
  const value = (count: HitCount) =>
    enough ? `${fraction(count)} · ${percent(count)}%` : fraction(count)
  const words = (text: string) => <span className="text-base">{text}</span>

  return (
    <div className="grid @2xl:grid-cols-3">
      {/* Hai con số và các câu giải thích chúng nằm trong cùng một cụm. */}
      <div className="min-w-0 @2xl:col-span-2">
        <Stats
          className="grid-cols-1 pb-3 @md:grid-cols-2"
          rows={[
            {
              label: t.system,
              value: scoredEvents
                ? value(comparison?.system ?? summary.system)
                : words(t.noResults),
              foot: scoredEvents
                ? t.companiesAcross(comparison?.events ?? scoredEvents)
                : undefined,
            },
            {
              label: t.baseline,
              value: comparison ? value(comparison.baseline) : words(t.noComparison),
              foot: comparison
                ? `${t.companiesSame(comparison.events)}. ${t.baselineHelp}`
                : t.baselineHelp,
            },
          ]}
        />
        <div className="space-y-1 px-4 pb-4 text-sm text-ink-muted">
          {comparison && <p>{t.compared(comparison.events, scoredEvents)}</p>}
          {comparison && !enough && <p className="text-foreground">{t.few(comparison.events)}</p>}
          {!scoredEvents && summary.nextScoringAt && (
            <p className="text-foreground">
              {t.next}: {shortDate(summary.nextScoringAt)}
            </p>
          )}
          <p>{t.random}</p>
        </div>
      </div>
      <Stats
        className="content-start grid-cols-1 border-t @2xl:border-t-0 @2xl:border-l"
        rows={[
          {
            label: t.events,
            value: scoredEvents,
            foot: t.eventCounts(summary.pendingEvents, summary.notScoredEvents),
          },
        ]}
      />
    </div>
  )
}

export function LedgerSummaryPanel() {
  const t = useLedgerContent()
  const { data, status, error, reload } = useResource(getLedgerSummary)
  return (
    <>
      <Panel title={t.summaryTitle} note={t.window}>
        {data ? (
          <Totals summary={data} />
        ) : status === 'error' ? (
          <div className="p-4">
            <ReadError error={error} reload={reload} />
          </div>
        ) : (
          <LedgerLoading lines={3} />
        )}
      </Panel>
      {data?.comparison && data.comparison.events >= MIN_COMPARABLE && (
        <LedgerTrend timeline={data.timeline} />
      )}
    </>
  )
}
