import { useState } from 'react'
import { useOverviewContent } from '@/features/workspace/content'
import { submitAnalysis } from '@/features/workspace/services/overviewApi'
import type { ResourceState } from '@/hooks/useResource'
import { ApiError, NETWORK } from '@/services/api/errors'
import type { AnalysisQuota, NewAnalysisRequest } from '@/types/workspace.types'
import { localTime } from '@/utils/workspaceTime'

export type SubmissionProps = {
  quota: ResourceState<AnalysisQuota>
  onSubmitted: () => void
}

type Issue = 'url' | 'text' | 'network' | 'server' | 'quota'

function issueOf(error: unknown): Issue {
  if (error instanceof ApiError) {
    if (error.code === NETWORK) return 'network'
    if (error.code === 'QUOTA_EXCEEDED') return 'quota'
    if (error.code === 'VALIDATION_FAILED') {
      const field = error.details[0]?.field
      if (field === 'url' || field === 'text') return field
    }
  }
  return 'server'
}

// Mỗi điểm gửi giữ lỗi riêng, cùng cập nhật danh sách và hạn mức ở trang cha.
export function useSubmitAnalysis({ quota, onSubmitted }: SubmissionProps) {
  const { errors } = useOverviewContent()
  const [sending, setSending] = useState(false)
  const [issue, setIssue] = useState<Issue>()
  const exhausted = quota.data !== undefined && quota.data.used >= quota.data.limit
  const disabled = sending || exhausted
  async function submit(input: NewAnalysisRequest) {
    if (disabled) return false
    if (input.type === 'TEXT' && (input.text.length < 200 || input.text.length > 20_000)) {
      setIssue('text')
      return false
    }
    setIssue(undefined)
    setSending(true)
    try {
      await submitAnalysis(input)
      onSubmitted()
      return true
    } catch (error) {
      const reason = issueOf(error)
      if (reason === 'quota') quota.reload()
      setIssue(reason)
      return false
    } finally {
      setSending(false)
    }
  }
  const message =
    issue === 'quota'
      ? quota.data
        ? errors.quota(localTime(quota.data.resetsAt))
        : errors.quotaUnknown
      : issue && errors[issue]
  return { submit, disabled, sending, message, clearIssue: () => setIssue(undefined) }
}
