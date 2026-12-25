import * as React from 'react'
import { cn } from 'cn'
import { Slider as SliderPrimitive } from 'radix-ui'

/** Thanh trượt một giá trị (shadcn). Tên và chữ đọc giá trị đặt lên núm, không lên khung. */
function Slider({
  className,
  thumbProps,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  thumbProps?: React.ComponentProps<typeof SliderPrimitive.Thumb>
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'relative flex h-5 w-full touch-none items-center select-none data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {/* Không dùng bg-muted: theme sáng đặt --muted là màu trắng nên rãnh mất. */}
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/15"
      >
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        {...thumbProps}
        className="relative block size-4 shrink-0 rounded-full border-2 border-primary bg-background outline-none after:absolute after:-inset-2 hover:ring-3 hover:ring-ring/40 focus-visible:ring-3 focus-visible:ring-ring"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }
