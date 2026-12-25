import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { ShareBars } from '@/components/common/Metrics'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { useAdminContent } from '@/features/admin/content'
import { seriesLabel, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminMetrics, Range } from '@/types/admin.types'
import { AdminLink } from './AdminLink'

const kinds = ['systemUsd', 'userUsd'] as const
function CostChart({
  series,
}: {
  series: (AdminMetrics['costSeries'][number] & { label: string })[]
}) {
  const t = useAdminContent()
  const config = {
    systemUsd: { label: t.system, color: 'var(--chart-2)' },
    userUsd: { label: t.user, color: 'var(--chart-4)' },
  }
  return (
    <>
      <ul className="flex flex-wrap gap-4 text-xs">
        {kinds.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2.5 rounded-xs"
              style={{ background: config[k].color }}
            />
            {config[k].label}
          </li>
        ))}
      </ul>
      <ChartContainer
        config={config}
        className="aspect-auto h-52 w-full [&_text]:fill-foreground! [&_.recharts-surface:focus-visible]:outline-solid! [&_.recharts-surface:focus-visible]:outline-2! [&_.recharts-surface:focus-visible]:outline-ring!"
      >
        <AreaChart
          accessibilityLayer
          aria-label={t.series}
          data={series}
          margin={{ left: 0, right: 20, top: 4 }}
        >
          <defs>
            {kinds.map((k) => (
              <linearGradient key={k} id={'fill-' + k} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={config[k].color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={config[k].color} stopOpacity={0.05} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis axisLine={false} tickLine={false} width={44} tickFormatter={usd} tickCount={4} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => (
                  <span className="flex w-full justify-between gap-4">
                    {config[name as keyof typeof config].label}
                    <span className="font-medium tabular-nums">{usd(Number(value))}</span>
                  </span>
                )}
              />
            }
          />
          {kinds.map((k) => (
            <Area
              key={k}
              dataKey={k}
              stackId="cost"
              type="linear"
              stroke={config[k].color}
              strokeWidth={2}
              fill={'url(#fill-' + k + ')'}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ChartContainer>
    </>
  )
}

export function Spending({ data, range }: { data: AdminMetrics; range: Range }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const [table, setTable] = useState(false)
  const hourly = range === '24h'
  const period = t.ranges[range]
  const series = data.costSeries.map((row) => ({
    ...row,
    label: seriesLabel(row.start, hourly, lang),
  }))
  const empty = !data.costUsd && data.quality.averageCostUsd === null
  return (
    <Card className="min-w-0 md:col-span-2 xl:col-span-3">
      <CardHeader className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm text-ink-muted">
            {t.cost} {period}
          </h2>
          <p className="font-mono text-2xl font-medium tabular-nums">{usd(data.costUsd)}</p>
          {data.previous && (
            <p className="text-sm text-ink-muted">
              {t.previous(period)}: {usd(data.previous.costUsd)}
            </p>
          )}
        </div>
        {!empty && (
          <div className="flex flex-col items-end gap-2 text-end">
            <Button variant="outline" size="sm" onClick={() => setTable(!table)}>
              {table ? t.chart : t.table}
            </Button>
            <AdminLink page="adminAi" more suffix={'?range=' + range + '#cost'}>
              {t.byStep}
            </AdminLink>
          </div>
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {empty ? (
          <None>{t.noCalls(period)}</None>
        ) : table ? (
          <Grid
            caption={t.series}
            cols={[
              { head: hourly ? t.hour : t.day },
              { head: t.system, end: true },
              { head: t.user, end: true },
              { head: t.total, end: true },
            ]}
            rows={series.map((r) => ({
              key: r.start,
              cells: [r.label, usd(r.systemUsd), usd(r.userUsd), usd(r.systemUsd + r.userUsd)],
            }))}
          />
        ) : (
          <CostChart series={series} />
        )}
      </CardContent>
    </Card>
  )
}

export function Budget({ data }: { data: AdminMetrics }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { month, spentUsd, limitUsd } = data.budget
  const [year, m] = month.split('-').map(Number)
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const elapsed = Math.round((100 * new Date(data.generatedAt).getUTCDate()) / days)
  const spent = limitUsd ? Math.round((100 * spentUsd) / limitUsd) : null
  const label =
    lang === 'vi'
      ? m
      : new Date(month + '-01').toLocaleString(lang, { month: 'long', timeZone: 'UTC' })
  return (
    <Card className="min-w-0 gap-0 pb-0 md:col-span-2 xl:col-span-1">
      <CardHeader className="border-b">
        <h2 className="text-sm text-ink-muted">
          {t.budget} {label}
        </h2>
        <p className="font-mono text-2xl font-medium tabular-nums">{usd(spentUsd)}</p>
        <p className="text-sm text-ink-muted">
          {limitUsd === null ? t.noBudget : t.of + ' ' + usd(limitUsd)}
        </p>
      </CardHeader>
      {spent !== null && (
        <ShareBars
          label={t.pace}
          rows={[
            { label: t.spent, value: spent, text: spent + '%' },
            { label: t.elapsed, value: elapsed, text: elapsed + '%' },
          ]}
        />
      )}
      <p className="mt-auto border-t px-4 py-3">
        <AdminLink page="adminCosts" suffix={'?month=' + month}>
          {t.monthCost}
        </AdminLink>
      </p>
    </Card>
  )
}
