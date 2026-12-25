import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FlaskConical, LockKeyhole } from 'lucide-react'
import { ReadError } from '@/components/common/ReadError'
import { analysisPath } from '@/config/appConfig'
import { useAnalysisContent } from '@/features/workspace/content'
import { useMapContent } from '@/features/workspace/mapContent'
import { useScenarioContent } from '@/features/workspace/scenarioContent'
import { getAnalysis } from '@/features/workspace/services/analysisApi'
import { getScenarioOptions } from '@/features/workspace/services/scenarioApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { errorCode } from '@/services/api/errors'
import type { AnalysisDetail, AnalysisReport } from '@/types/analysis.types'
import { fullDateTime } from '@/utils/workspaceTime'
import { AnalysisNavigation } from '../AnalysisNavigation'
import { AnalysisTopBar } from '../AnalysisTopBar'
import { AnalysisLoadError, AnalysisLoading } from '../LoadStates'
import { Paper, SourceLine } from '../Paper'
import { ScenarioWorkbench } from './ScenarioWorkbench'

export function ScenarioPage({ id }: { id: string }) {
  const copy = useScenarioContent()
  const map = useMapContent()
  const { data, error, reload, refreshing, status } = useResource(() => getAnalysis(id))
  const ranked = useLocation().state?.ranked === true
  useEffect(() => {
    if (data?.status !== 'PROCESSING' || refreshing) return
    const timer = window.setTimeout(reload, 3000)
    return () => window.clearTimeout(timer)
  }, [data, refreshing, reload])
  useTabTitle(data ? `${map.scenario} · ${data.title}` : map.scenario)
  const report = data?.status === 'COMPLETED' && data.report.ranking ? data.report : undefined
  return (
    <>
      <AnalysisTopBar />
      {(report || (status === 'loading' && ranked)) && (
        <AnalysisNavigation id={id} current="scenario" />
      )}
      {status === 'loading' && <AnalysisLoading />}
      {status === 'error' && (
        <>
          <AnalysisLoadError error={error} reload={reload} title={copy.error} />
          <div className="mx-auto w-full max-w-[90rem]">
            <ReportLink id={id} />
          </div>
        </>
      )}
      {data && !report && (
        <Paper item={data}>
          <p className="mt-6">
            {data.status === 'COMPLETED'
              ? map.unavailable
              : data.status === 'FAILED'
                ? map.failed
                : copy.pending}
          </p>
          <ReportLink id={id} />
          {error !== undefined && <ReadError error={error} reload={reload} />}
        </Paper>
      )}
      {report && (
        <>
          <Header item={data!} />
          <p
            role="note"
            className="mx-auto flex w-full max-w-[90rem] shrink-0 items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium"
          >
            <FlaskConical aria-hidden className="mt-[3px] size-4 shrink-0" />
            {copy.notice}
          </p>
          <Options id={id} report={report} />
        </>
      )}
    </>
  )
}

/** Chỉ gắn khi báo cáo có xếp hạng, nên không gọi endpoint giả định cho bài không hỗ trợ. */
function Options({ id, report }: { id: string; report: AnalysisReport }) {
  const copy = useScenarioContent()
  const map = useMapContent()
  const { data, error, reload, status } = useResource(() => getScenarioOptions(id))
  if (data) return <ScenarioWorkbench id={id} report={report} options={data} />
  if (status === 'loading') return <AnalysisLoading />
  const unsupported = errorCode(error) === 'SCENARIO_NOT_SUPPORTED'
  return (
    <Paper>
      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold">
          {unsupported ? map.unavailable : copy.error}
        </h2>
        {!unsupported && <ReadError error={error} reload={reload} />}
        <ReportLink id={id} />
      </div>
    </Paper>
  )
}

function ReportLink({ id }: { id: string }) {
  const { toReport } = useMapContent()
  return (
    <Link
      className="mt-2 inline-block rounded-sm font-medium text-(--link) underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
      to={analysisPath(id)}
    >
      {toReport}
    </Link>
  )
}

/** Cùng thông tin và kiểu với đầu trang Bản đồ, để thanh chuyển trang và tiêu đề đứng yên. */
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

/** Tên tab của trang. Đổi ngôn ngữ ghi lại tiêu đề chung của web, nên phải đặt lại theo nó. */
function useTabTitle(page: string) {
  const language = useLanguage()
  useEffect(() => {
    const previous = document.title
    const title = `${page} · Butterflynomics`
    document.title = title
    return () => {
      if (document.title === title) document.title = previous
    }
  }, [page, language])
}
