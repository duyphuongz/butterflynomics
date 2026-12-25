import type { HitCount } from '@/types/ledger.types'

export const fraction = (x: HitCount) => `${x.hits}/${x.evaluated}`

/** Chênh lệch có dấu: dấu chấm thập phân, dấu trừ U+2212. */
export const signedPercent = (n: number) =>
  `${n < 0 ? '−' : n > 0 ? '+' : ''}${Math.abs(n).toFixed(2)}%`

/** Phần bộ lọc của Sổ dự đoán trên địa chỉ, để đi vào một bài rồi quay lại vẫn giữ. */
export function filterSearch(params: URLSearchParams) {
  const kept = new URLSearchParams()
  for (const key of ['status', 'family']) {
    const value = params.get(key)
    if (value) kept.set(key, value)
  }
  const query = kept.toString()
  return query && `?${query}`
}
export const percent = (x: HitCount) => (x.evaluated ? Math.round((100 * x.hits) / x.evaluated) : 0)
