import { useLayoutEffect, useState } from 'react'
import { useOverviewContent } from '@/features/workspace/content'

/**
 * Chữ dài thì xuống dòng; vẫn dài hơn số dòng cho phép thì cắt và hiện nút "Xem thêm".
 * Gắn `attach` (làm ref) và `className` vào phần tử chứa chữ, đặt `toggle` ngay sau nó (không đặt bên trong,
 * để tên truy cập của tiêu đề không dính chữ của nút).
 */
export function useLineClamp<T extends HTMLElement>(clampClass: string, deps: unknown) {
  const copy = useOverviewContent()
  const [element, setElement] = useState<T | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState(false)

  // Chỉ đo khi đang cắt: mở rộng rồi thì giữ nguyên trạng thái "có nút" để còn thu gọn lại được.
  useLayoutEffect(() => {
    const el = element
    if (!el || expanded) return
    const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [element, expanded, deps])

  const toggle = overflowing ? (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={() => setExpanded((value) => !value)}
      className="inline-flex min-h-6 cursor-pointer items-center rounded-sm text-xs font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-4"
    >
      {expanded ? copy.seeLess : copy.seeMore}
    </button>
  ) : null

  return { attach: setElement, className: expanded ? undefined : clampClass, toggle }
}
