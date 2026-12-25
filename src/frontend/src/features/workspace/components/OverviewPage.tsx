import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { analysisPath } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useOverviewContent } from '@/features/workspace/content'
import { getQuota, getRecentAnalyses } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import type { AnalysisSummary } from '@/types/workspace.types'
import { AnalysisForm } from './overview/AnalysisForm'
import { HotNews } from './overview/HotNews'
import { LedgerResults } from './overview/LedgerResults'
import { Milestones } from './overview/Milestones'
import { RecentAnalyses } from './overview/RecentAnalyses'
import { Welcome } from './overview/Welcome'

export function OverviewPage() {
  const { SAMPLE_LABEL, LIMIT_STATEMENT } = useSiteContent()
  const navigate = useNavigate()
  const copy = useOverviewContent()
  const quota = useResource(getQuota)
  const [previous, setPrevious] = useState<AnalysisSummary[]>()
  const hasProcessing = previous?.some((item) => item.status === 'PROCESSING') ?? false
  const recent = useResource(() => getRecentAnalyses(5), { refreshEveryMs: hasProcessing && 5000 })

  // Chỉ so sánh hai lần tải thành công. Dòng bị đẩy ra khỏi top 5 chưa chắc đã xong.
  if (recent.data && recent.data !== previous) {
    setPrevious(recent.data)
    if (
      recent.data.some(
        (item) =>
          item.status !== 'PROCESSING' &&
          previous?.some((old) => old.id === item.id && old.status === 'PROCESSING'),
      )
    ) {
      quota.reload()
    }
  }

  function onSubmitted(item: AnalysisSummary, reused: boolean) {
    return navigate(analysisPath(item.id), { state: reused ? { reused } : null })
  }
  const welcome =
    recent.status === 'success' && recent.data?.length === 0 && recent.error === undefined

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{copy.title}</h1>
        {__MOCK_API__ && (
          <p role="note" className="text-xs text-ink-muted">
            {SAMPLE_LABEL}
          </p>
        )}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <AnalysisForm quota={quota} onSubmitted={onSubmitted} />
        {welcome ? <Welcome /> : <RecentAnalyses resource={recent} />}
        <HotNews quota={quota} onSubmitted={onSubmitted} wide={welcome} />
        {!welcome && (
          <>
            <LedgerResults />
            <Milestones />
          </>
        )}
      </div>
      <p className="text-xs leading-relaxed text-ink-muted">{LIMIT_STATEMENT}</p>
    </>
  )
}
