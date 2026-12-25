import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { dayMonth } from '@/features/billing/format'
import type { Usage } from '@/types/billing.types'
import { useUsageContent } from './content'

export function UsageChart({
  days,
  onPickDay,
}: {
  days: Usage['days']
  onPickDay: (date: string) => void
}) {
  const t = useUsageContent()
  const [table, setTable] = useState(false)
  const most = days.reduce((a, b) => (b.charged > a.charged ? b : a), days[0])
  return (
    <Panel
      title={t.perDay}
      note={most?.charged ? t.most(most.charged, dayMonth(most.date)) : undefined}
      action={
        <Button variant="outline" size="sm" onClick={() => setTable(!table)}>
          {table ? t.chart : t.table}
        </Button>
      }
    >
      {table ? (
        <div className="max-h-72 overflow-y-auto">
          <Grid
            caption={t.perDay}
            cols={[{ head: t.date }, { head: t.sent, end: true }, { head: t.charged, end: true }]}
            rows={days.toReversed().map((day) => ({
              key: day.date,
              cells: [
                day.sent ? (
                  <Button
                    variant="link"
                    className="h-auto p-0"
                    aria-label={t.onlyDay(dayMonth(day.date))}
                    onClick={() => onPickDay(day.date)}
                  >
                    {dayMonth(day.date)}
                  </Button>
                ) : (
                  dayMonth(day.date)
                ),
                day.sent,
                day.charged,
              ],
            }))}
          />
        </div>
      ) : (
        <div className="p-4">
          <ChartContainer
            config={{ charged: { label: t.chargedTurns, color: 'var(--chart-2)' } }}
            className="aspect-auto h-56 w-full"
          >
            <BarChart
              aria-label={t.perDay}
              accessibilityLayer
              data={days.map((day) => ({ ...day, label: dayMonth(day.date) }))}
              margin={{ left: 0, right: 8, top: 8 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                minTickGap={24}
              />
              <YAxis axisLine={false} tickLine={false} width={28} allowDecimals={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => (
                      <span className="flex w-full justify-between gap-4">
                        {t.chargedTurns}
                        <span className="font-medium tabular-nums">{value}</span>
                      </span>
                    )}
                  />
                }
              />
              <Bar
                dataKey="charged"
                fill="var(--color-charged)"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
            </BarChart>
          </ChartContainer>
        </div>
      )}
    </Panel>
  )
}
