// Hợp đồng GET /api/validation, spec 013 mục 8.2.
import type { ScoreWindow } from '@/types/ledger.types'

export type MethodId = 'SYSTEM' | 'INDUSTRY' | 'SINGLE_FACTOR' | 'BFS' | 'LLM' | 'RANDOM'
/** Giá trị kèm khoảng tin cậy 95%. */
export type Estimate = { value: number; low: number; high: number }

export type ValidationPeriod = {
  methods: { id: MethodId; spearman: number | null; precisionAt10: number | null }[]
  coefficient: Estimate | null
  windows: { window: ScoreWindow; coefficient: Estimate }[]
  events: {
    id: string
    title: string
    /** 'YYYY-MM-DD' */
    announcedAt: string
    sourceUrl: string
    companyCount: number
    spearman: number
    coefficient: Estimate
  }[]
}

export type ValidationReport = {
  verdict: 'BEATS_BASELINE' | 'INCONCLUSIVE' | 'DOES_NOT_BEAT' | null
  outOfSample: ValidationPeriod | null
  calibration: ValidationPeriod | null
  configVersion: string
  /** frozenAt, ranAt: thời điểm ISO 8601 UTC, để thấy cấu hình khóa trước lúc chạy. */
  frozenAt: string
  ranAt: string
}
