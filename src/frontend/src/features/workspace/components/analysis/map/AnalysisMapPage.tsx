import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { ReadError } from '@/components/common/ReadError'
import { analysisPath } from '@/config/appConfig'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import { getAnalysis } from '@/features/workspace/services/analysisApi'
import { useResource } from '@/hooks/useResource'
import type { AnalysisDetail } from '@/types/analysis.types'
import { fullDateTime } from '@/utils/workspaceTime'
import { AnalysisNavigation } from '../AnalysisNavigation'
import { AnalysisTopBar } from '../AnalysisTopBar'
import { AnalysisLoadError, AnalysisLoading } from '../LoadStates'
import { Paper, SourceLine } from '../Paper'
import { MapView } from './MapView'

export function AnalysisMapPage({ id }: { id: string }) {
  const copy = useMapContent()
  const { data, error, reload, refreshing, status } = useResource(() => getAnalysis(id))
  const ranked = useLocation().state?.ranked === true
  useEffect(() => {
    if (data?.status !== 'PROCESSING' || refreshing) return
    const timer = window.setTimeout(reload, 3000)
    return () => window.clearTimeout(timer)
  }, [data, refreshing, reload])
  const report = data?.status === 'COMPLETED' && data.report.ranking ? data.report : undefined
  return (
    <>
      <AnalysisTopBar />
      {(report || (status === 'loading' && ranked)) && <AnalysisNavigation id={id} current="map" />}
      {status === 'loading' && <AnalysisLoading />}
      {status === 'error' && <AnalysisLoadError error={error} reload={reload} title={copy.error} />}
      {data && !report && (
        <Paper item={data}>
          <p className="mt-6">
            {data.status === 'COMPLETED'
              ? copy.unavailable
              : data.status === 'FAILED'
                ? copy.failed
                : copy.pending}
          </p>
          <Link
            className="mt-2 inline-block rounded-sm font-medium text-(--link) underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
            to={analysisPath(id)}
          >
            {copy.toReport}
          </Link>
          {error !== undefined && <ReadError error={error} reload={reload} />}
        </Paper>
      )}
      {report && (
        <>
          <Header item={data!} />
          <MapView report={report} />
        </>
      )}
    </>
  )
}

/** Cùng thông tin với đầu trang báo cáo: tiêu đề, nguồn, họ, thời điểm khóa. */
function Header({ item }: { item: AnalysisDetail }) {
  const { lockedAt } = useAnalysisContent()
  return (
    <header className="mx-auto w-full max-w-[90rem] shrink-0 space-y-1.5 text-sm [overflow-wrap:anywhere]">
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-pretty">
        {item.title}
      </h1>
      <SourceLine item={item} />
      {item.status === 'COMPLETED' && (
        <p className="flex items-start gap-1.5 text-ink-muted">
          <LockKeyhole aria-hidden className="mt-[3px] size-3.5 shrink-0" />
          {lockedAt(fullDateTime(item.completedAt))}
        </p>
      )}
    </header>
  )
}
