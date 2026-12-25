import type { Exposure } from '@/types/analysis.types'

export type RankedRow = {
  row: Exposure
  score: number
  /** null: không còn bị ảnh hưởng, không xếp hạng. */
  rank: number | null
  /** Số hạng tăng lên so với bản gốc; âm là giảm. null khi không xếp hạng. */
  change: number | null
}

/**
 * Xếp lại một bảng theo điểm giả định. `rows` theo thứ tự của báo cáo gốc, `scores` null là chưa
 * chỉnh gì. Bằng điểm thì giữ thứ tự gốc; điểm 0 nằm cuối.
 */
export function rankRows(rows: Exposure[], scores: Map<string, number> | null): RankedRow[] {
  return (
    rows
      .map((row, original) => ({ row, original, score: scores?.get(row.id) ?? row.score }))
      // sort ổn định. Chênh do cộng số lẻ không tính là khác điểm.
      .sort((a, b) => (Math.abs(a.score - b.score) < 1e-9 ? 0 : b.score - a.score))
      .map(({ row, original, score }, index) => ({
        row,
        score,
        rank: score > 0 ? index + 1 : null,
        change: score > 0 ? original - index : null,
      }))
  )
}

/** Điểm còn rất nhỏ thì không viết thành 0.00: 0.00 đọc như không còn bị ảnh hưởng. */
export const formatScore = (score: number) =>
  score > 0 && score < 0.005 ? '<0.01' : score.toFixed(2)
