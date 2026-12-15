import { useWorkspaceContent } from '@/features/workspace/content'
import { cn } from 'cn'
import { type ComponentProps, useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

// Bản gốc lấy ảnh đại diện từ avatar.vercel.sh: đã bỏ để ứng dụng không gửi request ra ngoài.
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusIndicator } from '@/features/workspace/components/dashboard/indicator'
import { EllipsisIcon, SendIcon, ListChecksIcon } from 'lucide-react'

type Teammate = {
  id: string
  name: string
  status: 'Online' | 'Away'
  /** Conversations currently assigned to this teammate */
  open: number
}

const INITIAL_TEAMMATES: readonly Teammate[] = [
  {
    id: 'amelia',
    name: 'Amelia Park',
    status: 'Online',
    open: 9,
  },
  {
    id: 'noah',
    name: 'Noah Ibarra',
    status: 'Online',
    open: 7,
  },
  {
    id: 'priya',
    name: 'Priya Desai',
    status: 'Away',
    open: 4,
  },
  {
    id: 'marcus',
    name: 'Marcus Chen',
    status: 'Online',
    open: 11,
  },
  {
    id: 'emily',
    name: 'Emily Johnson',
    status: 'Away',
    open: 2,
  },
]

function getInitials(name: string) {
  return name
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

export function TeamOnDuty({ className, ...props }: ComponentProps<typeof Card>) {
  const { team } = useWorkspaceContent().dashboard
  const [teammates, setTeammates] = useState<Teammate[]>(() => [...INITIAL_TEAMMATES])

  function pullNextConversation(id: string) {
    setTeammates((prev) =>
      prev.map((t) => (t.id === id ? { ...t, open: Math.max(0, t.open - 1) } : t)),
    )
  }

  return (
    <Card className={cn('shadow-none dark:ring-0', className)} {...props}>
      <CardHeader className="border-b">
        <CardTitle>{team.title}</CardTitle>
        <CardDescription>{team.description}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="flex flex-col divide-y divide-border">
          {teammates.map((t) => (
            <li className="flex items-center gap-2 p-3 first:pt-0 last:pb-0 sm:gap-3" key={t.id}>
              <Avatar className="size-8">
                <AvatarFallback>{getInitials(t.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 pr-1">
                <p className="truncate font-medium text-foreground text-sm leading-snug">
                  {t.name}
                </p>
                <p className="flex items-center gap-2 text-[10px] leading-snug">
                  <span className="flex shrink-0 items-center gap-1">
                    <StatusIndicator
                      color={t.status === 'Online' ? 'emerald' : 'amber'}
                      pulse={t.status === 'Online'}
                    />
                    {team[t.status]}
                  </span>
                  <span className="inline-flex size-1 rounded-full bg-foreground/80" />
                  <span className="tabular-nums">{team.assigned(t.open)}</span>
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label={team.actions(t.name)} size="icon-xs" variant="ghost">
                    <EllipsisIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                  <DropdownMenuLabel className="font-normal text-muted-foreground text-xs">
                    {t.name}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="gap-2">
                    <SendIcon className="size-4 opacity-70" />
                    {team.message}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="gap-2"
                    disabled={t.open === 0}
                    onSelect={() => {
                      pullNextConversation(t.id)
                    }}
                  >
                    <ListChecksIcon className="size-4 opacity-70" />
                    {team.next}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
