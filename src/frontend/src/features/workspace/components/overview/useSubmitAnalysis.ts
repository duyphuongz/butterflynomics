import { useRef, useState } from 'react'
import { quotaState } from '@/features/billing/quota'
import { useOverviewContent } from '@/features/workspace/content'
import { submitAnalysis } from '@/features/workspace/services/overviewApi'
import type { ResourceState } from '@/hooks/useResource'
import { ApiError, NETWORK } from '@/services/api/errors'
import type { AnalysisQuota, AnalysisSummary, NewAnalysisRequest } from '@/types/workspace.types'
import { localTime, shortDate } from '@/utils/workspaceTime'

export type SubmissionProps = {
  quota: ResourceState<AnalysisQuota>
  /** `reused`: link đã có báo cáo, máy chủ trả bài cũ và không trừ lượt. */
  onSubmitted: (item: AnalysisSummary, reused: boolean) => void | Promise<void>
}

type Issue = 'url' | 'text' | 'network' | 'server' | 'quota' | 'paused' | 'linksPaused'

function issueOf(error: unknown): Issue {
  if (error instanceof ApiError) {
    if (error.code === 'SERVICE_PAUSED')
      return error.details.some((issue) => issue.field === 'url') ? 'linksPaused' : 'paused'
    if (error.code === NETWORK) return 'network'
    if (error.code === 'QUOTA_EXCEEDED') return 'quota'
    if (error.code === 'VALIDATION_FAILED') {
      const field = error.details[0]?.field
      if (field === 'url' || field === 'text') return field
    }
  }
  return 'server'
}

// Khóa ngay khi nhận thao tác để hai lần gửi sát nhau chỉ tạo một phân tích.
export function useSubmitAnalysis({ quota, onSubmitted }: SubmissionProps) {
  const { errors } = useOverviewContent()
  const inFlight = useRef(false)
  const [sending, setSending] = useState(false)
  const [issue, setIssue] = useState<Issue>()
  const state = quota.data && quotaState(quota.data)
  const disabled = sending || state?.left === 0
  async function submit(input: NewAnalysisRequest) {
    if (disabled || inFlight.current) return false
    if (input.type === 'TEXT' && (input.text.length < 200 || input.text.length > 20_000)) {
      setIssue('text')
      return false
    }
    inFlight.current = true
    setIssue(undefined)
    setSending(true)
    try {
      const item = await submitAnalysis(input)
      // Bài mới luôn đang xử lý (202); bài đã xong là báo cáo cũ được mở lại (200).
      await onSubmitted(item, item.status === 'COMPLETED')
      return true
    } catch (error) {
      const reason = issueOf(error)
      if (reason === 'quota') quota.reload()
      setIssue(reason)
      return false
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }
  function quotaMessage() {
    if (state?.reason === 'CYCLE')
      return errors.quotaCycle(shortDate(state.availableAt.slice(0, 10)))
    if (state?.reason === 'SELF') return errors.quotaSelf(localTime(state.availableAt))
    if (state?.reason === 'DAY') return errors.quota(localTime(state.availableAt))
    return errors.quotaUnknown
  }
  const message = issue === 'quota' ? quotaMessage() : issue && errors[issue]
  return { submit, disabled, sending, message, clearIssue: () => setIssue(undefined) }
}
