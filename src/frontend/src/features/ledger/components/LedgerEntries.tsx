import { useSearchParams } from 'react-router-dom'
import { Go } from '@/components/common/PageHeader'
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
import { filterSearch, fraction } from '@/features/ledger/format'
import { ledgerAnalysisPath } from '@/config/appConfig'
import type { LedgerEntry } from '@/types/ledger.types'
import { fullDateTime, shortDate } from '@/utils/workspaceTime'

const CELL = 'px-3 py-3 align-top whitespace-normal first:pl-4 last:pr-4'
const NUMBER = `${CELL} text-end tabular-nums`

/** Phân số; hoặc trạng thái kèm ngày dự kiến, lý do ở dòng nhỏ. */
function Result({ scoring }: { scoring: LedgerEntry['scoring'] }) {
  const t = useLedgerContent()
  if (scoring.state === 'SCORED')
    return <>{`${scoring.directionalHits}/${scoring.evaluatedCount}`}</>
  const detail =
    scoring.state === 'NOT_SCORED'
      ? t.reasons[scoring.reason]
      : scoring.expectedAt && t.expected(shortDate(scoring.expectedAt).slice(0, 5))
  return (
    <>
      {t.statuses[scoring.state]}
      {detail && <span className="block text-xs text-ink-muted">{detail}</span>}
    </>
  )
}

function useCells() {
  const t = useLedgerContent()
  return (entry: LedgerEntry) => ({
    announced: entry.announcedAt ? shortDate(entry.announcedAt) : t.unknown,
    locked: fullDateTime(entry.lockedAt),
    result: <Result scoring={entry.scoring} />,
    // Chỉ bài đã chấm mới có chuyện "không tính được"; bài khác chưa có gì để so.
    baseline: entry.baseline ? (
      fraction(entry.baseline)
    ) : entry.scoring.state === 'SCORED' ? (
      t.unavailable
    ) : (
      <>
        <span aria-hidden>—</span>
        <span className="sr-only">{t.noBaseline[entry.scoring.state]}</span>
      </>
    ),
  })
}

/**
 * Bảng khi màn từ 768px và thẻ đủ rộng cho năm cột (thanh bên có thể lấy mất chỗ);
 * hẹp hơn thì mỗi bài một khối đủ cùng thông tin.
 */
export function LedgerEntries({ items }: { items: LedgerEntry[] }) {
  const t = useLedgerContent()
  const cells = useCells()
  const [params] = useSearchParams()
  const link = (entry: LedgerEntry) => ({
    pathname: ledgerAnalysisPath(entry.analysisId),
    search: filterSearch(params),
  })
  return (
    <>
      {/* Panel cho phép ngắt chữ ở mọi chỗ; trong bảng thì ngày giờ phải giữ nguyên. */}
      <div className="hidden [overflow-wrap:normal] md:@[640px]:block">
        <Table>
          <TableCaption className="sr-only">{t.listTitle}</TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col" className={CELL}>
                {t.event}
              </TableHead>
              <TableHead scope="col" className={CELL}>
                {t.announced}
              </TableHead>
              <TableHead scope="col" className={CELL}>
                {t.locked}
              </TableHead>
              <TableHead scope="col" className={NUMBER}>
                {t.system}
              </TableHead>
              <TableHead scope="col" className={NUMBER}>
                {t.baseline}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((entry) => {
              const c = cells(entry)
              return (
                <TableRow
                  key={entry.analysisId}
                  data-entry={entry.analysisId}
                  tabIndex={-1}
                  className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <TableHead scope="row" className={`${CELL} h-auto w-[40%] font-normal`}>
                    <Go to={link(entry)} className="block break-words">
                      {entry.title}
                    </Go>
                    <span className="block text-xs text-ink-muted">{t.families[entry.family]}</span>
                  </TableHead>
                  <TableCell className={`${CELL} tabular-nums`}>{c.announced}</TableCell>
                  <TableCell className={`${CELL} tabular-nums`}>{c.locked}</TableCell>
                  <TableCell className={NUMBER}>{c.result}</TableCell>
                  <TableCell className={NUMBER}>{c.baseline}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={t.listTitle} className="divide-y md:@[640px]:hidden">
        {items.map((entry) => {
          const c = cells(entry)
          return (
            <li
              key={entry.analysisId}
              data-entry={entry.analysisId}
              tabIndex={-1}
              className="space-y-2 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              <div>
                <Go to={link(entry)} className="block [overflow-wrap:anywhere]">
                  {entry.title}
                </Go>
                <p className="text-xs text-ink-muted">{t.families[entry.family]}</p>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                {[
                  [t.announced, c.announced],
                  [t.locked, c.locked],
                  [t.system, c.result],
                  [t.baseline, c.baseline],
                ].map(([label, value]) => (
                  <div key={String(label)} className="min-w-0">
                    <dt className="text-xs text-ink-muted">{label}</dt>
                    <dd className="tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>
    </>
  )
}
