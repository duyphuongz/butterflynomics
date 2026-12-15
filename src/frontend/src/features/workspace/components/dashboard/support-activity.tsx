import { useWorkspaceContent } from '@/features/workspace/content'
import { cn } from 'cn'
import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheckIcon, LayersIcon, WandIcon, UsersRoundIcon, ArrowRightIcon } from 'lucide-react'

export function SupportActivity({ className, ...props }: ComponentProps<typeof Card>) {
  const { activity } = useWorkspaceContent().dashboard
  const items = [
    {
      title: activity.warning,
      time: activity.minutesAgo(12),
      icon: <ShieldCheckIcon />,
    },
    {
      title: activity.escalated,
      time: activity.minutesAgo(28),
      icon: <LayersIcon />,
    },
    {
      title: activity.macro,
      time: activity.hoursAgo(1),
      icon: <WandIcon />,
    },
    {
      title: activity.segment,
      time: activity.hoursAgo(3),
      icon: <UsersRoundIcon />,
    },
  ] as const
  return (
    <Card className={cn('gap-0 shadow-none dark:ring-0', className)} {...props}>
      <CardHeader className="border-b">
        <CardTitle>{activity.title}</CardTitle>
        <CardDescription>{activity.description}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <ul className="flex flex-col divide-y divide-border">
          {items.map((item) => (
            <li className="flex h-18 items-center gap-3 px-3" key={item.title}>
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center [&_svg]:size-4"
              >
                {item.icon}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="line-clamp-2 text-pretty text-foreground text-xs leading-snug">
                  {item.title}
                </p>
                <p className="text-muted-foreground text-xs tabular-nums">{item.time}</p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
      <div className="flex items-center justify-center">
        <Button asChild size="sm" variant="ghost">
          <a href="/#">
            {activity.all}
            <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
          </a>
        </Button>
      </div>
    </Card>
  )
}
