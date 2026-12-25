import type { ScenarioOptions, ScenarioRequest } from '@/types/scenario.types'

/** Những gì người dùng đang chỉnh. */
export type Choice = {
  /** Chữ trong ô mức độ, giữ nguyên cả khi chưa hợp lệ. */
  text: string
  /** Mức hợp lệ gần nhất, để đặt thanh trượt. */
  level: number
  targets: string[]
  exempt: string[]
}

export type MagnitudeError = 'empty' | 'notNumber' | 'range'

export const originalChoice = ({ magnitude, targets }: ScenarioOptions): Choice => ({
  text: magnitude ? String(magnitude.base) : '',
  level: magnitude?.base ?? 0,
  targets: targets.map((target) => target.id),
  exempt: [],
})

export function readMagnitude(
  text: string,
  { min, max }: { min: number; max: number },
): { value: number } | { error: MagnitudeError } {
  const trimmed = text.trim()
  if (!trimmed) return { error: 'empty' }
  if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return { error: 'notNumber' }
  const value = Number(trimmed.replace(',', '.'))
  return value >= min && value <= max ? { value } : { error: 'range' }
}

/**
 * `adjusted`: khác bản gốc. `request`: thân gửi đi, null khi không được gọi API
 * (chưa chỉnh gì, hoặc mức độ chưa hợp lệ).
 */
export function readChoice(
  choice: Choice,
  options: ScenarioOptions,
): { error?: MagnitudeError; adjusted: boolean; request: ScenarioRequest | null } {
  const read = options.magnitude ? readMagnitude(choice.text, options.magnitude) : null
  if (read && 'error' in read) return { error: read.error, adjusted: true, request: null }
  const magnitude = read ? read.value : null
  const adjusted =
    (options.magnitude !== null && magnitude !== options.magnitude.base) ||
    choice.targets.length !== options.targets.length ||
    choice.exempt.length > 0
  return {
    adjusted,
    request: adjusted
      ? { magnitude, targetIds: choice.targets, exemptIndustryIds: choice.exempt }
      : null,
  }
}
