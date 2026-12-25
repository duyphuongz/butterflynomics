// Luật của cấu hình ngân sách, dùng chung cho giao diện và backend giả.
import type { BudgetConfig } from '@/types/admin.types'
import type { BudgetChange } from '@/types/budget.types'

export type RungKind = BudgetConfig['rungs'][number]['kind']
export const rungKinds: readonly RungKind[] = ['WARN', 'STOP_AUTO', 'STOP_ALL']
export const amountFields = ['monthlyUsd', 'extraUsd', 'dailyUsd'] as const
export const countFields = ['autoAnalysesPerDay', 'userAnalysesPerDay'] as const
export const numberFields = [...amountFields, ...countFields]
export type NumberField = (typeof numberFields)[number]

export const bounds: Record<NumberField | 'percent', { min: number; max: number }> = {
  monthlyUsd: { min: 1, max: 1000 },
  extraUsd: { min: 0, max: 1000 },
  dailyUsd: { min: 0.1, max: 100 },
  autoAnalysesPerDay: { min: 0, max: 100 },
  userAnalysesPerDay: { min: 0, max: 50 },
  percent: { min: 1, max: 200 },
}

export const isAmount = (field: string) => (amountFields as readonly string[]).includes(field)

/** Tiền có tối đa hai chữ số lẻ; số bài và phần trăm là số nguyên. */
export function validNumber(field: NumberField | 'percent', value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false
  const { min, max } = bounds[field]
  if (value < min || value > max) return false
  return isAmount(field)
    ? Math.abs(value * 100 - Math.round(value * 100)) < 1e-6
    : Number.isInteger(value)
}

/** Phần trăm của mức đang bật liền trước, nếu mức ở `index` đang bật mà thấp hơn nó. */
export function orderBreak(rungs: BudgetConfig['rungs'], index: number) {
  const rung = rungs[index]
  if (!rung.enabled) return null
  const before = rungs.slice(0, index).findLast((r) => r.enabled)
  return before && rung.percent < before.percent ? before.percent : null
}

const hasKeys = (value: unknown, keys: readonly string[]): value is Record<string, unknown> =>
  !!value &&
  typeof value === 'object' &&
  Object.keys(value).length === keys.length &&
  keys.every((key) => Object.hasOwn(value, key))

/** Tên các trường sai, dùng cho 422 và cho việc đọc lại dữ liệu đã lưu. */
export function invalidFields(config: unknown): string[] {
  if (!hasKeys(config, [...numberFields, 'rungs'])) return ['config']
  const errors: string[] = numberFields.filter((field) => !validNumber(field, config[field]))
  const rungs = config.rungs
  if (
    !Array.isArray(rungs) ||
    rungs.length !== rungKinds.length ||
    !rungs.every(
      (r, i) =>
        hasKeys(r, ['kind', 'percent', 'enabled']) &&
        r.kind === rungKinds[i] &&
        typeof r.enabled === 'boolean',
    )
  )
    return [...errors, 'rungs']
  const list = rungs as BudgetConfig['rungs']
  list.forEach((rung, i) => {
    if (!validNumber('percent', rung.percent) || orderBreak(list, i) !== null)
      errors.push(`rungs.${rung.kind}.percent`)
  })
  return errors
}

export function fieldValues(config: BudgetConfig): Record<string, number | boolean> {
  const values: Record<string, number | boolean> = {}
  for (const field of numberFields) values[field] = config[field]
  for (const rung of config.rungs) {
    values[`rungs.${rung.kind}.enabled`] = rung.enabled
    values[`rungs.${rung.kind}.percent`] = rung.percent
  }
  return values
}

export function changesBetween(from: BudgetConfig | null, to: BudgetConfig): BudgetChange[] {
  const old = from ? fieldValues(from) : {}
  return Object.entries(fieldValues(to))
    .filter(([field, value]) => old[field] !== value)
    .map(([field, value]) => ({ field, from: old[field] ?? null, to: value }))
}

export const limitOf = (config: BudgetConfig) => config.monthlyUsd + config.extraUsd
export const rungAmount = (config: BudgetConfig, percent: number) =>
  (limitOf(config) * percent) / 100

/** So theo cent để số lẻ nhị phân không làm lệch đúng ngưỡng. */
export const reached = (spentUsd: number, amountUsd: number) =>
  Math.round(spentUsd * 100) >= amountUsd * 100 - 1e-6

export function rungHit(config: BudgetConfig, kind: RungKind, spentUsd: number) {
  const rung = config.rungs.find((r) => r.kind === kind)
  return !!rung?.enabled && reached(spentUsd, rungAmount(config, rung.percent))
}
