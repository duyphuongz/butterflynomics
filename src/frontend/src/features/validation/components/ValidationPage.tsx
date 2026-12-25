import { More, Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useValidationContent } from '@/features/validation/content'
import { validationDate } from '@/features/validation/format'
import { getValidation } from '@/features/validation/services/validationApi'
import { useResource } from '@/hooks/useResource'
import type { ValidationReport } from '@/types/validation.types'
import { PeriodPanel } from './PeriodPanel'

/** Khung chờ riêng cho từng khối: kết luận và hai giai đoạn. */
function Loading() {
  const t = useValidationContent()
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span role="status" className="sr-only">
        {t.loading}
      </span>
      {[1, 4, 4].map((lines, block) => (
        <Card key={block}>
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-1/3 bg-foreground/10" />
            {Array.from({ length: lines }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full bg-foreground/10" />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function Results({ report }: { report: ValidationReport }) {
  const t = useValidationContent()
  return (
    <>
      {/* Chỉ hiện đúng verdict nhận được. Không có ngoài mẫu thì không có câu kết luận. */}
      {report.outOfSample && report.verdict && (
        <Panel title={t.conclusion}>
          <p className="max-w-[70ch] p-4 text-lg font-medium text-pretty">
            {t.verdicts[report.verdict]}
          </p>
        </Panel>
      )}
      <PeriodPanel title={t.outOfSample} note={t.outOfSampleNote} period={report.outOfSample} />
      <PeriodPanel title={t.calibration} note={t.calibrationNote} period={report.calibration} />
    </>
  )
}

/** Cách làm và Giới hạn là chữ cố định, hiện cả khi chưa có kết quả hay đang lỗi. */
function Explanation() {
  const t = useValidationContent()
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t.how}>
        <ol className="space-y-3 p-4">
          {t.steps.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums"
              >
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title={t.limits}>
        <div className="flex flex-1 flex-col justify-between gap-4 p-4">
          <ul className="list-disc space-y-2 pl-5">
            {t.limitList.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
          <div>
            <More to={ROUTES.ledger}>{t.future}</More>
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function ValidationPage() {
  const t = useValidationContent()
  const site = useSiteContent()
  // data: undefined là đang tải, null là chưa chạy backtest.
  const { status, data, error, reload } = useResource(getValidation)
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Title
        title={t.title}
        note={<span className="block max-w-[70ch]">{t.intro}</span>}
        side={
          __MOCK_API__ && (
            <p role="note" className="text-xs text-ink-muted">
              {site.SAMPLE_LABEL}
            </p>
          )
        }
      />
      {status === 'loading' && <Loading />}
      {status === 'error' && (
        <Panel title={t.conclusion}>
          <div className="p-4">
            <ReadError error={error} reload={reload} />
          </div>
        </Panel>
      )}
      {data === null && (
        <Panel title={t.conclusion}>
          <p className="max-w-[70ch] p-4 text-lg font-medium text-pretty">{t.noRun}</p>
        </Panel>
      )}
      {data && <Results report={data} />}
      <Explanation />
      <footer className="space-y-1 text-xs text-ink-muted">
        {data && (
          <p>
            {t.configVersion}: {data.configVersion} · {t.frozenAt}: {validationDate(data.frozenAt)}{' '}
            · {t.ranAt}: {validationDate(data.ranAt)}
          </p>
        )}
        <p>{site.LIMIT_STATEMENT}</p>
      </footer>
    </div>
  )
}
