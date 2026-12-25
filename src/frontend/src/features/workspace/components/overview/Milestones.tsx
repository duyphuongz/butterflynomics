import { CalendarDays } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useOverviewContent } from '@/features/workspace/content'
import { getUpcomingMilestones } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import { calendarDaysUntil, shortDate } from '@/utils/workspaceTime'
import { AnalysisLink } from './AnalysisLink'
import { ListCard } from './OverviewCard'

export function Milestones() {
  const copy = useOverviewContent()
  const milestones = useResource(() => getUpcomingMilestones(5))
  return (
    <ListCard resource={milestones} title={copy.milestones} icon={CalendarDays}>
      {(items) =>
        items.length === 0 ? (
          <p className="text-ink-muted">{copy.emptyMilestones}</p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => {
              const days = calendarDaysUntil(item.date)
              return (
                <li key={item.id} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <time className="font-medium tabular-nums" dateTime={item.date}>
                      {shortDate(item.date)}
                    </time>
                    <span className="text-ink-muted">
                      {days <= 0 ? copy.today : days === 1 ? copy.tomorrow : copy.daysLeft(days)}
                    </span>
                    <Badge variant="outline" className="ml-auto">
                      {copy.kind[item.kind]}
                    </Badge>
                  </div>
                  <p>{item.description}</p>
                  <AnalysisLink
                    id={item.analysisId}
                    title={item.analysisTitle}
                    className="text-xs leading-4 text-ink-muted"
                  />
                </li>
              )
            })}
          </ul>
        )
      }
    </ListCard>
  )
}
