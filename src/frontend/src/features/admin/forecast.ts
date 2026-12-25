import { reached } from './budget/config'

export type CostDay = { date: string; costUsd: number }

/** Bốn mốc tròn bao phủ giá trị lớn nhất của biểu đồ. */
export function costAxisTicks(maximum: number): number[] {
  const raw = Math.max(10, maximum) / 3
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].find((n) => n * magnitude >= raw)! * magnitude
  return [0, step, step * 2, step * 3]
}

/**
 * Ngày trong tháng dự kiến chạm số tiền này.
 * 'hit': đã chạm. 'unknown': chưa đủ dữ liệu. 'never': không chạm trong tháng.
 */
export function reachDay(
  amountUsd: number,
  spentUsd: number,
  forecast: ReturnType<typeof costForecast>,
): number | 'hit' | 'unknown' | 'never' {
  if (reached(spentUsd, amountUsd)) return 'hit'
  const { day, end, rate, rest } = forecast
  if (rate === null) return 'unknown'
  if (!rate) return 'never'
  const date = day + Math.max(0, Math.ceil((amountUsd - spentUsd - rest) / rate))
  return date <= end ? date : 'never'
}

/** Dự báo theo ngày trọn UTC; dùng chung cho dữ liệu và biểu đồ. */
export function costForecast(days: CostDay[], asOf: string) {
  const today = asOf.slice(0, 10)
  const month = today.slice(0, 7)
  const day = Number(today.slice(8))
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()
  const complete = days
    .filter((d) => d.date.startsWith(month) && d.date < today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7)
  const spent = days
    .filter((d) => d.date.startsWith(month) && d.date <= today)
    .reduce((sum, d) => sum + d.costUsd, 0)
  const todayCost = days.find((d) => d.date === today)?.costUsd ?? 0
  const rate =
    complete.length < 3 ? null : complete.reduce((sum, d) => sum + d.costUsd, 0) / complete.length
  const rest = rate === null ? 0 : Math.max(0, rate - todayCost)
  return {
    day,
    end,
    rate,
    rest,
    count: complete.length,
    total: rate === null ? null : spent + rest + (end - day) * rate,
  }
}
