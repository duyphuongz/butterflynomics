import { History } from 'lucide-react'
import { useOverviewContent } from '@/features/workspace/content'
import type { ResourceState } from '@/hooks/useResource'
import type { AnalysisSummary } from '@/types/workspace.types'
import { AnalysisStatus } from '@/components/common/AnalysisStatus'
import { AnalysisLink } from './AnalysisLink'
import { ListCard } from './OverviewCard'
import { RelativeTime } from '@/components/common/RelativeTime'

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
              <AnalysisLink id={item.id} title={item.title} className="truncate" />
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
