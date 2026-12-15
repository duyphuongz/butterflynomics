import { useId, type ReactNode } from 'react'
import { AlertCircle, RotateCw, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useOverviewContent } from '@/features/workspace/content'
import type { ResourceState } from '@/hooks/useResource'
import { errorCode, NETWORK } from '@/services/api/errors'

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

export function ReadError({ error, reload }: Pick<ResourceState<unknown>, 'error' | 'reload'>) {
  const copy = useOverviewContent()
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-sm dark:text-destructive">
      <AlertCircle aria-hidden className="size-4 shrink-0" />
      <span className="min-w-32 flex-1">
        {errorCode(error) === NETWORK ? copy.errors.network : copy.errors.server}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="dark:text-foreground"
        onClick={reload}
      >
        <RotateCw aria-hidden />
        {copy.retry}
      </Button>
    </div>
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
