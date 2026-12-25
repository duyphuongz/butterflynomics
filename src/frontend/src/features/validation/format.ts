import type { Estimate } from '@/types/validation.types'
import { shortDate } from '@/utils/workspaceTime'

export function validationDate(iso: string) {
  if (iso.length === 10) return shortDate(iso)
  const date = new Date(iso)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return shortDate(`${date.getFullYear()}-${month}-${day}`)
}

/** Số thập phân dùng dấu chấm và dấu trừ U+2212. */
export function decimal(n: number) {
  const text = Math.abs(n).toFixed(2)
  return n < 0 && Number(text) !== 0 ? `−${text}` : text
}

export const share = (n: number) => `${Math.round(n * 100)}%`

/** Nửa bề rộng của thang chung cho một bảng, mốc 0 nằm giữa. */
export const scaleOf = (estimates: Estimate[]) =>
  Math.max(0.01, ...estimates.flatMap((e) => [Math.abs(e.low), Math.abs(e.high)]))
