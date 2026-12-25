import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bad, Chip, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useAdminContent } from '@/features/admin/content'
import { claims, citationRate, duration, jobTime, runCost } from '@/features/admin/format'
import { useOverviewContent } from '@/features/workspace/content'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminAi, AdminRunRow, Range, RunFilter } from '@/types/admin.types'
import { AdminLink } from './AdminLink'

function RunResult({ row }: { row: AdminRunRow }) {
  const t = useAdminContent()
  if (row.status === 'FAILED')
    return (
      <Bad>
        <span className="text-start">
          {t.failedStep}
          {row.step && ': ' + t.steps[row.step]}
        </span>
      </Bad>
    )
  if (row.status === 'PROCESSING') return t.processing
  if (!row.citations) return '—'
  const rate = citationRate(row.citations)
  if (rate === null) return '—'
  const fraction = row.citations.cited + '/' + claims(row.citations)
  return rate < 95 ? <Bad>{fraction}</Bad> : fraction
}

function RunTable({ data }: { data: AdminAi }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { family } = useOverviewContent()
  const [expanded, setExpanded] = useState(false)
  const list = data.analyses
  if (!list.length) return <None>{data.runs.total ? t.noMatch : undefined}</None>
  return (
    <>
      <Grid
        caption={t.recentRuns}
        cols={[
          { head: t.id },
          { head: t.at, minor: true },
          { head: t.origin, minor: true },
          { head: t.family, minor: true },
          { head: t.time, end: true, minor: true },
          { head: t.citations, end: true },
          { head: t.fee, end: true },
        ]}
        rows={list.slice(0, expanded ? 20 : 8).map((row) => {
          const time = jobTime(row.createdAt, data.generatedAt, lang)
          const origin = t.origins[row.origin]
          const elapsed = duration(row.durationMs, t.seconds)
          return {
            key: row.id,
            sub: [time, origin, elapsed].join(' · '),
            cells: [
              <AdminLink page="adminAnalysis" id={row.id}>
                <Chip>{row.id}</Chip>
              </AdminLink>,
              time,
              origin,
              row.family ? family[row.family] : '—',
              elapsed,
              <RunResult row={row} />,
              <span className="whitespace-nowrap">{runCost(row)}</span>,
            ],
          }
        })}
      />
      {list.length > 8 && (
        <Button
          variant="ghost"
          className="m-1"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? t.collapse : t.expand + ' ' + list.length}
        </Button>
      )}
    </>
  )
}

export function AiRuns({
  data,
  range,
  filter,
  error,
}: {
  error: ReactNode
  data: AdminAi & { range: Range; filter: RunFilter }
  range: Range
  filter: RunFilter
}) {
  const t = useAdminContent()
  const [, setParams] = useSearchParams()
  return (
    <Panel
      id="runs"
      title={t.analyses}
      className="xl:col-span-2 [&_th:last-child]:whitespace-nowrap"
      note={
        error
          ? t.showing + ' ' + t.filters[data.filter]
          : data.analyses.length
            ? t.selectId
            : undefined
      }
      action={
        <Select
          value={filter}
          onValueChange={(value) =>
            setParams({ range, filter: value }, { preventScrollReset: true })
          }
        >
          <SelectTrigger size="sm" aria-label={t.filter}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            {Object.entries(t.filters).map(([key, value]) => (
              <SelectItem key={key} value={key}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {error}
      <div aria-busy={filter !== data.filter && !error} className="flex flex-col">
        <RunTable key={data.range + data.filter} data={data} />
      </div>
    </Panel>
  )
}
