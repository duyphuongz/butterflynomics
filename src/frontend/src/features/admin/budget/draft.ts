// Bản đang sửa của cấu hình ngân sách: giữ nguyên chuỗi đang gõ, chỉ ghi đè ô đã chạm.
import type { BudgetConfig } from '@/types/admin.types'
import {
  bounds,
  changesBetween,
  fieldValues,
  isAmount,
  numberFields,
  orderBreak,
  rungKinds,
  validNumber,
  type NumberField,
} from './config'

export type Edits = Record<string, string>
export type FieldError =
  { kind: 'range'; min: number; max: number } | { kind: 'order'; percent: number }

// Chưa đặt ngân sách: điền sẵn phần đã có đề xuất, để trống hai số tiền phải tự quyết.
const unset: Edits = {
  monthlyUsd: '',
  extraUsd: '0',
  dailyUsd: '',
  autoAnalysesPerDay: '8',
  userAnalysesPerDay: '5',
  'rungs.WARN.enabled': 'true',
  'rungs.WARN.percent': '80',
  'rungs.STOP_AUTO.enabled': 'true',
  'rungs.STOP_AUTO.percent': '90',
  'rungs.STOP_ALL.enabled': 'true',
  'rungs.STOP_ALL.percent': '100',
}

export function baseValues(config: BudgetConfig | null): Edits {
  if (!config) return unset
  return Object.fromEntries(Object.entries(fieldValues(config)).map(([k, v]) => [k, String(v)]))
}

/** Tiền nhận cả dấu phẩy và dấu chấm thập phân; số bài và phần trăm là số nguyên. */
export function parseNumber(field: NumberField | 'percent', raw: string) {
  const shape = isAmount(field) ? /^\d+([.,]\d{1,2})?$/ : /^\d+$/
  return shape.test(raw.trim()) ? Number(raw.trim().replace(',', '.')) : NaN
}

export function draftFor(current: BudgetConfig | null, edits: Edits) {
  const values = { ...baseValues(current), ...edits }
  const errors: Record<string, FieldError> = {}
  const read = (field: string, name: NumberField | 'percent') => {
    const n = parseNumber(name, values[field])
    if (!validNumber(name, n)) errors[field] = { kind: 'range', ...bounds[name] }
    return n
  }
  const config = {
    ...Object.fromEntries(numberFields.map((field) => [field, read(field, field)])),
    rungs: rungKinds.map((kind) => ({
      kind,
      percent: read(`rungs.${kind}.percent`, 'percent'),
      enabled: values[`rungs.${kind}.enabled`] === 'true',
    })),
  } as BudgetConfig
  config.rungs.forEach((rung, i) => {
    const field = `rungs.${rung.kind}.percent`
    const percent = errors[field] ? null : orderBreak(config.rungs, i)
    if (percent !== null) errors[field] = { kind: 'order', percent }
  })
  // Chưa đặt ngân sách mà chưa chạm ô nào thì chưa tính là đang sửa và chưa báo lỗi.
  const untouched = !current && !Object.keys(edits).length
  const valid = !Object.keys(errors).length
  return {
    values,
    errors: untouched ? {} : errors,
    config: valid ? config : null,
    changes: untouched ? [] : changesBetween(current, config),
  }
}

/** Sửa một ô. Trả về bộ sửa mới, bỏ những ô đã trở lại đúng giá trị gốc. */
export function editDraft(
  current: BudgetConfig | null,
  edits: Edits,
  field: string,
  value: string,
): Edits {
  const next = { ...edits, [field]: value }
  // Tắt một mức thì ô phần trăm bị khóa: bỏ chuỗi sai để người dùng không bị kẹt với lỗi.
  if (field.endsWith('.enabled') && value === 'false') {
    const percent = field.replace('.enabled', '.percent')
    if (percent in next && !validNumber('percent', parseNumber('percent', next[percent])))
      delete next[percent]
  }
  const base = baseValues(current)
  for (const key of Object.keys(next)) if (next[key] === base[key]) delete next[key]
  return next
}

/** Các ô cần điền lại để quay về cấu hình `before`. */
export function restoreEdits(current: BudgetConfig | null, before: BudgetConfig): Edits {
  const base = baseValues(current)
  return Object.fromEntries(
    Object.entries(baseValues(before)).filter(([field, value]) => base[field] !== value),
  )
}
