import { request } from '@/services/api/client'
import type { ScenarioOptions, ScenarioRequest, ScenarioResult } from '@/types/scenario.types'

const path = (id: string) => `/analyses/${encodeURIComponent(id)}`

/**
 * Tham số chỉnh được của một phân tích. Quyền xem và 404 giống getAnalysis;
 * 409 SCENARIO_NOT_SUPPORTED cho họ Khác hoặc phân tích chưa xong.
 */
export function getScenarioOptions(id: string) {
  return request<ScenarioOptions>(`${path(id)}/scenario-options`, { auth: true })
}

/** Tính lại điểm theo giả định. Không lưu gì, không trừ lượt. */
export function postScenario(id: string, body: ScenarioRequest) {
  return request<ScenarioResult>(`${path(id)}/scenarios`, { method: 'POST', body, auth: true })
}
