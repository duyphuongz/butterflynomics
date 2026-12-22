import { useState } from 'react'
import { cn } from 'cn'

/**
 * Ảnh của một tin. `src` là link ảnh từ nguồn tin (null: không có), `fallback` là ảnh chủ đề cục bộ.
 * Ảnh của nguồn tin nằm ở máy chủ bên ngoài nên có thể hỏng hoặc bị chặn: khi đó đổi sang fallback.
 */
export function NewsPhoto({
  src,
  fallback,
  className,
}: {
  src: string | null
  fallback: string
  className: string
}) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)
  const remote = src && src !== brokenSrc ? src : null
  return (
    <img
      src={remote ?? fallback}
      alt=""
      width={120}
      height={80}
      loading="lazy"
      // Không gửi địa chỉ trang của mình cho máy chủ ảnh.
      referrerPolicy="no-referrer"
      onError={remote ? () => setBrokenSrc(remote) : undefined}
      className={cn(
        'aspect-[3/2] h-auto shrink-0 rounded-lg object-cover object-[50%_32%]',
        className,
      )}
    />
  )
}
