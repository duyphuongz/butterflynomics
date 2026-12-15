import { useEffect, useRef } from 'react'
import {
  Cpu,
  ShoppingBag,
  Factory,
  Truck,
  RadioTower,
  CircuitBoard,
  Boxes,
  Monitor,
  Ship,
  Cog,
  Package,
  Warehouse,
  Store,
  Cable,
} from 'lucide-react'
import { useLandingContent } from '@/features/landing/privyContent'

const icons = [
  Cpu,
  ShoppingBag,
  Factory,
  Truck,
  RadioTower,
  CircuitBoard,
  Boxes,
  Monitor,
  Ship,
  Cog,
  Package,
  Warehouse,
  Store,
  Cable,
]

export default function CustomerLogos() {
  const { intro, sectors } = useLandingContent()
  const track = useRef<HTMLDivElement>(null)
  const group = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const rail = track.current
    const logos = group.current
    if (!rail || !logos) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ticker = rail.parentElement
    let frame: number
    let previous: number | undefined
    let offset = 221
    let length = logos.getBoundingClientRect().width
    const observer = new ResizeObserver(() => {
      length = logos.getBoundingClientRect().width
    })
    observer.observe(logos)

    const tick = (now: number) => {
      // Giảm tốc khi hệ điều hành yêu cầu, tránh nhảy xa khi quay lại tab.
      const speed = reduced.matches ? 20 : 50
      if (previous !== undefined) offset += (Math.min(now - previous, 100) * speed) / 1000
      previous = now
      if (length > 0) offset %= length
      rail.style.transform = 'translate3d(-' + offset + 'px,0,0)'
      frame = requestAnimationFrame(tick)
    }
    function pause() {
      cancelAnimationFrame(frame)
    }
    function play() {
      previous = undefined
      frame = requestAnimationFrame(tick)
    }
    play()
    ticker?.addEventListener('focus', pause)
    ticker?.addEventListener('blur', play)
    return () => {
      pause()
      observer.disconnect()
      ticker?.removeEventListener('focus', pause)
      ticker?.removeEventListener('blur', play)
    }
  }, [])
  return (
    <section className="customer-logos" aria-label={intro.sectorsLabel}>
      <div className="ticker" tabIndex={0} role="group" aria-label={intro.pauseLabel}>
        <div className="ticker-track" ref={track}>
          {[0, 1, 2].map((copy) => (
            <ul
              className="logo-group"
              key={copy}
              ref={copy === 0 ? group : undefined}
              aria-hidden={copy !== 0 || undefined}
            >
              {sectors.map((name, i) => {
                const Icon = icons[i]
                return (
                  <li key={name}>
                    <Icon aria-hidden="true" />
                    {name}
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
