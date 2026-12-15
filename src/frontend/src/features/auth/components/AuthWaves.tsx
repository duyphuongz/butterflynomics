import { useEffect, useRef } from 'react'

// Hai đoạn Bézier có cùng tiếp tuyến tại điểm giao. Mỗi lớp thay đổi độ cong
// theo một pha riêng, không cần cập nhật cây React theo từng khung hình.
function drawWaves(ctx: CanvasRenderingContext2D, time: number, styles: CSSStyleDeclaration) {
  const { sin, cos, PI } = Math
  const cx = 463 + 33 * sin(time * 0.63)
  const cy = 535 + 35 * sin(time * 0.86)
  const drift = 58 * sin(time)
  const tide = 66 * cos(time * 0.75)
  const silk = styles.getPropertyValue('--auth-silk')
  const blue = styles.getPropertyValue('--auth-thread')
  const light = ctx.createLinearGradient(0, 0, 1000, 0)
  light.addColorStop(0, blue)
  light.addColorStop(0.28, silk)
  light.addColorStop(0.47 + 0.13 * sin(time), styles.getPropertyValue('--auth-highlight'))
  light.addColorStop(0.82, silk)
  light.addColorStop(1, silk)

  ctx.clearRect(0, 0, 1000, 1000)
  ctx.lineWidth = 0.95

  // Nếp gấp phía sau trải từ trên trái xuống dưới phải.
  ctx.strokeStyle = blue
  for (let i = 0; i < 66; i++) {
    const u = i / 65
    const fold = sin(u * PI + time * 0.65)
    const y = cy - 46 + 66 * u
    ctx.globalAlpha = 0.13 + 0.14 * u
    ctx.beginPath()
    ctx.moveTo(-70, 120 + 430 * u + drift)
    ctx.bezierCurveTo(160, 205 + 445 * u, cx - 175, y + 96 * fold, cx, y)
    ctx.bezierCurveTo(cx + 175, y - 96 * fold, 810, 210 + 590 * u, 1070, 470 + 340 * u + tide)
    ctx.stroke()
  }

  // Hai dải chính cùng xoắn quanh một trục, mở rộng dần về hai mép.
  for (let layer = 0; layer < 2; layer++) {
    ctx.strokeStyle = layer ? light : blue
    for (let i = 0; i <= 84; i++) {
      const u = i / 84
      const fold = sin(u * PI)
      const wave = sin(time * 0.81 + u * 3.6 + layer)
      const x = cx + 24 * fold * wave
      const y = cy + (layer ? 0 : 22) * fold + 12 * wave
      const dx = 186 - 98 * u + 32 * wave
      const dy = 41 + 121 * u + 43 * fold * wave
      ctx.globalAlpha = layer ? 0.74 - 0.38 * fold : 0.47
      ctx.beginPath()
      ctx.moveTo(-65, 545 + 575 * u + drift * fold + (layer ? 0 : 126))
      ctx.bezierCurveTo(138, 601 + 173 * u + tide * wave - 107 * fold, x - dx, y + dy, x, y)
      ctx.bezierCurveTo(
        x + dx,
        y - dy,
        800,
        315 - 295 * u + tide + 217 * fold * wave,
        1065,
        466 - 840 * u + (layer ? 0 : 220) + drift,
      )
      ctx.stroke()
    }
  }
}

export function AuthWaves() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let elapsed = 0
    let last = 0
    const styles = getComputedStyle(document.documentElement)
    let ctx: CanvasRenderingContext2D | null = null

    function tick(now: number) {
      if (!ctx?.canvas.isConnected) return
      const delta = now - last
      if (delta >= 32) {
        if (last) elapsed += Math.min(delta, 100) * (reduced.matches ? 0.00011 : 0.00042)
        drawWaves(ctx, elapsed, styles)
        last = now
      }
      frame = requestAnimationFrame(tick)
    }

    const sync = () => {
      cancelAnimationFrame(frame)
      const { clientWidth: width, clientHeight: height } = canvas
      if (!width || !height || document.hidden) return
      ctx = canvas.getContext('2d')
      if (!ctx) return
      const ratio = Math.min(2, window.devicePixelRatio)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      const w = Math.max(canvas.width, canvas.height * 0.75)
      const h = Math.max(canvas.height, canvas.width * 0.75)
      ctx.setTransform(w / 1000, 0, 0, h / 1000, (canvas.width - w) / 2, (canvas.height - h) / 2)
      last = 0
      frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(sync)
    observer.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return (
    <div aria-hidden="true" className="auth-waves relative hidden md:block">
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </div>
  )
}
