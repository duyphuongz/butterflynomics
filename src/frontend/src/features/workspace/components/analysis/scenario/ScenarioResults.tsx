import { useId, type ReactNode, type Ref } from 'react'
import { ArrowDown, ArrowUp, Ban, CircleMinus, CirclePlus, LoaderCircle, Minus } from 'lucide-react'
import { ReadError } from '@/components/common/ReadError'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAnalysisContent } from '@/features/workspace/content'
import { useScenarioContent } from '@/features/workspace/scenarioContent'
import type { AnalysisReport, Exposure } from '@/types/analysis.types'
import { formatScore, rankRows, type RankedRow } from './rankRows'

type Props = {
  report: AnalysisReport
  /** null: đang hiện bản gốc. */
  scores: Map<string, number> | null
  computing: boolean
  /** Dòng tình trạng khi không đang tính: bản gốc, chưa cập nhật… */
  status: string
  failure?: { error: unknown; retry: () => void }
  headingRef: Ref<HTMLHeadingElement>
}

export function ScenarioResults({ report, scores, computing, status, failure, headingRef }: Props) {
  const copy = useScenarioContent()
  const { sections, exposure } = useAnalysisContent()
  const directions = [
    ['adverse', CircleMinus],
    ['beneficial', CirclePlus],
  ] as const
  return (
    <Card className="min-w-0 shrink-0 py-5 [overflow-wrap:anywhere]">
      <CardContent className="@container space-y-5">
        <div className="space-y-1">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
          >
            {copy.results}
          </h2>
          {/* Luôn có mặt và giữ chỗ: chữ mới được đọc lên, bảng không nhảy. */}
          <p
            role="status"
            aria-live="polite"
            className="flex min-h-10 items-start gap-1.5 sm:min-h-5"
          >
            {computing ? (
              <>
                <LoaderCircle
                  aria-hidden
                  className="mt-0.5 size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                />
                <span className="font-medium">{copy.computing}</span>
              </>
            ) : (
              <span className="text-ink-muted">{status}</span>
            )}
          </p>
          {failure && <ReadError error={failure.error} reload={failure.retry} />}
        </div>
        {directions.map(([direction, Icon]) => {
          const rows = report.ranking![direction]
          return (
            <section key={direction} aria-label={sections[direction]} className="space-y-3">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <Icon aria-hidden className="size-[18px] shrink-0 text-primary dark:text-chart-3" />
                {sections[direction]}
              </h3>
              {rows.length === 0 && <p className="text-ink-muted">{exposure.empty}</p>}
              <Ranked
                title={exposure.industries}
                context={sections[direction]}
                rows={rows.filter((row) => row.kind === 'INDUSTRY')}
                scores={scores}
                language={report.language}
              />
              <Ranked
                title={exposure.companies}
                context={sections[direction]}
                rows={rows.filter((row) => row.kind === 'COMPANY')}
                scores={scores}
                language={report.language}
              />
            </section>
          )
        })}
      </CardContent>
    </Card>
  )
}

// Thẻ cho ngắt giữa chữ (tên rất dài); tiêu đề cột thì không.
const head = 'h-auto py-2 align-bottom leading-snug whitespace-normal [overflow-wrap:normal]'

function Ranked({
  title,
  context,
  rows,
  scores,
  language,
}: {
  title: string
  /** Chiều tác động, để tên bảng không trùng nhau giữa hai nhóm. */
  context: string
  rows: Exposure[]
  scores: Map<string, number> | null
  language: string
}) {
  const { columns, unranked } = useScenarioContent()
  const id = useId()
  if (!rows.length) return null
  return (
    <div className="space-y-1">
      <h4 id={id} className="font-medium">
        {title}
      </h4>
      <Table>
        <TableCaption className="sr-only">{`${context}: ${title}`}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className={`${head} w-12 pl-0 @lg:w-14`}>
              {columns.rank}
            </TableHead>
            <TableHead scope="col" className={`${head} hidden w-44 @lg:table-cell`}>
              {columns.change}
            </TableHead>
            <TableHead scope="col" className={head}>
              {columns.name}
            </TableHead>
            <TableHead scope="col" className={`${head} w-18 text-right @lg:w-24`}>
              {columns.base}
            </TableHead>
            <TableHead scope="col" className={`${head} w-18 pr-0 text-right @lg:w-28`}>
              {columns.scenario}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rankRows(rows, scores).map((item) => (
            <TableRow key={item.row.id}>
              <TableCell className="pl-0 align-top tabular-nums">
                {item.rank ?? (
                  <>
                    <span aria-hidden>—</span>
                    <span className="sr-only">{unranked}</span>
                  </>
                )}
              </TableCell>
              <TableCell className="hidden align-top whitespace-normal @lg:table-cell">
                <Change item={item} />
              </TableCell>
              <TableHead scope="row" className="h-auto py-2 align-top whitespace-normal">
                <span lang={language}>{item.row.name}</span>
                {item.row.ticker && (
                  <span className="ml-1.5 text-xs font-normal text-ink-muted">
                    {item.row.ticker}
                  </span>
                )}
                <span className="mt-0.5 block text-xs font-normal @lg:hidden">
                  <Change item={item} />
                </span>
              </TableHead>
              <TableCell className="text-right align-top text-ink-muted tabular-nums">
                {formatScore(item.row.score)}
              </TableCell>
              <TableCell className="pr-0 text-right align-top font-semibold tabular-nums">
                {formatScore(item.score)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** Thay đổi hạng: luôn có chữ và hình, không chỉ dựa vào màu. */
function Change({ item: { change } }: { item: RankedRow }) {
  const copy = useScenarioContent()
  const [Icon, text, strong]: [typeof Ban, ReactNode, boolean] =
    change === null
      ? [Ban, copy.unaffected, true]
      : change > 0
        ? [ArrowUp, copy.up(change), true]
        : change < 0
          ? [ArrowDown, copy.down(-change), true]
          : [Minus, copy.same, false]
  return (
    <span className={`flex items-start gap-1 ${strong ? '' : 'text-ink-muted'}`}>
      <Icon aria-hidden className="mt-[3px] size-3.5 shrink-0" />
      {text}
    </span>
  )
}
