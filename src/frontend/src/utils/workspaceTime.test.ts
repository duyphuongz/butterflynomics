import { expect, it } from 'vitest'
import {
  calendarDaysUntil,
  fullDateTime,
  localTime,
  relativeTime,
  shortDate,
} from './workspaceTime'

it('so sánh ngày lịch tại cuối ngày theo giờ máy, qua cả mốc năm mới', () => {
  const now = new Date(2026, 11, 31, 23, 59)
  expect(calendarDaysUntil('2026-12-31', now)).toBe(0)
  expect(calendarDaysUntil('2027-01-01', now)).toBe(1)
  expect(calendarDaysUntil('2027-01-03', now)).toBe(3)
  expect(shortDate('2027-01-03')).toBe('03/01/2027')
  expect(localTime(now.toISOString())).toBe('23:59')
})

it('hiện thời gian tương đối theo ngôn ngữ đang dùng', () => {
  const now = Date.parse('2026-12-15T12:00:00Z')
  const iso = '2026-12-15T10:00:00Z'
  expect(relativeTime(iso, 'vi', now)).toBe('2 giờ trước')
  expect(relativeTime(iso, 'en', now)).toBe('2 hours ago')
})

it('ghi giờ khóa theo giờ máy và đủ ngày tháng năm', () => {
  expect(fullDateTime(new Date(2026, 0, 2, 0, 4).toISOString())).toBe('00:04, 02/01/2026')
})
