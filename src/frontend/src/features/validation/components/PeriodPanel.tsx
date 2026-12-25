import { useId, type ReactNode } from 'react'
import { None } from '@/components/common/Feedback'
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
import { useValidationContent } from '@/features/validation/content'
import { decimal, scaleOf } from '@/features/validation/format'
import type { ScoreWindow } from '@/types/ledger.types'
import type { ValidationPeriod } from '@/types/validation.types'
import { ComparisonTable } from './ComparisonTable'
import { EventResults } from './EventResults'
import { IntervalBar } from './IntervalBar'

const CELL = 'px-2 py-2.5 whitespace-normal align-top first:pl-4 last:pr-4'
// Thẻ hẹp hơn 480px thì khoảng tin cậy xuống dưới tên khoảng đo, bảng còn hai cột.
const WIDE = '@max-[480px]:hidden'

function Block({
  title,
  note,
  className = '',
  children,
}: {
  title: ReactNode
  note?: ReactNode
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={`min-w-0 ${className}`}>
      <div className="px-4 pt-4 pb-2">
        <h3 id={id} className="font-medium">
          {title}
        </h3>
        {note && <p className="text-xs text-pretty text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  )
}

function Windows({ rows, caption }: { rows: ValidationPeriod['windows']; caption: string }) {
  const t = useValidationContent()
  const scale = scaleOf(rows.map((r) => r.coefficient))
  const main = (w: ScoreWindow) => w.from === -1 && w.to === 3
  return (
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col" className={CELL}>
            {t.window}
          </TableHead>
          <TableHead scope="col" className={`${CELL} text-end`}>
            b
          </TableHead>
          <TableHead scope="col" className={`${CELL} ${WIDE} w-[45%]`}>
            <Term label={t.interval} hint={t.terms.interval} />
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ window: w, coefficient: c }) => {
          const interval = (
            <>
              <span className="mb-1 block text-xs tabular-nums">
                {t.range(decimal(c.low), decimal(c.high))}
              </span>
              <IntervalBar estimate={c} scale={scale} />
            </>
          )
          return (
            <TableRow key={`${w.from}:${w.to}`}>
              <TableHead scope="row" className={`${CELL} h-auto font-normal`}>
                {t.windowLabel(w.from, w.to)}
                {main(w) && <span className="block text-xs text-ink-muted">{t.mainWindow}</span>}
                <span className="mt-1 block @min-[480px]:hidden">{interval}</span>
              </TableHead>
              <TableCell className={`${CELL} text-end font-medium whitespace-nowrap tabular-nums`}>
                {decimal(c.value)}
              </TableCell>
              <TableCell className={`${CELL} ${WIDE}`}>{interval}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

/** Một giai đoạn kiểm chứng. Hai giai đoạn không bao giờ cộng thành một số. */
export function PeriodPanel({
  title,
  note,
  period,
}: {
  title: string
  note: string
  period: ValidationPeriod | null
}) {
  const t = useValidationContent()
  if (!period)
    return (
      <Panel title={title} note={note}>
        <None>{t.noPeriod}</None>
      </Panel>
    )
  const b = period.coefficient
  return (
    <Panel
      title={title}
      note={note}
      action={<p className="text-sm font-medium">{t.eventCount(period.events.length)}</p>}
    >
      <div className="grid divide-y @min-[900px]:grid-cols-2 @min-[900px]:divide-x @min-[900px]:divide-y-0">
        <Block title={t.comparison} note={t.comparisonNote}>
          <ComparisonTable methods={period.methods} caption={`${t.comparison}: ${title}`} />
        </Block>
        <div className="min-w-0 divide-y">
          <Block
            title={<Term label={`${t.coefficient} b`} hint={t.terms.coefficient} />}
            note={t.coefficientOfSystem}
            className="pb-4"
          >
            <div className="space-y-2 px-4">
              {b ? (
                <>
                  <p className="text-2xl font-semibold tabular-nums">{decimal(b.value)}</p>
                  <p className="tabular-nums">
                    <Term label={t.interval} hint={t.terms.interval} />:{' '}
                    {t.range(decimal(b.low), decimal(b.high))}
                  </p>
                  <IntervalBar estimate={b} scale={scaleOf([b])} />
                </>
              ) : (
                <p>{t.unavailable}</p>
              )}
              <p className="max-w-[70ch] text-xs text-pretty text-ink-muted">{t.coefficientNote}</p>
            </div>
          </Block>
          <Block title={t.windows} note={t.windowsNote}>
            {period.windows.length ? (
              <Windows rows={period.windows} caption={`${t.windows}: ${title}`} />
            ) : (
              <None>{t.unavailable}</None>
            )}
          </Block>
        </div>
      </div>
      <Block title={t.events} className="border-t">
        {period.events.length ? (
          <EventResults events={period.events} caption={t.eventsCaption(title)} />
        ) : (
          <None />
        )}
      </Block>
    </Panel>
  )
}
