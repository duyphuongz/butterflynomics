import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { CardContent } from '@/components/ui/card'
import { ChartContainer, ChartTooltip } from '@/components/ui/chart'
import { useLedgerContent } from '@/features/ledger/content'
import { fraction, percent } from '@/features/ledger/format'
import type { LedgerSummary } from '@/types/ledger.types'
import { shortDate } from '@/utils/workspaceTime'

/** Hai đường khác cả màu lẫn nét; mốc 50% là nét chấm mảnh. Chú thích dùng đúng các nét này. */
const LINES = {
  system: { color: 'var(--chart-2)', dash: undefined, width: 2.5 },
  baseline: { color: 'var(--foreground)', dash: '8 5', width: 2 },
  half: { color: 'var(--ink-muted)', dash: '2 4', width: 1.5 },
}

type Row = LedgerSummary['timeline'][number] & {
  label: string
  systemPct: number
  baselinePct: number
}

function Swatch({ color, dash, width }: (typeof LINES)[keyof typeof LINES]) {
  return (
    <svg aria-hidden width="28" height="8" className="shrink-0">
      <line
        x1="0"
        y1="4"
        x2="28"
        y2="4"
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dash}
      />
    </svg>
  )
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  const t = useLedgerContent()
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="space-y-1 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">
        {row.label} · {t.eventTotal(row.events)}
      </p>
      {(
        [
          [t.system, LINES.system, row.system],
          [t.baseline, LINES.baseline, row.baseline],
        ] as const
      ).map(([label, line, count]) => (
        <p key={label} className="flex items-center gap-1.5 tabular-nums">
          <Swatch {...line} />
          {label}: {fraction(count)} · {percent(count)}%
        </p>
      ))}
    </div>
  )
}

export function LedgerTrend({ timeline }: { timeline: LedgerSummary['timeline'] }) {
  const t = useLedgerContent()
  const [table, setTable] = useState(false)
  const rows: Row[] = timeline.map((point) => ({
    ...point,
    label: shortDate(point.date).slice(0, 5),
    systemPct: percent(point.system),
    baselinePct: percent(point.baseline),
  }))
  return (
    <Panel
      className="[&>[data-slot=card-header]]:flex-nowrap"
      title={t.chart}
      action={
        <Button variant="outline" size="sm" onClick={() => setTable(!table)}>
          {table ? t.showChart : t.table}
        </Button>
      }
    >
      {table ? (
        <Grid
          caption={t.chart}
          cols={[
            { head: t.date },
            { head: t.events, end: true },
            { head: t.system, end: true },
            { head: t.baseline, end: true },
          ]}
          rows={rows.map((r) => ({
            key: r.date,
            cells: [
              r.label,
              r.events,
              `${fraction(r.system)} · ${r.systemPct}%`,
              `${fraction(r.baseline)} · ${r.baselinePct}%`,
            ],
          }))}
        />
      ) : (
        <CardContent className="py-4">
          <ChartContainer
            config={{ systemPct: { label: t.system }, baselinePct: { label: t.baseline } }}
            className="aspect-auto h-64 w-full [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-solid [&_.recharts-surface:focus-visible]:outline-ring"
          >
            <LineChart
              accessibilityLayer
              aria-label={t.chart}
              data={rows}
              margin={{ left: 0, right: 20, top: 8 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                minTickGap={16}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={(v) => `${v}%`}
              />
              <ReferenceLine
                y={50}
                stroke={LINES.half.color}
                strokeWidth={LINES.half.width}
                strokeDasharray={LINES.half.dash}
              />
              <ChartTooltip content={<TrendTooltip />} />
              {(['system', 'baseline'] as const).map((key) => (
                <Line
                  key={key}
                  dataKey={`${key}Pct`}
                  stroke={LINES[key].color}
                  strokeWidth={LINES[key].width}
                  strokeDasharray={LINES[key].dash}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ChartContainer>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {(
              [
                ['system', t.system],
                ['baseline', t.baseline],
                ['half', t.half],
              ] as const
            ).map(([key, label]) => (
              <li key={key} className="flex items-center gap-2">
                <Swatch {...LINES[key]} />
                {label}
              </li>
            ))}
          </ul>
        </CardContent>
      )}
    </Panel>
  )
}
