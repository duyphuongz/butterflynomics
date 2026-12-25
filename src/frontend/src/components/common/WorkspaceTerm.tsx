import { useState, type ReactElement } from 'react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

export function Term({
  label,
  hint,
  children,
}: {
  label?: string
  hint: string
  children?: ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        asChild
        onClick={(event) => {
          event.preventDefault()
          setOpen(true)
        }}
      >
        {children ?? (
          <button
            type="button"
            className="cursor-help underline decoration-dotted underline-offset-4 focus-visible:outline-2"
          >
            {label}
          </button>
        )}
      </TooltipTrigger>
      <TooltipContent
        sideOffset={5}
        collisionPadding={12}
        className="max-w-[min(20rem,85vw)] leading-5"
      >
        {hint}
      </TooltipContent>
    </Tooltip>
  )
}
