// Phần thuần của bản đang sửa: khóa ô, chỗ đã đổi, giới hạn ký tự.
import type { Guide, GuideTask } from '@/types/guide.types'
import { GUIDE_LIMITS, guideFamilies, taskShape } from './tasks'

/**
 * Khóa của từng ô: main, family.TRADE, item.how, reader, length, example.0.good.
 * Dùng chung cho đếm chỗ đã sửa, cảnh báo và id trên trang (guide-<khóa>).
 */
export type FieldKey = string

export const fieldId = (key: FieldKey) => 'guide-' + key

export function fields(task: GuideTask, guide: Guide): Record<FieldKey, string> {
  const shape = taskShape[task]
  const result: Record<FieldKey, string> = { main: guide.main }
  if (shape.families)
    for (const family of guideFamilies) result['family.' + family] = guide.families[family] ?? ''
  for (const item of shape.items) result['item.' + item] = guide.items[item] ?? ''
  if (shape.style) {
    result.reader = guide.reader ?? ''
    result.length = guide.length ?? ''
  }
  guide.examples.forEach((example, i) => {
    result['example.' + i + '.good'] = example.good
    result['example.' + i + '.bad'] = example.bad
  })
  return result
}

/** Bỏ ví dụ trống: ô vừa thêm mà chưa gõ gì không phải là thay đổi và không được gửi đi. */
export function cleanGuide(guide: Guide): Guide {
  return { ...guide, examples: guide.examples.filter((e) => e.good.trim() || e.bad.trim()) }
}

export function changedFields(task: GuideTask, from: Guide, to: Guide): FieldKey[] {
  const a = fields(task, cleanGuide(from))
  const b = fields(task, cleanGuide(to))
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (key) => (a[key] ?? '') !== (b[key] ?? ''),
  )
}

export function limitOf(key: FieldKey) {
  if (key === 'main') return GUIDE_LIMITS.main
  if (key.startsWith('family.')) return GUIDE_LIMITS.family
  if (key.startsWith('item.')) return GUIDE_LIMITS.item
  if (key.startsWith('example.')) return GUIDE_LIMITS.example
  return Infinity
}

export function overLimit(task: GuideTask, guide: Guide): FieldKey[] {
  return Object.entries(fields(task, guide))
    .filter(([key, value]) => value.length > limitOf(key))
    .map(([key]) => key)
}
