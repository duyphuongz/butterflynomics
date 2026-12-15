import { useEffect, useRef, useState } from 'react'
import globe from './digital-assets.avif'
import mobileGlobe from './digital-assets-mobile.avif'

export default function TradeGlobe() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let elapsed = 0
    let frame = 0
    let last = 0
    let visible = false
    let disposed = false
    let draw: ((time: number) => void) | undefined

    function tick(now: number) {
      const delta = now - last
      if (delta >= 1000 / 60 - 1) {
        if (last) elapsed += (Math.min(delta, 100) / 1000) * (reduced.matches ? 0.4 : 1)
        last = now
        draw?.(elapsed)
      }
      frame = requestAnimationFrame(tick)
    }

    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      if (visible && draw && !document.hidden) frame = requestAnimationFrame(tick)
    }

    // Chỉ nạp dữ liệu địa cầu khi cuộn đến thẻ.
    let resize: ResizeObserver | undefined
    let theme: MutationObserver | undefined
    async function load() {
      const { createScene } = await import('./globe')
      if (disposed || !canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setFallback(true)
        return
      }
      const update = () => {
        draw = createScene(ctx)
        sync()
      }
      resize = new ResizeObserver(update)
      resize.observe(canvas)
      theme = new MutationObserver(update)
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    }

    let started = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !started) {
        started = true
        void load().catch(() => {
          if (!disposed) setFallback(true)
        })
      }
      sync()
    })
    observer.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    return () => {
      disposed = true
      observer.disconnect()
      resize?.disconnect()
      theme?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      cancelAnimationFrame(frame)
    }
  }, [fallback])

  if (fallback || !window.IntersectionObserver || !window.ResizeObserver) {
    return (
      <picture>
        <source media="(max-width:1079px)" srcSet={mobileGlobe} />
        <img loading="lazy" src={globe} alt="" />
      </picture>
    )
  }
  return <canvas className="trade-globe" aria-hidden="true" ref={ref} />
}
