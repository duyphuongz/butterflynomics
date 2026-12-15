import { useWorkspaceContent } from '@/features/workspace/content'
import { cn } from 'cn'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Delta, DeltaIcon, DeltaValue } from '@/features/workspace/components/dashboard/delta'

type Stat = {
  label: string
  value: string
  delta: number
  footnote: string
  /** When true, a negative delta is treated as favorable (e.g. queue depth, reply time). */
  lowerIsBetter: boolean
}

export function DashboardStats() {
  const { stats: labels } = useWorkspaceContent().dashboard
  const stats: readonly Stat[] = [
    {
      label: labels.queue,
      value: '38',
      delta: -12.4,
      footnote: labels.yesterday,
      lowerIsBetter: true,
    },
    {
      label: labels.active,
      value: '126',
      delta: 5.2,
      footnote: labels.lastWeek,
      lowerIsBetter: false,
    },
    {
      label: labels.median,
      value: '4.1' + labels.minutes,
      delta: -8.0,
      footnote: labels.lastWeek,
      lowerIsBetter: true,
    },
    {
      label: labels.satisfaction,
      value: '94%',
      delta: 1.1,
      footnote: labels.lastMonth,
      lowerIsBetter: false,
    },
  ]
  return (
    <>
      {stats.map((s) => (
        <Card className={cn('shadow-none dark:ring-0')} key={s.label}>
          <CardHeader>
            <CardTitle className="font-normal text-muted-foreground text-xs">{s.label}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="font-semibold text-2xl tabular-nums">{s.value}</p>
            <div className="flex items-center gap-1 text-xs">
              <Delta value={s.delta}>
                <DeltaIcon />
                <DeltaValue />
              </Delta>
              <span className="text-muted-foreground">{s.footnote}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  )
}
