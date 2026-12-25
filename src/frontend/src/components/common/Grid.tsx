import { Fragment, type ReactNode } from 'react'
import { cn } from 'cn'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type Column = { head: string; end?: boolean; minor?: boolean }
type Row = { key: string; cells: ReactNode[]; sub?: ReactNode; detail?: ReactNode }

/** Đặt ngưỡng bằng px vì workspace thay đổi cỡ rem trên desktop.
 * Dưới 512 px, gộp cột phụ vào ô chính đầu tiên. sub dùng khi cần cách diễn đạt ngắn hơn. */
export function Grid({ caption, cols, rows }: { caption: string; cols: Column[]; rows: Row[] }) {
  const first = cols.findIndex((col) => !col.minor)
  const last = cols.findLastIndex((col) => !col.minor)
  const minor = cols.flatMap((col, index) => (col.minor ? [index] : []))
  const cell = (index: number) =>
    cn(
      'whitespace-normal [overflow-wrap:anywhere]',
      index === 0 && 'pl-4',
      index === cols.length - 1 && 'pr-4',
      index === first && '@max-[512px]:pl-4',
      index === last && '@max-[512px]:pr-4',
      cols[index].end && 'text-end tabular-nums',
      cols[index].minor && '@max-[512px]:hidden',
    )
  return (
    <div className="@container min-w-0">
      <Table>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow>
            {cols.map((col, i) => (
              <TableHead key={col.head} scope="col" className={cell(i)}>
                {col.head}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <Fragment key={row.key}>
              <TableRow>
                {cols.map((col, i) => (
                  <TableCell key={col.head} className={cell(i)}>
                    {row.cells[i]}
                    {i === first && (minor.length > 0 || row.sub != null) && (
                      <div className="mt-0.5 text-xs font-normal text-ink-muted @[512px]:hidden">
                        {row.sub ??
                          minor.map((j) => (
                            <div key={cols[j].head}>
                              {cols[j].head}: {row.cells[j]}
                            </div>
                          ))}
                      </div>
                    )}
                  </TableCell>
                ))}
              </TableRow>
              {row.detail != null && (
                <TableRow>
                  <TableCell
                    colSpan={cols.length}
                    className="px-4 whitespace-normal [overflow-wrap:anywhere]"
                  >
                    {row.detail}
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
