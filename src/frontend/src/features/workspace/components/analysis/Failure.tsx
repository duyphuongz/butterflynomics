import { Link, useNavigate } from 'react-router-dom'
import { CircleAlert, Gauge, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { analysisPath, ROUTES } from '@/config/appConfig'
import { quotaState } from '@/features/billing/quota'
import { useSubmitAnalysis } from '@/features/workspace/components/overview/useSubmitAnalysis'
import { useWorkspaceContent } from '@/features/workspace/content'
import { getQuota } from '@/features/workspace/services/overviewApi'
import { useResource, type ResourceState } from '@/hooks/useResource'
import type { AnalysisDetail } from '@/types/analysis.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { localTime, shortDate } from '@/utils/workspaceTime'

function RetryActions({
  paste,
  url,
  quota,
}: {
  paste: boolean
  url: string
  quota: ResourceState<AnalysisQuota>
}) {
  const {
    workspace: {
      analysis: { failure },
      overview,
    },
  } = useWorkspaceContent()
  const navigate = useNavigate()
  const state = quota.data && quotaState(quota.data)
  const { submit, disabled, sending, message } = useSubmitAnalysis({
    quota,
    onSubmitted: (item, reused) =>
      navigate(analysisPath(item.id), { state: reused ? { reused } : null }),
  })
  function line({ left, dayLimit, reason, availableAt }: NonNullable<typeof state>) {
    if (reason === 'CYCLE') return overview.exhaustedCycle(shortDate(availableAt.slice(0, 10)))
    if (reason === 'SELF') return overview.exhaustedSelf(localTime(availableAt))
    if (reason === 'DAY') return overview.exhausted(localTime(availableAt))
    return overview.quota(left, dayLimit)
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={disabled}
          aria-busy={sending}
          onClick={() => void submit({ type: 'URL', url })}
        >
          <RotateCw aria-hidden />
          {failure.retryLink}
        </Button>
        {paste && (
          <Button variant="outline" asChild>
            <Link to={ROUTES.workspace}>{failure.pasteText}</Link>
          </Button>
        )}
        {state && (
          <span
            className={`workspace-status flex items-center gap-1.5 px-1 text-xs font-medium tabular-nums ${state.left === 0 ? 'dark:text-negative' : 'dark:text-positive'}`}
          >
            <Gauge className="size-4 shrink-0" aria-hidden />
            {line(state)}
          </span>
        )}
      </div>
      <p className="text-xs leading-relaxed text-ink-muted">{failure.retryNote}</p>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </>
  )
}

export function Failure({ item }: { item: Extract<AnalysisDetail, { status: 'FAILED' }> }) {
  const {
    workspace: {
      analysis: { failure },
      overview,
    },
  } = useWorkspaceContent()
  const policy = item.failure === 'NOT_POLICY_NEWS'
  const fetchFailed = item.failure === 'FETCH_FAILED'
  const { source } = item
  const quota = useResource(getQuota)
  // Backend chưa trả `cycle` thì chưa có luật hoàn lượt, không được nói là đã hoàn.
  const refunded = !policy && quota.data?.cycle !== undefined
  return (
    <section aria-labelledby="failure" className="mt-8 space-y-4 border-t pt-6 text-sm">
      <div className="space-y-1.5">
        <h2
          id="failure"
          className="flex items-center gap-2 text-lg leading-snug font-semibold tracking-tight"
        >
          <CircleAlert aria-hidden className="size-[18px] shrink-0 text-destructive" />
          {item.failure === 'INTERNAL' ? failure.internalTitle : overview.failure[item.failure]}
        </h2>
        <p className="text-base leading-7">
          {policy
            ? failure.notPolicy
            : item.failure === 'STOPPED'
              ? failure.stopped
              : fetchFailed
                ? failure.fetch
                : source.type === 'URL'
                  ? failure.internal
                  : failure.internalText}
        </p>
        {(policy || refunded) && (
          <p className="text-ink-muted">{policy ? failure.charged : failure.refunded}</p>
        )}
      </div>
      {source.type === 'URL' && !policy ? (
        <RetryActions paste={fetchFailed} url={source.url} quota={quota} />
      ) : (
        <Button asChild>
          <Link to={ROUTES.workspace}>{policy ? failure.another : failure.pasteAgain}</Link>
        </Button>
      )}
    </section>
  )
}
