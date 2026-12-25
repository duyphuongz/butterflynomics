import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { useSiteContent } from '@/config/siteContent'
import type { AnalysisSummary } from '@/types/workspace.types'

export function AnalysisStatus({
  item,
}: {
  item: Pick<AnalysisSummary, 'status' | 'scoring'> & { failure?: AnalysisSummary['failure'] }
}) {
  const { analysisStatus: copy } = useSiteContent()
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
          : score.state === 'NOT_SCORED'
            ? copy.notScored
            : copy.scored(score.directionalHits, score.evaluatedCount)}
    </span>
  )
}
