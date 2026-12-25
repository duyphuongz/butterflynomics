import * as React from 'react'
import { Popover as Primitive } from 'radix-ui'
import { cn } from 'cn'

function Popover(props: React.ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root data-slot="popover" {...props} />
}
function PopoverTrigger(props: React.ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Trigger data-slot="popover-trigger" {...props} />
}
function PopoverContent({ className, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        data-slot="popover-content"
        className={cn(
          'z-50 rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none',
          className,
        )}
        {...props}
      />
    </Primitive.Portal>
  )
}
export { Popover, PopoverTrigger, PopoverContent }
