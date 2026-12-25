import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSiteContent } from '@/config/siteContent'

export function AdminLoading({ spans }: { spans: string[] }) {
  const { routeLoading } = useSiteContent()
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <span role="status" className="sr-only">
        {routeLoading}
      </span>
      {spans.map((span, i) => (
        <Card key={i} className={'min-w-0 gap-4 p-4 ' + span}>
          <Skeleton className="h-5 w-1/3 bg-foreground/10" />
          <Skeleton className="min-h-40 flex-1 bg-foreground/10" />
        </Card>
      ))}
    </div>
  )
}
