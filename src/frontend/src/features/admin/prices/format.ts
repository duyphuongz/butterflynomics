import { usd } from '@/features/admin/format'
import type { ModelPrice, PriceRow } from '@/types/price.types'

/** Nhận cả "0.30" và "0,30". Trả null khi không phải số không âm. */
export function parseMoney(text: string) {
  const clean = text.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null
}

/** Giá nhỏ như $0.075 vẫn hiện đủ; số khác giữ hai chữ số. */
export const price = (amount: number) =>
  Number.isInteger(Math.round(amount * 1e6) / 1e4) ? usd(amount) : `$${amount}`

/** "2026-11" → "11/2026". */
export const monthText = (month: string) => month.split('-').reverse().join('/')

export const weekCost = (
  { week }: PriceRow,
  { inputUsd, outputUsd }: Pick<ModelPrice, 'inputUsd' | 'outputUsd'>,
) => week.input * inputUsd + week.output * outputUsd

export const isUnused = ({ week }: PriceRow) => week.input + week.output === 0

/** Chênh lệch của hóa đơn so với số tự tính, theo phần trăm. null khi chưa nhập hoặc không so được. */
export const gapPercent = (computed: number, actual: number | null) =>
  actual === null || computed === 0 ? null : ((actual - computed) / computed) * 100

export const today = () => new Date().toISOString().slice(0, 10)
export function nextMonth() {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
    .toISOString()
    .slice(0, 10)
}
