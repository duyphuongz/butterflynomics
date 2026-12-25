import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { Bad } from './Feedback'

export function SaveBar({
  count,
  errors,
  onReset,
  onReview,
}: {
  count: number
  errors: number
  onReset: () => void
  onReview: () => void
}) {
  const { edit } = useSiteContent()
  if (count <= 0) return null
  return (
    <div className="sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-popover px-4 py-3 shadow-lg ring-1 ring-foreground/15">
      <p role="status" className="font-medium">
        {errors ? <Bad>{edit.invalid(errors)}</Bad> : edit.unsaved(count)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={onReset}>
          {edit.reset}
        </Button>
        <Button type="button" disabled={errors > 0} onClick={onReview}>
          {edit.reviewSave}
        </Button>
      </div>
    </div>
  )
}
