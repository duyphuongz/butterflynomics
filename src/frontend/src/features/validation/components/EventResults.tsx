import { ExternalLink } from 'lucide-react'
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
import { decimal, scaleOf, validationDate } from '@/features/validation/format'
import type { Estimate, ValidationPeriod } from '@/types/validation.types'
import { IntervalBar } from './IntervalBar'

type Event = ValidationPeriod['events'][number]

const CELL = 'px-2 py-3 align-top whitespace-normal first:pl-4 last:pr-4'
const NUMBER = `${CELL} text-end tabular-nums`

function Source({ event }: { event: Event }) {
  const t = useValidationContent()
  return (
    <a
      href={event.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.sourceOf(event.title)}
      className="inline-flex w-fit items-center gap-1 rounded-sm text-xs font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
    >
      {t.source}
      <ExternalLink aria-hidden className="size-3" />
    </a>
  )
}

function Coefficient({ estimate, scale }: { estimate: Estimate; scale: number }) {
  const t = useValidationContent()
  return (
    <div className="space-y-1 tabular-nums">
      <p>
        <span className="font-medium">{decimal(estimate.value)}</span>{' '}
        <span className="text-xs text-ink-muted">
          ({t.range(decimal(estimate.low), decimal(estimate.high))})
        </span>
      </p>
      <IntervalBar estimate={estimate} scale={scale} />
    </div>
  )
}

/** Rộng từ 740px của thẻ thì là bảng, hẹp hơn thì mỗi sự kiện một khối đủ cùng thông tin. */
export function EventResults({
  events,
  caption,
}: {
  events: ValidationPeriod['events']
  caption: string
}) {
  const t = useValidationContent()
  const scale = scaleOf(events.map((e) => e.coefficient))
  const coefficientHead = (
    <>
      <Term label={`${t.coefficient} b`} hint={t.terms.coefficient} />{' '}
      <span className="inline-block whitespace-nowrap font-normal text-ink-muted">
        (<Term label={t.interval} hint={t.terms.interval} />)
      </span>
    </>
  )
  return (
    <>
      <div className="hidden @min-[740px]:block">
        <Table>
          <TableCaption className="sr-only">{caption}</TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col" className={CELL}>
                {t.event}
              </TableHead>
              <TableHead scope="col" className={CELL}>
                {t.announced}
              </TableHead>
              <TableHead scope="col" className={NUMBER}>
                {t.companies}
              </TableHead>
              <TableHead scope="col" className={NUMBER}>
                <Term label={t.spearman} hint={t.terms.spearman} />
              </TableHead>
              <TableHead scope="col" className={`${CELL} w-[38%]`}>
                {coefficientHead}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((e) => (
              <TableRow key={e.id}>
                <TableHead scope="row" className={`${CELL} h-auto font-medium`}>
                  <span className="block [overflow-wrap:anywhere]">{e.title}</span>
                  <Source event={e} />
                </TableHead>
                <TableCell className={`${CELL} tabular-nums`}>
                  {validationDate(e.announcedAt)}
                </TableCell>
                <TableCell className={NUMBER}>{e.companyCount}</TableCell>
                <TableCell className={NUMBER}>{decimal(e.spearman)}</TableCell>
                <TableCell className={CELL}>
                  <Coefficient estimate={e.coefficient} scale={scale} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={caption} className="divide-y @min-[740px]:hidden">
        {events.map((e) => (
          <li key={e.id} className="space-y-2 px-4 py-3">
            <p className="font-medium [overflow-wrap:anywhere]">{e.title}</p>
            <dl className="grid grid-cols-[repeat(3,auto)] justify-between gap-x-3">
              {[
                [t.announced, validationDate(e.announcedAt)],
                [t.companies, e.companyCount],
                [t.spearman, decimal(e.spearman)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="text-xs text-ink-muted">
                {t.coefficient} b ({t.interval})
              </p>
              <Coefficient estimate={e.coefficient} scale={scale} />
            </div>
            <Source event={e} />
          </li>
        ))}
      </ul>
    </>
  )
}
