import { useWorkspaceContent } from '@/features/workspace/content'
import { cn } from 'cn'
import type { ComponentProps } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { MailIcon, MessageCircleIcon, ArrowRightIcon } from 'lucide-react'

type RecentCopy = ReturnType<typeof useWorkspaceContent>['dashboard']['recent']

type Conversation = {
  customer: string
  subject: keyof RecentCopy['subjects']
  channel: 'email' | 'chat'
  waitMinutes: number
  state: 'waiting' | 'open' | 'snoozed'
}

const rows: Conversation[] = [
  {
    customer: 'Northwind Labs',
    subject: 'billing',
    channel: 'email',
    waitMinutes: 6,
    state: 'waiting',
  },
  {
    customer: 'Blue River Co.',
    subject: 'shipment',
    channel: 'chat',
    waitMinutes: 1,
    state: 'open',
  },
  {
    customer: 'Oak Street Studio',
    subject: 'api',
    channel: 'email',
    waitMinutes: 58,
    state: 'snoozed',
  },
  {
    customer: 'Harbor Freight LLC',
    subject: 'sso',
    channel: 'chat',
    waitMinutes: 3,
    state: 'open',
  },
]

function formatWaitTime(minutes: number, recent: RecentCopy): string {
  if (minutes <= 0) return recent.justNow
  if (minutes < 55) return recent.minutes(minutes)
  if (minutes < 60) return recent.almostHour
  if (minutes < 75) return recent.aboutHour
  if (minutes < 120) return recent.overHour
  return recent.hours(Math.round(minutes / 60))
}

function statusVariant(state: Conversation['state']): ComponentProps<typeof Badge>['variant'] {
  if (state === 'waiting') {
    return 'destructive'
  }
  if (state === 'snoozed') {
    return 'outline'
  }
  return 'secondary'
}

function channelIcon(channel: Conversation['channel']) {
  if (channel === 'email') {
    return <MailIcon className="size-3.5 shrink-0" />
  }
  return <MessageCircleIcon className="size-3.5 shrink-0" />
}

export function RecentConversations({ className, ...props }: ComponentProps<typeof Card>) {
  const { recent } = useWorkspaceContent().dashboard
  return (
    <Card className={cn('gap-0 shadow-none md:col-span-2 dark:ring-0', className)} {...props}>
      <CardHeader className="border-b">
        <CardTitle>{recent.title}</CardTitle>
        <CardDescription>{recent.description}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <caption className="sr-only">{recent.title}</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col" className="pl-6">
                {recent.customer}
              </TableHead>
              <TableHead scope="col" className="hidden sm:table-cell">
                {recent.topic}
              </TableHead>
              <TableHead scope="col">{recent.channel}</TableHead>
              <TableHead scope="col" className="text-right">
                {recent.wait}
              </TableHead>
              <TableHead scope="col" className="pr-6 text-right">
                {recent.status}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              return (
                <TableRow className="h-14 hover:bg-transparent" key={`${r.customer}-${r.subject}`}>
                  <TableCell className="max-w-36 truncate pl-6 font-medium">{r.customer}</TableCell>
                  <TableCell className="hidden max-w-32 sm:table-cell">
                    <span className="line-clamp-1 text-muted-foreground text-sm">
                      {recent.subjects[r.subject]}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 font-medium text-sm">
                      {channelIcon(r.channel)}
                      {recent.channels[r.channel]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm">
                    {formatWaitTime(r.waitMinutes, recent)}
                  </TableCell>
                  <TableCell className="pr-6 text-right">
                    <Badge variant={statusVariant(r.state)}>{recent.states[r.state]}</Badge>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <div className="flex justify-center border-t py-3">
          <Button asChild size="sm" variant="ghost">
            <a href="#/inbox">
              {recent.all}
              <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
