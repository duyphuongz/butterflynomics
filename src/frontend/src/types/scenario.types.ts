/**
 * Hợp đồng của kịch bản giả định (spec 012 mục 6). Kịch bản không được lưu, không trừ lượt
 * và không sửa bản phân tích đã khóa.
 */

export type MagnitudeUnit = 'PERCENT' | 'BASIS_POINT'

/** GET /api/analyses/{id}/scenario-options */
export type ScenarioOptions = {
  /** null: bài không nêu mức độ. */
  magnitude: {
    base: number
    min: number
    max: number
    step: number
    unit: MagnitudeUnit
  } | null
  targets: { id: string; name: string }[]
  /** id trùng Exposure.id của ngành trong báo cáo. */
  industries: { id: string; name: string }[]
}

/** POST /api/analyses/{id}/scenarios */
export type ScenarioRequest = {
  /** null khi bài không nêu mức độ. */
  magnitude: number | null
  /** Ít nhất một, khi báo cáo có đối tượng. */
  targetIds: string[]
  exemptIndustryIds: string[]
}

export type ScenarioResult = {
  /** Đủ mọi đối tượng của báo cáo gốc. score theo thang bản gốc, có thể lớn hơn 1; 0 là không còn bị ảnh hưởng. */
  scores: { exposureId: string; score: number }[]
}
