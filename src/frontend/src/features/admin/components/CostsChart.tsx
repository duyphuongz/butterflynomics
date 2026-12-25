import { useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { costAxisTicks, costForecast } from '@/features/admin/forecast'
import { usd } from '@/features/admin/format'
import type { AdminCosts } from '@/types/admin.types'
import type { CostsCopy } from './CostsTypes'

export function CostsChart({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  const [table, setTable] = useState(false)
  const { day, end, rate, rest } = costForecast(data.days, data.asOf)
  const limit = data.budget ? data.budget.monthlyUsd + data.budget.extraUsd : null
  const series = Array.from({ length: end }, (_, i) => ({
    label: `${i + 1}/${Number(data.month.slice(5))}`,
    cost: data.days[i]?.costUsd,
    actual: i < day ? data.days.slice(0, i + 1).reduce((sum, d) => sum + d.costUsd, 0) : null,
    forecast:
      rate === null || i < day - 1
        ? null
        : i === day - 1
          ? data.spentUsd
          : data.spentUsd + rest + (i + 1 - day) * rate,
  }))
  const chart = {
    actual: { label: t.spent, color: 'var(--chart-2)' },
    forecast: { label: t.forecast, color: 'var(--chart-2)' },
  }
  const ticks = costAxisTicks(Math.max(limit ?? 0, data.forecastUsd ?? 0, data.spentUsd))
  const max = ticks[3]
  const labels = [...new Set([0, Math.floor((day - 1) / 2), day - 1, end - 1])]
    .sort((a, b) => a - b)
    .map((i) => series[i].label)
  return (
    <Panel
      title={t.cumulative}
      note={
        limit === null ? undefined : (
          <span className="block @max-[512px]:max-w-36">{t.horizontalBudget(usd(limit))}</span>
        )
      }
      action={
        <Button size="sm" variant="outline" onClick={() => setTable(!table)}>
          {table ? t.chart : t.table}
        </Button>
      }
    >
      {table ? (
        <div className="max-h-80 overflow-y-auto">
          <Grid
            caption={t.cumulative}
            cols={[{ head: t.day }, { head: t.daily, end: true }, { head: t.total, end: true }]}
            rows={series.map((d) => ({
              key: d.label,
              cells: [
                d.label,
                d.cost === undefined ? t.forecast : usd(d.cost),
                d.actual === null && d.forecast === null ? '—' : usd(d.actual ?? d.forecast ?? 0),
              ],
            }))}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          <ul className="flex flex-wrap gap-4 text-xs">
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 bg-(--chart-2)" />
              {t.spent}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="w-4 border-t-2 border-dashed border-(--chart-2)" />
              {rate === null ? t.insufficient : t.forecast}
            </li>
          </ul>
          <ChartContainer
            config={chart}
            className="aspect-auto h-60 w-full [&_.recharts-surface:focus-visible]:outline-solid! [&_.recharts-surface:focus-visible]:outline-2! [&_.recharts-surface:focus-visible]:outline-ring!"
          >
            <ComposedChart
              aria-label={t.cumulative}
              accessibilityLayer
              data={series}
              margin={{ left: 0, right: 20, top: 8 }}
            >
              <defs>
                <linearGradient id="cost-fill-actual" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                ticks={labels}
                interval="preserveStartEnd"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                width={44}
                tickLine={false}
                axisLine={false}
                domain={[0, max]}
                ticks={ticks}
                tickFormatter={(v: number) => `$${Number(v.toFixed(1))}`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => (
                      <span className="flex w-full justify-between gap-4">
                        {chart[name as keyof typeof chart]?.label}
                        <span className="font-medium tabular-nums">{usd(Number(value))}</span>
                      </span>
                    )}
                  />
                }
              />
              {limit !== null && (
                <ReferenceLine y={limit} stroke="var(--ink-muted)" strokeWidth={1.5} />
              )}
              <Area
                dataKey="actual"
                type="linear"
                stroke="var(--chart-2)"
                strokeWidth={2}
                fill="url(#cost-fill-actual)"
                isAnimationActive={false}
              />
              <Line
                dataKey="forecast"
                type="linear"
                stroke="var(--chart-2)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ChartContainer>
        </div>
      )}
    </Panel>
  )
}
