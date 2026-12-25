import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { CardContent } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { useAdminContent } from '@/features/admin/content'
import { useGuideContent } from '@/features/admin/guide/content'
import { taskSlugs } from '@/features/admin/guide/tasks'
import { adminDate, claims, citationRate, seriesLabel } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminAi, Range, Citations } from '@/types/admin.types'
import { AdminLink } from './AdminLink'

function ratio(c: Citations) {
  const rate = citationRate(c)
  return rate === null ? '—' : rate.toFixed(1) + '% (' + c.cited + '/' + claims(c) + ')'
}

export function CitationTrend({ data, range }: { data: AdminAi; range: Range }) {
  const t = useAdminContent()
  const guide = useGuideContent()
  const lang = useLanguage()
  const [table, setTable] = useState(false)
  const hourly = range === '24h'
  const title = hourly ? t.hourly : t.daily
  const series = data.citationSeries.map((c) => ({
    ...c,
    label: seriesLabel(c.start, hourly, lang),
    rate: citationRate(c),
    text: c.cited + '/' + claims(c),
  }))
  const empty = series.every((c) => c.rate === null)
  const bottom = Math.floor(Math.min(90, ...series.map((c) => c.rate ?? 100)) / 5) * 5
  return (
    <Panel
      className="[&>[data-slot=card-header]]:flex-nowrap"
      title={title}
      note={!table && !empty ? t.dashed : undefined}
      action={
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
          <AdminLink page="adminGuideTask" id={taskSlugs.WRITE_REPORT} more>
            {guide.editGuide}
          </AdminLink>
          {!empty && (
            <Button variant="outline" size="sm" onClick={() => setTable(!table)}>
              {table ? t.chart : t.table}
            </Button>
          )}
        </div>
      }
    >
      {empty ? (
        <None />
      ) : (
        <>
          {table ? (
            <Grid
              caption={title}
              cols={[{ head: hourly ? t.hour : t.day }, { head: t.rate, end: true }]}
              rows={series.map((c) => ({ key: c.start, cells: [c.label, ratio(c)] }))}
            />
          ) : (
            <CardContent className="py-4">
              <ChartContainer
                config={{ rate: { label: t.rate, color: 'var(--chart-2)' } }}
                className="aspect-auto h-44 w-full [&_text]:fill-foreground! [&_.recharts-surface:focus-visible]:outline-solid! [&_.recharts-surface:focus-visible]:outline-2! [&_.recharts-surface:focus-visible]:outline-ring!"
              >
                <LineChart
                  accessibilityLayer
                  aria-label={title}
                  data={series}
                  margin={{ left: 0, right: 20, top: 8 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    minTickGap={14}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[bottom, 100]}
                    ticks={[bottom, 95, 100]}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                    tickFormatter={(v) => v + '%'}
                  />
                  <ReferenceLine
                    y={95}
                    stroke="var(--ink-muted)"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value, _, item) => (
                          <span className="tabular-nums">
                            {Number(value).toFixed(1)}% ({item.payload.text} {t.sentences})
                          </span>
                        )}
                      />
                    }
                  />
                  <Line
                    dataKey="rate"
                    type="linear"
                    connectNulls={false}
                    stroke="var(--color-rate)"
                    strokeWidth={2}
                    dot={{ r: 4, fill: 'var(--color-rate)', stroke: 'var(--card)', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ChartContainer>
            </CardContent>
          )}
          <div className="border-t">
            <Grid
              caption={t.versionCaption}
              cols={[
                { head: t.version },
                { head: t.when, minor: true },
                { head: t.rate, end: true },
              ]}
              rows={data.promptVersions.map((v) => {
                const from = v.from && adminDate(v.from, lang)
                const span = v.to
                  ? (from ? from + ' ' + t.to : t.until) + ' ' + adminDate(v.to, lang)
                  : t.from + ' ' + from
                return {
                  key: v.name,
                  sub: span,
                  cells: [t.steps.WRITE + ' ' + v.name, span, ratio(v)],
                }
              })}
            />
          </div>
        </>
      )}
    </Panel>
  )
}
