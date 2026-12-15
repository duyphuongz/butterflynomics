import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { useOverviewContent } from '@/features/workspace/content'
import { getLedgerResults } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import { ListCard } from './OverviewCard'
import { RelativeTime } from './RelativeTime'

function Term({ label, hint }: { label: string; hint: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        onClick={(event) => {
          event.preventDefault()
          setOpen(true)
        }}
        className="cursor-help underline decoration-dotted underline-offset-4 focus-visible:outline-2"
      >
        {label}
      </TooltipTrigger>
      <TooltipContent
        sideOffset={5}
        collisionPadding={12}
        className="max-w-[min(20rem,85vw)] leading-5"
      >
        {hint}
      </TooltipContent>
    </Tooltip>
  )
}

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
                <p className="font-medium">{item.title}</p>
                <div className="flex flex-wrap justify-between gap-1 text-xs text-ink-muted">
                  {copy.family[item.family]}
                  <RelativeTime iso={item.scoredAt} />
                </div>
                <p className="leading-6">
                  <strong className="font-semibold tabular-nums text-(--link) dark:text-chart-3">
                    {item.directionalHits}/{item.evaluatedCount}
                  </strong>{' '}
                  {copy.companies} <Term label={copy.direction} hint={copy.directionHint} />{' '}
                  {copy.after} {item.windowTradingDays}{' '}
                  <Term
                    label={item.windowTradingDays === 1 ? copy.tradingDay : copy.tradingDays}
                    hint={copy.tradingHint}
                  />
                </p>
              </li>
            ))}
          </ul>
        )
      }
    </ListCard>
  )
}
