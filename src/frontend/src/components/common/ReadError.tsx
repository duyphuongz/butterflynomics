import { AlertCircle, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import type { ResourceState } from '@/hooks/useResource'
import { errorCode, NETWORK } from '@/services/api/errors'

export function ReadError({ error, reload }: Pick<ResourceState<unknown>, 'error' | 'reload'>) {
  const copy = useSiteContent()
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-sm dark:text-destructive">
      <AlertCircle aria-hidden className="size-4 shrink-0" />
      <span className="min-w-32 flex-1">
        {errorCode(error) === NETWORK ? copy.errors.network : copy.errors.server}
      </span>
      <Button type="button" variant="outline" size="sm" onClick={reload}>
        <RotateCw aria-hidden />
        {copy.retry}
      </Button>
    </div>
  )
}
