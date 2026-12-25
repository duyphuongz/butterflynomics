import { useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { dayMonth, dayMonthTime, fullDate } from '@/features/billing/format'
import { getHistory } from '@/features/billing/services/billingApi'
import { useResource } from '@/hooks/useResource'
import { BlockState } from '../BlockState'
import { useUsageContent } from './content'
import { UsageChart } from './UsageChart'
import { UsageLedger, type LedgerFilter } from './UsageLedger'
import { UsageSplits } from './UsageSplits'
import { UsageStats } from './UsageStats'

function Rules() {
  const t = useUsageContent()
  // Ngày của hạn mức đổi lúc 00:00 UTC; hiện theo giờ máy.
  const midnight = dayMonthTime(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').slice(-5)
  return (
    <Panel title={t.rules} note={t.rulesNote(midnight)}>
      <Grid
        caption={t.rules}
        cols={[{ head: t.action }, { head: t.turns, end: true }]}
        rows={t.rulesRows.map(([action, charge]) => ({ key: action, cells: [action, charge] }))}
      />
    </Panel>
  )
}

export function UsagePage() {
  const t = useUsageContent()
  const [params, setParams] = useSearchParams()
  const picked = params.get('cycle') ?? ''
  const usage = useResource(() => getHistory(picked || undefined), { key: picked })
  const data = usage.error === undefined ? usage.data : undefined
  const cycle = picked || data?.cycle.from
  const ledger = useRef<HTMLDivElement>(null)

  function update(changes: Partial<LedgerFilter>, replace = false) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace, preventScrollReset: true },
    )
  }

  return (
    <>
      <BlockState of={[usage]} />
      {data && (
        <div
          aria-busy={usage.refreshing}
          className={'flex flex-col gap-4' + (usage.refreshing ? ' opacity-60' : '')}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="usage-cycle" className="font-medium">
              {t.cycle}
            </label>
            <Select value={cycle} onValueChange={(value) => update({ cycle: value, day: '' })}>
              <SelectTrigger id="usage-cycle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {data.cycles.map(({ from, to }, index) => (
                  <SelectItem key={from} value={from}>
                    {dayMonth(from)} – {fullDate(to)}
                    {index === 0 && ' ' + t.current}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {data.sent === 0 ? (
            <Panel title={t.emptyTitle}>
              <None>{t.emptyCycle}</None>
            </Panel>
          ) : (
            <>
              <UsageStats data={data} current={data.cycle.from === data.cycles[0]?.from} />
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <UsageChart
                  days={data.days}
                  onPickDay={(day) => {
                    update({ day })
                    ledger.current?.scrollIntoView({ block: 'start' })
                  }}
                />
                <UsageSplits splits={data.splits} />
              </div>
            </>
          )}
        </div>
      )}
      {data?.sent !== 0 && (
        <div ref={ledger} className="scroll-mt-16">
          <UsageLedger
            cycle={cycle ?? ''}
            filter={params.get('filter') ?? 'all'}
            day={params.get('day') ?? ''}
            q={params.get('q') ?? ''}
            onChange={update}
          />
        </div>
      )}
      <Rules />
    </>
  )
}
