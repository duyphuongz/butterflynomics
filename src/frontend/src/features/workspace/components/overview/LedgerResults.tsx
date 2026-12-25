import { ListChecks } from 'lucide-react'
import { Term } from '@/components/common/WorkspaceTerm'
import { useOverviewContent } from '@/features/workspace/content'
import { getLedgerResults } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import { AnalysisLink } from './AnalysisLink'
import { ListCard } from './OverviewCard'
import { RelativeTime } from '@/components/common/RelativeTime'

export function LedgerResults() {
  const copy = useOverviewContent()
  const ledger = useResource(() => getLedgerResults(3))
  return (
    <ListCard resource={ledger} title={copy.ledger} icon={ListChecks}>
      {(items) =>
        items.length === 0 ? (
          <p className="text-ink-muted">{copy.emptyLedger}</p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <li key={item.analysisId} className="space-y-2 py-4 first:pt-0 last:pb-0">
                <AnalysisLink id={item.analysisId} title={item.title} />
                <div className="flex flex-wrap justify-between gap-1 text-xs text-ink-muted">
                  {copy.family[item.family]}
                  <RelativeTime iso={item.scoredAt} />
                </div>
                <p className="leading-6">
                  <strong className="font-semibold tabular-nums text-(--link) dark:text-chart-3">
                    {item.directionalHits}/{item.evaluatedCount}
                  </strong>{' '}
                  {copy.companies} <Term label={copy.direction} hint={copy.directionHint} />
                </p>
                {item.window && (
                  <p className="text-xs leading-5 text-ink-muted">
                    <Term
                      label={copy.window(-item.window.from, item.window.to)}
                      hint={copy.tradingHint}
                    />
                  </p>
                )}
              </li>
            ))}
          </ul>
        )
      }
    </ListCard>
  )
}
