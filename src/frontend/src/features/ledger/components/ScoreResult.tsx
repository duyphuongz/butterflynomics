import { Check, X } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { Term } from '@/components/common/WorkspaceTerm'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useLedgerContent } from '@/features/ledger/content'
import { signedPercent } from '@/features/ledger/format'
import type { AnalysisDetail } from '@/types/analysis.types'
import { fullDateTime, shortDate } from '@/utils/workspaceTime'

type Item = Extract<AnalysisDetail, { status: 'COMPLETED' }>

// Bốn cột phải vừa thẻ ở điện thoại 375px, cả tiếng Anh: thẻ hẹp thì bớt đệm ngang.
const CELL =
  'px-1.5 py-2.5 align-top whitespace-normal first:pl-3 last:pr-3 @md:px-2 @md:first:pl-4 @md:last:pr-4'

/** Công bố → Khóa → Chấm. Bước chưa xảy ra vẽ nét đứt, chữ cũng nói rõ. */
function Timeline({ item }: { item: Item }) {
  const t = useLedgerContent()
  const { scoring } = item
  const { announcedAt } = item.report.event
  const scored =
    scoring?.state === 'SCORED'
      ? shortDate(scoring.scoredAt.slice(0, 10))
      : scoring?.state === 'PENDING'
        ? scoring.expectedAt
          ? t.score.expectedOn(shortDate(scoring.expectedAt))
          : t.score.awaiting
        : t.statuses.NOT_SCORED
  const steps = [
    [t.score.announced, announcedAt ? shortDate(announcedAt) : t.unknown, true],
    [t.score.locked, fullDateTime(item.completedAt), true],
    [t.score.scored, scored, scoring?.state === 'SCORED'],
  ] as const
  return (
    <ol aria-label={t.score.timeline} className="grid gap-3 px-4 pt-4 @md:grid-cols-3">
      {steps.map(([label, value, done]) => (
        <li
          key={label}
          className={`border-l-2 pl-3 @md:border-t-2 @md:border-l-0 @md:pt-2 @md:pl-0 ${done ? 'border-primary' : 'border-dashed border-ink-muted'}`}
        >
          <span className="block text-xs text-ink-muted">{label}</span>
          <span className="block text-sm font-medium tabular-nums">{value}</span>
        </li>
      ))}
    </ol>
  )
}

function Verdict({ item }: { item: Item }) {
  const t = useLedgerContent()
  const { scoring, score } = item
  if (!scoring) return null
  if (scoring.state === 'PENDING')
    return (
      <p className="px-4 py-4 text-base font-medium">
        {scoring.expectedAt
          ? t.score.awaitingOn(shortDate(scoring.expectedAt))
          : `${t.score.awaiting}.`}
      </p>
    )
  if (scoring.state === 'NOT_SCORED')
    return (
      <p className="px-4 py-4 text-base font-medium">
        {t.score.notScored(t.reasons[scoring.reason])}
      </p>
    )
  return (
    <p className="px-4 py-4 text-base font-medium">
      {t.score.total(scoring.directionalHits, scoring.evaluatedCount)}{' '}
      {/* Chưa có chi tiết điểm thì không biết cách đơn giản, không đoán là "không tính được". */}
      {score &&
        (score.baseline
          ? t.score.baseline(score.baseline.hits, score.baseline.evaluated)
          : t.score.baselineUnavailable)}
    </p>
  )
}

/** Từng công ty được chấm, theo đúng thứ tự máy chủ trả về (thứ hạng trong báo cáo). */
function Companies({ item }: { item: Item }) {
  const t = useLedgerContent()
  const { ranking } = item.report
  const known = new Map(
    [
      ...(ranking?.adverse ?? []).map((row) => ({ row, expected: t.score.adverse })),
      ...(ranking?.beneficial ?? []).map((row) => ({ row, expected: t.score.beneficial })),
    ].map((entry) => [entry.row.id, entry]),
  )
  return (
    <div className="border-t [overflow-wrap:normal]">
      <Table>
        <TableCaption className="sr-only">{t.score.table}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className={CELL}>
              {t.score.company}
            </TableHead>
            <TableHead scope="col" className={CELL}>
              {t.score.expected}
            </TableHead>
            <TableHead scope="col" className={`${CELL} h-auto text-end`}>
              <Term label={t.score.abnormal} hint={t.score.abnormalHint} />
            </TableHead>
            <TableHead scope="col" className={CELL}>
              {t.score.result}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {item.score?.companies.map(({ exposureId, abnormalReturnPct, hit }) => {
            const company = known.get(exposureId)
            if (!company) return null
            const Mark = hit ? Check : X
            return (
              <TableRow key={exposureId}>
                <TableHead scope="row" className={`${CELL} h-auto font-normal`}>
                  <span className="font-medium break-words">{company.row.name}</span>{' '}
                  {company.row.ticker && (
                    <span className="inline-block text-xs text-ink-muted">
                      {company.row.ticker}
                    </span>
                  )}
                </TableHead>
                <TableCell className={CELL}>{company.expected}</TableCell>
                <TableCell className={`${CELL} text-end tabular-nums`}>
                  {signedPercent(abnormalReturnPct)}
                </TableCell>
                <TableCell className={CELL}>
                  {/* Biểu tượng và chữ, cùng một màu: không tô kiểu lời lỗ. */}
                  <span className="flex items-start gap-1">
                    <Mark aria-hidden className="mt-0.5 size-4 shrink-0" />
                    {hit ? t.score.hit : t.score.miss}
                  </span>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * Khối Kết quả chấm (spec 013 mục 6), nằm ngoài trang giấy vì điểm được thêm sau khi khóa.
 * Dùng chung cho trang một bài trong sổ và trang đọc phân tích trong workspace.
 * Không dùng `section > h2`: Mục lục của báo cáo dò đúng cấu trúc đó.
 */
export function ScoreResult({ item }: { item: Item }) {
  const t = useLedgerContent()
  const { score } = item
  const scored = item.scoring?.state === 'SCORED'
  return (
    <Panel title={t.score.title} note={item.title}>
      <Timeline item={item} />
      <Verdict item={item} />
      {scored && score && (
        <>
          <Companies item={item} />
          <p className="border-t px-4 py-3 text-xs leading-relaxed text-ink-muted">
            {t.score.window(-score.window.from, score.window.to)}
          </p>
        </>
      )}
    </Panel>
  )
}
