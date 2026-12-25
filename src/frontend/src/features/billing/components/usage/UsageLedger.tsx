import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { analysisPath } from '@/config/appConfig'
import { dayMonth, dayMonthTime } from '@/features/billing/format'
import { exportUsage, getHistoryEntries } from '@/features/billing/services/billingApi'
import { useResource } from '@/hooks/useResource'
import { getLanguage } from '@/hooks/useLanguage'
import type { UsageEntry } from '@/types/billing.types'
import { BlockState } from '../BlockState'
import { Charge } from '../RecentUsage'
import { useUsageContent } from './content'
import { useUsageNames } from './names'

const FILTERS = ['all', 'charged', 'refunded', 'none'] as const
const PAGE = 20
const SEARCH_DELAY_MS = 350

function Search({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const t = useUsageContent()
  // null: không gõ dở, hiện đúng giá trị trên URL.
  const [typed, setTyped] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <Input
      aria-label={t.search}
      placeholder={t.search}
      className="w-full @md:ml-auto @md:w-56"
      value={typed ?? value}
      onChange={(event) => {
        const next = event.target.value
        setTyped(next)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => onSearch(next), SEARCH_DELAY_MS)
      }}
      onBlur={() => {
        window.clearTimeout(timer.current)
        if (typed !== null && typed !== value) onSearch(typed)
        setTyped(null)
      }}
    />
  )
}

function Reason({ entry }: { entry: UsageEntry }) {
  const t = useUsageContent()
  const names = useUsageNames()
  const back = entry.events.find((event) => event.amount === 1)
  const facts = [
    t.code(entry.id),
    entry.family && names('FAMILY', entry.family),
    back && t.refundTimes(dayMonthTime(entry.at), dayMonthTime(back.at)),
  ].filter(Boolean)
  return (
    <div className="space-y-1">
      <p>{t.reasons[entry.outcome ?? 'PROCESSING']}</p>
      <p className="text-xs text-ink-muted">{facts.join(' · ')}</p>
      {entry.analysisId && (
        <Link
          className="text-(--link) underline dark:text-chart-3"
          to={analysisPath(entry.analysisId)}
        >
          {t.report}
        </Link>
      )}
    </div>
  )
}

export type LedgerFilter = { cycle: string; filter: string; day: string; q: string }

export function UsageLedger({
  cycle,
  filter,
  day,
  q,
  onChange,
}: LedgerFilter & { onChange: (changes: Partial<LedgerFilter>, replace?: boolean) => void }) {
  const t = useUsageContent()
  const names = useUsageNames()
  const query = [cycle, filter, day, q].join('|')
  // Đổi bộ lọc thì quay về trang đầu và đóng dòng đang mở.
  const [view, setView] = useState({ query, limit: PAGE, open: '' })
  const { limit, open } = view.query === query ? view : { limit: PAGE, open: '' }
  const [exportError, setExportError] = useState(false)
  const entries = useResource(() => getHistoryEntries({ cycle, filter, day, q, limit }), {
    key: `${query}|${limit}`,
  })
  const items = entries.error === undefined ? entries.data?.items : undefined

  async function download() {
    setExportError(false)
    try {
      const blob = await exportUsage({ cycle, filter, day, q, lang: getLanguage() })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${getLanguage() === 'vi' ? 'luot-dung' : 'usage'}-${cycle}.csv`
      link.click()
      URL.revokeObjectURL(link.href)
    } catch {
      setExportError(true)
    }
  }

  return (
    <Panel
      title={t.ledger}
      note={t.ledgerNote}
      action={
        <Button
          variant="outline"
          size="sm"
          disabled={!items?.length}
          onClick={() => void download()}
        >
          <Download aria-hidden />
          {t.download}
        </Button>
      }
    >
      <div className="@container">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <div role="group" aria-label={t.filter} className="flex flex-wrap gap-1">
            {FILTERS.map((key) => (
              <Button
                key={key}
                size="sm"
                variant={filter === key ? 'secondary' : 'ghost'}
                aria-pressed={filter === key}
                onClick={() => onChange({ filter: key === 'all' ? '' : key })}
              >
                {t.filters[key]}
              </Button>
            ))}
          </div>
          {day && (
            <Button size="sm" variant="outline" onClick={() => onChange({ day: '' })}>
              {t.clearDay(dayMonth(day))}
            </Button>
          )}
          <Search value={q} onSearch={(value) => onChange({ q: value.trim() }, true)} />
        </div>
      </div>
      {exportError && (
        <p role="alert" className="px-4 pb-3">
          <Bad>{t.exportError}</Bad>
        </p>
      )}
      <BlockState of={[entries]} />
      {items && (
        <div aria-busy={entries.refreshing} className={entries.refreshing ? 'opacity-60' : ''}>
          <div className="border-t">
            {items.length === 0 ? (
              <None>{t.empty}</None>
            ) : (
              <Grid
                caption={t.ledger}
                cols={[
                  { head: t.article },
                  { head: t.origin, minor: true },
                  { head: t.outcome, minor: true },
                  { head: t.turns, end: true },
                  { head: t.remaining, end: true, minor: true },
                ]}
                rows={items.map((entry) => {
                  const origin = names('ORIGIN', entry.origin)
                  const outcome = names('OUTCOME', entry.outcome ?? 'PROCESSING')
                  return {
                    key: entry.id,
                    sub: [origin, outcome, t.remainingShort(entry.remaining)].join(' · '),
                    cells: [
                      <button
                        type="button"
                        aria-expanded={open === entry.id}
                        className="rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={() =>
                          setView({ query, limit, open: open === entry.id ? '' : entry.id })
                        }
                      >
                        {entry.title}
                        <span className="block text-xs text-ink-muted">
                          {dayMonthTime(entry.at)}
                        </span>
                      </button>,
                      origin,
                      outcome,
                      <Charge entry={entry} />,
                      entry.remaining,
                    ],
                    detail: open === entry.id ? <Reason entry={entry} /> : undefined,
                  }
                })}
              />
            )}
          </div>
          <div className="flex min-h-14 items-center justify-between gap-3 border-t px-4 py-3">
            <p role="status" className="text-ink-muted">
              {t.shown(items.length)}
            </p>
            {entries.data?.nextBefore && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setView({ query, limit: limit + PAGE, open })}
              >
                {t.more}
              </Button>
            )}
          </div>
        </div>
      )}
    </Panel>
  )
}
