import { useId, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ReadError } from '@/components/common/ReadError'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { ResourceState } from '@/hooks/useResource'

type Frame = { title: ReactNode; icon?: LucideIcon; wide?: boolean }

export function OverviewCard({
  title,
  icon: Icon,
  wide,
  children,
}: Frame & { children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={wide ? 'min-w-0 lg:col-span-2' : 'min-w-0'}>
      <Card className="h-full gap-3 [--card-spacing:--spacing(4)] md:[--card-spacing:--spacing(5)]">
        <CardHeader>
          <h2 id={id} className="flex items-center gap-2 text-base font-semibold tracking-tight">
            {Icon && (
              <Icon aria-hidden className="size-[18px] shrink-0 text-primary dark:text-chart-3" />
            )}
            {title}
          </h2>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-3 [overflow-wrap:anywhere]">
          {children}
        </CardContent>
      </Card>
    </section>
  )
}

export function ListCard<T>({
  resource,
  children,
  ...frame
}: Frame & {
  resource: ResourceState<T>
  children: (data: T) => ReactNode
}) {
  return (
    <OverviewCard {...frame}>
      {resource.status === 'loading' && (
        <div aria-busy="true" className="space-y-6 py-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-5/6 bg-foreground/10" />
              <Skeleton className="h-3 w-1/2 bg-foreground/10" />
            </div>
          ))}
        </div>
      )}
      {resource.error !== undefined && <ReadError {...resource} />}
      {resource.data !== undefined && children(resource.data)}
    </OverviewCard>
  )
}
