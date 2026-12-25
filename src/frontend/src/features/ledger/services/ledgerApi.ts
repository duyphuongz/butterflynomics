import { request } from '@/services/api/client'
import type { AnalysisDetail } from '@/types/analysis.types'
import type { LedgerPage, LedgerSummary } from '@/types/ledger.types'
export const getLedgerSummary = () => request<LedgerSummary>('/ledger/summary')
/** Kết quả chấm và báo cáo đã khóa của một bài trong sổ. Công khai, không gửi token. */
export const getLedgerAnalysis = (id: string) =>
  request<Extract<AnalysisDetail, { status: 'COMPLETED' }>>(`/ledger/${encodeURIComponent(id)}`)
export function getLedger(params: URLSearchParams, cursor?: string) {
  const query = new URLSearchParams(params)
  query.set('limit', '20')
  if (cursor) query.set('cursor', cursor)
  return request<LedgerPage>(`/ledger?${query}`)
}
