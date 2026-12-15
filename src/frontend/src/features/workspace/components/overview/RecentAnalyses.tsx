import { CircleAlert, CircleCheck, History, LoaderCircle } from 'lucide-react'
import { useOverviewContent } from '@/features/workspace/content'
import type { ResourceState } from '@/hooks/useResource'
import type { AnalysisSummary } from '@/types/workspace.types'
import { ListCard } from './OverviewCard'
import { RelativeTime } from './RelativeTime'

function AnalysisStatus({ item }: { item: AnalysisSummary }) {
  const copy = useOverviewContent()
  if (item.status === 'PROCESSING')
    return (
      <span className="flex items-center gap-1.5 font-medium text-(--link) dark:text-chart-3">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
        {copy.processing}
      </span>
    )
  if (item.status === 'FAILED')
    return (
      <span className="workspace-status flex items-center gap-1.5 text-destructive">
        <CircleAlert className="size-3.5 shrink-0" aria-hidden />
        {copy.failed} · {copy.failure[item.failure ?? 'INTERNAL']}
      </span>
    )
  const score = item.scoring
  return (
    <span className="workspace-status flex items-center gap-1.5 font-medium dark:text-positive">
      <CircleCheck className="size-3.5 shrink-0 text-primary dark:text-current" aria-hidden />
      {!score
        ? copy.unscored
        : score.state === 'PENDING'
          ? copy.pending
          : copy.scored(score.directionalHits, score.evaluatedCount)}
    </span>
  )
}

export function RecentAnalyses({ resource }: { resource: ResourceState<AnalysisSummary[]> }) {
  const copy = useOverviewContent()
  return (
    <ListCard title={copy.recent} icon={History} resource={resource}>
      {(items) => (
        <ul aria-live="polite" className="divide-y">
          {items.map((item) => (
            <li
              key={item.id}
              className="space-y-1.5 py-3.5 first:pt-0 last:pb-0 lg:space-y-1 lg:py-2.5"
            >
              <p className="truncate font-medium" title={item.title}>
                {item.title}
              </p>
              <p className="text-xs leading-4 text-ink-muted">
                {item.source.type === 'TEXT'
                  ? copy.pasted
                  : item.source.publisher || new URL(item.source.url).hostname}
                {item.family && <> · {copy.family[item.family]}</>}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                <AnalysisStatus item={item} />
                <span className="text-ink-muted">
                  <RelativeTime iso={item.createdAt} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </ListCard>
  )
}
