import { localTime, shortDate } from '@/utils/workspaceTime'
import type { BillingCopy } from './content'

/** Ngày 'YYYY-MM-DD' của hợp đồng thành dd/mm/yyyy và dd/mm. */
export const fullDate = (date: string) => shortDate(date.slice(0, 10))
export const dayMonth = (date: string) => fullDate(date).slice(0, 5)

/** Thời điểm theo giờ máy: dd/mm, HH:mm. */
export function dayMonthTime(iso: string) {
  const at = new Date(iso)
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(at.getDate())}/${two(at.getMonth() + 1)}, ${localTime(iso)}`
}

/** Lúc có lượt ngày mới, theo giờ máy: "07:00 hôm nay" hoặc "07:00 ngày mai". */
export function resetMoment(iso: string, t: BillingCopy, now = new Date()) {
  const time = localTime(iso)
  return new Date(iso).toDateString() === now.toDateString()
    ? t.timeToday(time)
    : t.timeTomorrow(time)
}

const DAY = 86_400_000

export const dayAfter = (date: string, days = 1) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/** Số ngày từ hôm nay (UTC) tới hết ngày `date`. */
export const daysUntil = (date: string, now = Date.now()) =>
  Math.max(
    0,
    Math.round((Date.parse(date) - Date.parse(new Date(now).toISOString().slice(0, 10))) / DAY),
  )
