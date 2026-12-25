import { Fragment, useState } from 'react'
import { ArrowRight, ArrowDown, ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import type { Exposure } from '@/types/analysis.types'
import { Cites, Sentence, type References } from './Claims'

function PathRow({ row, refs }: { row: Exposure; refs: References }) {
  const { relation } = useAnalysisContent()
  return (
    <TableRow className="bg-subtle hover:bg-subtle">
      <TableCell colSpan={5} className="p-4 leading-relaxed whitespace-normal">
        <p>
          <Sentence claim={row.explanation} refs={refs} />
        </p>
        <div className="mt-3 flex flex-col items-start gap-2 @md:flex-row @md:flex-wrap @md:items-center">
          <Badge
            variant="outline"
            className="h-auto rounded-md bg-background px-2.5 py-1 text-sm whitespace-normal"
          >
            {row.path[0]?.from}
          </Badge>
          {row.path.map(({ to, relation: key, citationId }) => (
            <Fragment key={to}>
              <span className="flex items-center gap-1 text-xs text-ink-muted">
                {relation[key]}
                <Cites ids={[citationId]} refs={refs} />
                <ArrowRight aria-hidden className="hidden size-4 @md:block" />
                <ArrowDown aria-hidden className="size-4 @md:hidden" />
              </span>
              <Badge
                variant="outline"
                className="h-auto rounded-md bg-background px-2.5 py-1 text-sm whitespace-normal"
              >
                {to}
              </Badge>
            </Fragment>
          ))}
        </div>
      </TableCell>
    </TableRow>
  )
}

function Ranking({
  id,
  title,
  rows,
  refs,
}: {
  id: string
  title: string
  rows: Exposure[]
  refs: References
}) {
  const { exposure, channel, path } = useAnalysisContent()
  const { columns } = exposure
  const [open, setOpen] = useState<string[]>([])
  const [all, setAll] = useState(false)
  if (rows.length === 0) return null
  const toggle = (rowId: string) =>
    setOpen((now) => (now.includes(rowId) ? now.filter((x) => x !== rowId) : [...now, rowId]))
  return (
    <div className="space-y-1 pt-2">
      <h3 id={id} className="font-semibold">
        {title}
      </h3>
      <Table aria-labelledby={id}>
        <TableCaption className="sr-only">{title}</TableCaption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className="w-8 pl-0">
              <span className="sr-only">{columns.rank}</span>
              <span aria-hidden>#</span>
            </TableHead>
            <TableHead scope="col">{columns.name}</TableHead>
            <TableHead scope="col" className="hidden w-28 @md:table-cell">
              {columns.channel}
            </TableHead>
            <TableHead scope="col" className="w-24 @md:w-36">
              {columns.score}
            </TableHead>
            <TableHead scope="col" className="w-10 pr-0 @md:w-32">
              <span className="sr-only">{columns.path}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.slice(0, all ? undefined : 5).map((row, i) => {
            const expanded = open.includes(row.id)
            return (
              <Fragment key={row.id}>
                <TableRow>
                  <TableCell className="pl-0 text-ink-muted tabular-nums">{i + 1}</TableCell>
                  <TableCell className="whitespace-normal">
                    <span className="font-medium">{row.name}</span>
                    {row.ticker && (
                      <span className="ml-1.5 text-xs text-ink-muted">{row.ticker}</span>
                    )}
                    <span className="block text-xs text-ink-muted @md:hidden">
                      {channel[row.channel]}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-ink-muted @md:table-cell">
                    {channel[row.channel]}
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2 tabular-nums">
                      {row.score.toFixed(2)}
                      <span
                        aria-hidden
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${row.score * 100}%` }}
                        />
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="pr-0 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={expanded}
                      aria-label={[expanded ? path.hide : path.show, row.name].join(' — ')}
                      onClick={() => toggle(row.id)}
                    >
                      <span className="hidden @md:inline">{expanded ? path.hide : path.show}</span>
                      <ChevronDown aria-hidden className={expanded ? 'rotate-180' : ''} />
                    </Button>
                  </TableCell>
                </TableRow>
                {expanded && <PathRow row={row} refs={refs} />}
              </Fragment>
            )
          })}
        </TableBody>
      </Table>
      {rows.length > 5 && (
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? exposure.showLess : exposure.showAll(rows.length)}
        </Button>
      )}
    </div>
  )
}

export function ExposureGroups({
  id,
  rows,
  refs,
  hint,
}: {
  id: string
  rows: Exposure[]
  refs: References
  hint: boolean
}) {
  const { exposure } = useAnalysisContent()
  if (!rows.length) return <p className="text-ink-muted">{exposure.empty}</p>
  return (
    <>
      {hint && (
        <p className="max-w-[72ch] text-sm leading-relaxed text-ink-muted">{exposure.hint}</p>
      )}
      <Ranking
        id={id + '-industry'}
        title={exposure.industries}
        rows={rows.filter((row) => row.kind === 'INDUSTRY')}
        refs={refs}
      />
      <Ranking
        id={id + '-company'}
        title={exposure.companies}
        rows={rows.filter((row) => row.kind === 'COMPANY')}
        refs={refs}
      />
    </>
  )
}
