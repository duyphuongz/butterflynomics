import type { Language } from '@/hooks/useLanguage'

const day = 86_400_000
const units = [
  ['year', 365 * day],
  ['month', 30 * day],
  ['day', day],
  ['hour', 3600000],
  ['minute', 60000],
  ['second', 1000],
] as const

export function relativeTime(iso: string, language: Language, now = Date.now()) {
  const delta = Date.parse(iso) - now
  const [unit, size] = units.find(([, size]) => Math.abs(delta) >= size) ?? units[5]
  const amount = Math.trunc(delta / size)
  return new Intl.RelativeTimeFormat(language, {
    numeric: amount === 0 ? 'auto' : 'always',
  }).format(amount, unit)
}

export function dateTime(iso: string, language: Language) {
  return new Date(iso).toLocaleString(language, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
}

export function localTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
}

// So sánh hai ngày lịch, tránh lệch một ngày khi đổi giờ mùa hè.
export function calendarDaysUntil(date: string, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return (Date.parse(date) - today) / day
}

export function shortDate(date: string) {
  return date.split('-').reverse().join('/')
}

export function fullDateTime(iso: string) {
  return localTime(iso) + ', ' + new Date(iso).toLocaleDateString('en-GB')
}
