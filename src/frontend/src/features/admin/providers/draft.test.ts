import { expect, it } from 'vitest'
import { loadProviders } from '@/mocks/admin/providerStore'
import { providerDetail } from '@/mocks/admin/providers'
import { adminData } from '@/mocks/admin/data'
import { vi as t } from './content'
import { draftFor, effects } from './draft'
const data = adminData('alerts')
function sample(id: 'gemini' | 'tinyfish' = 'gemini') {
  const p = providerDetail(data, id, loadProviders(false)[id])
  const next = structuredClone(p.config)
  return { p, next, notes: () => effects(p, next, t) }
}
it('cảnh báo dừng ngay cả khi giới hạn bằng đúng số đã gọi', () => {
  const { p, next, notes } = sample()
  p.callsToday = 71
  next.limits.perDay = 72
  expect(notes()).toEqual([])
  for (const n of [71, 70]) {
    next.limits.perDay = n
    expect(notes()).toEqual([t.dailyWarning(71, 'Gemini')])
  }
})
it('làm tròn lên số đợt tin và so với giới hạn trong bản nháp', () => {
  const { next, notes } = sample('tinyfish')
  next.newsRefreshMinutes = 7
  expect(notes()).toEqual([t.refreshWarning(3090, 2000)])
  next.limits.perDay = 3090
  expect(notes()).toEqual([t.refreshWarning(3090, 3090)])
})
it('đổi dự phòng hoặc chính chỉ nhắc một lần về bài mới và bộ nhãn tay', () => {
  const { next, notes } = sample()
  next.tasks!.WRITE.backupModel = null
  expect(notes()).toEqual([t.modelWarning, t.qualityWarning])
  next.tasks!.WRITE.model = 'mid'
  expect(notes()).toHaveLength(2)
})
it('chỉ giảm token mới cảnh báo cắt câu', () => {
  const { next, notes } = sample()
  next.tasks!.NEWS_FILTER.maxOutputTokens++
  expect(notes()).toEqual([])
  next.tasks!.EXTRACT.maxOutputTokens--
  expect(notes()).toEqual([t.cutWarning])
})
it('đổi giây ra ms khi so với trung vị, không tự cho số khi thiếu', () => {
  const { next, p, notes } = sample()
  next.limits.timeoutSeconds = 6
  p.week.medianMs = 6001
  expect(notes()).toEqual([t.timeoutWarning(6.001)])
  for (const v of [6000, null]) {
    p.week.medianMs = v
    expect(notes()).toEqual([])
  }
})
it('đọc bounds từ API, không chấp nhận phân số, số mũ hay ô rỗng, không đếm số 0 ở đầu', () => {
  const { p } = sample()
  p.bounds.retries = { min: 0, max: 3 }
  for (const raw of ['', '1e0', '1.5', '-1', '4', ' 2']) {
    expect(draftFor(p, { 'limits.retries': raw }, t).errors['limits.retries']).toBe(t.range(0, 3))
  }
  expect(draftFor(p, { 'limits.retries': '02' }, t).changes).toEqual([])
})
