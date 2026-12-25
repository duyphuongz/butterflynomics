import type { Estimate } from '@/types/validation.types'

/**
 * Vạch khoảng tin cậy quanh mốc 0. Chỉ để nhìn: số bằng chữ luôn đứng cạnh, nên ẩn với
 * trình đọc màn hình. Một màu trung tính cho cả số dương lẫn âm.
 */
export function IntervalBar({ estimate, scale }: { estimate: Estimate; scale: number }) {
  const at = (n: number) => 50 + (n / scale) * 48
  return (
    <div aria-hidden className="relative h-3 w-full max-w-48">
      <span className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" />
      <span
        className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-foreground/50"
        style={{
          left: `${at(estimate.low)}%`,
          width: `${at(estimate.high) - at(estimate.low)}%`,
        }}
      />
      <span
        className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
        style={{ left: `${at(estimate.value)}%` }}
      />
    </div>
  )
}
