// Thẻ "tin mới" ở chân thanh bên, nguyên bản từ template. Chỉ hiện ở chế độ mock.
import { cn } from 'cn'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { XIcon } from 'lucide-react'

import { useWorkspaceContent } from '@/features/workspace/content'

export function LatestChange() {
  const {
    mock: { latestChange },
  } = useWorkspaceContent()
  const [isOpen, setIsOpen] = useState(true)

  if (!isOpen) {
    return null
  }

  return (
    <div
      className={cn(
        'rounded-lg group/latest-change size-full min-h-27 justify-center border bg-background',
        'relative flex size-full flex-col gap-1 overflow-hidden px-4 pt-3 pb-1 *:text-nowrap',
        'transition-opacity group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0',
      )}
    >
      <span className="font-light font-mono text-[10px] text-muted-foreground">
        {latestChange.badge}
      </span>
      <p className="font-heading font-medium text-xs">{latestChange.title}</p>
      <span className="text-[10px] text-muted-foreground">{latestChange.description}</span>
      <Button asChild className="w-max px-0 font-light text-xs" size="sm" variant="link">
        <a href="#">{latestChange.readMore}</a>
      </Button>
      <Button
        className="absolute top-2 right-2 z-10 size-6 rounded-full opacity-0 transition-opacity group-hover/latest-change:opacity-100"
        aria-label={latestChange.dismiss}
        onClick={() => setIsOpen(false)}
        size="icon-sm"
        variant="ghost"
      >
        <XIcon className="size-3.5 text-muted-foreground" />{' '}
      </Button>
    </div>
  )
}
