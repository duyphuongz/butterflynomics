/** Ngày của sổ lượt tính theo UTC. */
export const DAY = 86_400_000

export const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export const startOfDay = (date: string) => Date.parse(date + 'T00:00:00Z')
export const addDays = (date: string, days: number) => isoDate(startOfDay(date) + days * DAY)
export const daysBetween = (from: string, to: string) =>
  Math.round((startOfDay(to) - startOfDay(from)) / DAY)

/** Cộng tháng, giữ ngày trong tháng; tháng ngắn hơn thì lấy ngày cuối tháng. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate()
  return isoDate(Date.UTC(year, month - 1 + months, Math.min(day, last)))
}
