import { useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Back, Go } from '@/components/common/PageHeader'
import { ReadError } from '@/components/common/ReadError'
import { ROUTES, analysisPath } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useSession } from '@/features/auth'
import { useLedgerContent } from '@/features/ledger/content'
import { filterSearch } from '@/features/ledger/format'
import { getLedgerAnalysis } from '@/features/ledger/services/ledgerApi'
import { AnalysisLoading } from '@/features/workspace/components/analysis/LoadStates'
import { Paper } from '@/features/workspace/components/analysis/Paper'
import { Report } from '@/features/workspace/components/analysis/Report'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { errorCode } from '@/services/api/errors'
import { PublicFrame } from '@/features/workspace/components/shell/PublicFrame'
import { ScoreResult } from './ScoreResult'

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

function Content({ id }: { id: string }) {
  const t = useLedgerContent()
  const site = useSiteContent()
  const session = useSession()
  const [params] = useSearchParams()
  const { data, error, reload } = useResource(() => getLedgerAnalysis(id))
  const missing = errorCode(error) === 'NOT_FOUND'
  useTabTitle(data?.title ?? (missing ? t.detail.notFoundTitle : t.title))
  const signedIn = session.status === 'authenticated'
  // Quản trị viên không vào workspace nên không có link này.
  const admin = signedIn && session.user.role === 'ADMIN'
  return (
    <>
      <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 xl:max-w-[90rem]">
        <Back to={ROUTES.ledger + filterSearch(params)}>{t.detail.back}</Back>
        {data && !admin && (
          // Đăng nhập xong tới thẳng bản phân tích của bài này trong workspace, nơi có bản đồ.
          <Go
            to={
              signedIn
                ? analysisPath(id)
                : `${ROUTES.login}?next=${encodeURIComponent(analysisPath(id))}`
            }
            className="flex items-center gap-1 text-sm"
          >
            {signedIn ? t.detail.open : t.detail.signIn}
            <ArrowRight aria-hidden className="size-3.5 shrink-0" />
          </Go>
        )}
        {__MOCK_API__ && (
          <p role="note" className="w-full text-xs text-ink-muted">
            {site.SAMPLE_LABEL}
          </p>
        )}
      </div>
      {data ? (
        // Report phải là con cuối của vùng cuộn: thanh Mục lục và Bằng chứng bám đáy.
        <Report item={data} before={<ScoreResult item={data} />} />
      ) : error === undefined ? (
        <AnalysisLoading />
      ) : (
        <Paper>
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              {missing ? t.detail.notFoundTitle : t.detail.loadFailed}
            </h1>
            {missing ? <p>{t.detail.notFoundBody}</p> : <ReadError error={error} reload={reload} />}
          </div>
        </Paper>
      )}
    </>
  )
}

/** /ledger/:analysisId: kết quả chấm và báo cáo đã khóa của một bài trong sổ. */
export function LedgerAnalysis() {
  const { analysisId = '' } = useParams()
  return (
    <PublicFrame>
      <Content key={analysisId} id={analysisId} />
    </PublicFrame>
  )
}
