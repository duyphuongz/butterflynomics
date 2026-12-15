import { useWorkspaceContent } from '@/features/workspace/content'
import { cn } from 'cn'
import type { ComponentProps } from 'react'
import { CartesianGrid, LabelList, Line, LineChart, XAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Delta, DeltaIcon, DeltaValue } from '@/features/workspace/components/dashboard/delta'

const dailyMinutes = [5.4, 4.9, 5.2, 4.7, 4.5, 5.0, 4.1]

const firstMinutes = dailyMinutes[0] ?? 0
const lastMinutes = dailyMinutes.at(-1) ?? firstMinutes

/** Positive when median first reply faster Mon → Sun. */
const replyImprovementPct =
  firstMinutes > 0 ? ((firstMinutes - lastMinutes) / firstMinutes) * 100 : 0

export function FirstReplyTimeChart({ className, ...props }: ComponentProps<typeof Card>) {
  const { reply, stats } = useWorkspaceContent().dashboard
  const chartConfig = {
    minutes: {
      label: reply.minutes,
      color: 'var(--chart-2)',
    },
  } satisfies ChartConfig
  return (
    <Card className={cn('shadow-none md:col-span-2 dark:ring-0', className)} {...props}>
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>{stats.median}</CardTitle>
          <Delta value={replyImprovementPct} variant="badge">
            <DeltaIcon variant="trend" />
            <DeltaValue />
          </Delta>
        </div>
        <CardDescription>{reply.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer className="aspect-video w-full" config={chartConfig}>
          <LineChart
            aria-label={stats.median}
            accessibilityLayer
            data={dailyMinutes.map((minutes, index) => ({ day: reply.weekdays[index], minutes }))}
            margin={{ top: 24, left: 20, right: 12, bottom: 8 }}
          >
            <CartesianGrid className="stroke-border" vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="day"
              interval={0}
              tickFormatter={(value) => String(value).slice(0, 3)}
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip content={<ChartTooltipContent indicator="line" />} cursor={false} />
            <Line
              activeDot={{ r: 6 }}
              dataKey="minutes"
              dot={{ fill: 'var(--color-minutes)' }}
              stroke="var(--color-minutes)"
              strokeWidth={2}
              type="natural"
            >
              <LabelList
                className="fill-foreground"
                dataKey="minutes"
                fontSize={12}
                formatter={(label) => {
                  const n = Number(label)
                  return Number.isFinite(n)
                    ? `${n.toFixed(1)}${reply.abbreviation}`
                    : String(label ?? '')
                }}
                offset={12}
                position="top"
              />
            </Line>
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
