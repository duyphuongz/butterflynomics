import land from './land.json'

const radians = Math.PI / 180
const tilt = 16 * radians
const sinTilt = Math.sin(tilt)
const cosTilt = Math.cos(tilt)
type Point = [number, number, number]

function sphere(longitude: number, latitude: number): Point {
  const lon = longitude * radians
  const lat = latitude * radians
  return [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)]
}

// Natural Earth 1:110m Land (public domain). Mỗi hàng chứa các cặp kinh độ
// cắt đất liền tại vĩ tuyến 89,75° Bắc trừ đi 0,5° cho mỗi hàng kế tiếp.
function continents() {
  // Giữ nguyên vị trí các hạt giữa các khung hình và khi quay lại trang.
  let seed = 51
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const layers: Point[][] = [[], [], []]
  land.forEach((row, index) => {
    const latitude = 89.75 - index * 0.5
    const step = 0.99 / Math.cos(latitude * radians)
    for (let i = 0; i < row.length; i += 2) {
      for (let lon = row[i] + random() * step; lon < row[i + 1]; lon += step) {
        const point = sphere(lon + step * (random() - 0.5), latitude + (random() - 0.5) * 0.75)
        layers[Math.floor(random() * 3)].push(point)
      }
    }
  })
  return layers
}

// Nội suy cung lớn giữa hai đầu trên mặt cầu, nâng dần phần giữa lên khỏi bề mặt.
function route(from: Point, to: Point, lift: number) {
  const angle = Math.acos(from[0] * to[0] + from[1] * to[1] + from[2] * to[2])
  const sinAngle = Math.sin(angle)
  const points = Array.from({ length: 97 }, (_, i): Point => {
    const t = i / 96
    const scale = (1 + lift * Math.sin(Math.PI * t)) / sinAngle
    const a = Math.sin(angle * (1 - t)) * scale
    const b = Math.sin(angle * t) * scale
    return [a * from[0] + b * to[0], a * from[1] + b * to[1], a * from[2] + b * to[2]]
  })
  // Pháp tuyến đơn vị dùng để giảm độ sáng khi nhìn nghiêng sát mặt phẳng cung.
  const normal: Point = [
    (from[1] * to[2] - from[2] * to[1]) / sinAngle,
    (from[2] * to[0] - from[0] * to[2]) / sinAngle,
    (from[0] * to[1] - from[1] * to[0]) / sinAngle,
  ]
  return { points, normal }
}

function routes() {
  const tokyo = sphere(139.7, 35.7)
  const shanghai = sphere(121.5, 31.2)
  const mumbai = sphere(72.9, 19.1)
  const rotterdam = sphere(4.5, 51.9)
  const newYork = sphere(-74, 40.7)
  const losAngeles = sphere(-118.2, 34)
  return [
    route(shanghai, rotterdam, 0.16),
    route(tokyo, losAngeles, 0.28),
    route(mumbai, sphere(114.2, 22.3), 0.35),
    route(rotterdam, newYork, 0.24),
    route(sphere(-99.1, 19.4), newYork, 0.16),
    route(losAngeles, sphere(-87.6, 41.9), 0.14),
    route(sphere(-16, 14.7), sphere(29, 41), 0.21),
    route(sphere(31.2, 30), mumbai, 0.28),
    route(sphere(121.6, 25), sphere(-123.1, 49.3), 0.15),
  ]
}

type Brush = CanvasRenderingContext2D

function light(ctx: Brush, x: number, y: number, radius: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, color)
  glow.addColorStop(1, 'color-mix(in srgb, ' + color + ' 0.1%, transparent)')
  ctx.fillStyle = glow
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function disk(ctx: Brush, x: number, y: number, radius: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
}

const dots = continents()
const arcs = routes()

export function createScene(ctx: Brush) {
  const canvas = ctx.canvas
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const radius = Math.min(350, Math.max(190, width * 0.395))
  const cx = width * (width < 560 ? 0.5 : 0.595)
  const cy = radius + (width < 560 ? 175 : 137)
  const size = Math.min(1, radius / 280)
  const ratio = Math.min(2, window.devicePixelRatio)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, cx * ratio, cy * ratio)

  const styles = getComputedStyle(canvas)
  const color = (name: string) => styles.getPropertyValue('--' + name).trim()
  const beam = color('primary')
  const line = color('chart-3')
  const pin = color('chart-4')
  const core = color('primary-foreground')
  const inks = [
    { color: color('globe-dot'), opacity: 0.3, diameter: 0.94 },
    { color: line, opacity: 0.48, diameter: 1.16 },
    { color: pin, opacity: 0.53, diameter: 1.58 },
  ]
  const sea = ctx.createRadialGradient(0, -0.5 * radius, 0, 0, 0, radius)
  sea.addColorStop(0, color('background'))
  sea.addColorStop(0.64, color('panel'))
  sea.addColorStop(0.94, color('panel-strong'))
  sea.addColorStop(1, color('globe-rim'))

  function drawRay(path: ({ x: number; y: number } | null)[], fade: number, phase: number) {
    const progress = phase * 1.3
    ctx.globalAlpha = 0.65 * fade
    ctx.strokeStyle = line
    ctx.lineWidth = 0.9
    ctx.beginPath()
    path.forEach((point, i) => {
      if (!point) return
      if (!path[i - 1]) ctx.moveTo(point.x, point.y)
      else ctx.lineTo(point.x, point.y)
    })
    ctx.stroke()
    const destination = path[path.length - 1]
    if (destination && progress >= 1) {
      const ripple = (progress - 1) / 0.3
      ctx.globalAlpha = (1 - ripple) * 0.7 * fade
      ctx.beginPath()
      ctx.arc(destination.x, destination.y, (4 + 14 * ripple) * size, 0, 2 * Math.PI)
      ctx.stroke()
    }
    for (const point of [path[0], destination]) {
      if (!point) continue
      ctx.globalAlpha = 0.22 * fade
      disk(ctx, point.x, point.y, 8 * size, line)
      ctx.globalAlpha = fade
      disk(ctx, point.x, point.y, 4.1 * size, pin)
      disk(ctx, point.x, point.y, 2.6 * size, core)
    }

    // Làm mờ dần đuôi tia, nội suy đầu tia giữa hai mẫu để tránh giật.
    const head = progress * (path.length - 1)
    const tail = 0.28 * (path.length - 1)
    ctx.lineCap = 'round'
    ctx.strokeStyle = beam
    for (
      let i = Math.max(1, Math.floor(head - tail));
      i <= Math.ceil(head) && i < path.length;
      i++
    ) {
      const a = path[i - 1]
      const b = path[i]
      if (!a || !b) continue
      const t = Math.min(1, head - i + 1)
      const x = a.x + t * (b.x - a.x)
      const y = a.y + t * (b.y - a.y)
      ctx.globalAlpha = fade * Math.max(0, 1 - (head - i + 1) / tail)
      ctx.lineWidth = 0.8 + ctx.globalAlpha * 1.8 * size
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(x, y)
      ctx.stroke()
      if (i === Math.ceil(head)) {
        ctx.globalAlpha = fade * 0.52
        light(ctx, x, y, 15 * size, beam)
        ctx.globalAlpha = fade
        disk(ctx, x, y, 3.2 * size, beam)
        disk(ctx, x, y, 1.5 * size, core)
      }
    }
  }

  return (time: number) => {
    ctx.clearRect(-cx, -cy, width, height)
    ctx.globalAlpha = 1
    ctx.fillStyle = sea
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()

    const rotation = (time * 4 - 165) * radians
    const cos = Math.cos(rotation)
    const sin = Math.sin(rotation)

    // Phép chiếu trực giao sau khi xoay quanh trục Bắc–Nam và nghiêng về phía người xem.
    dots.forEach((layer, i) => {
      ctx.fillStyle = inks[i].color
      ctx.globalAlpha = inks[i].opacity
      const d = inks[i].diameter * size
      for (const [x, y, z] of layer) {
        const depth = z * cos - x * sin
        if (depth * cosTilt + y * sinTilt < 0) continue
        const py = (depth * sinTilt - y * cosTilt) * radius
        if (py > height - cy) continue
        ctx.fillRect((x * cos + z * sin) * radius - d / 2, py - d / 2, d, d)
      }
    })

    const depthOf = ([x, y, z]: Point) => (z * cos - x * sin) * cosTilt + y * sinTilt
    arcs.forEach(({ points, normal }, index) => {
      const facing = depthOf(points[(points.length - 1) / 2])
      const fade = Math.min(1, (facing + 0.05) / 0.48, Math.abs(depthOf(normal)) / 0.18)
      if (fade <= 0) return
      const path = points.map(([x, y, z]) => {
        const depth = z * cos - x * sin
        const px = x * cos + z * sin
        const py = depth * sinTilt - y * cosTilt
        // Tia phía sau chỉ lộ ra ở phần nhô khỏi đường chân trời.
        if (depth * cosTilt + y * sinTilt < 0 && px * px + py * py < 1) return null
        return { x: px * radius, y: py * radius }
      })
      drawRay(path, fade, (time / (3.5 + (index % 3) * 0.55) + 0.64 + index * 0.51) % 1)
    })
  }
}
