import { request } from '@/services/api/client'
import type { AnalysisDetail } from '@/types/analysis.types'

/**
 * Chi tiết một phân tích, dùng cho cả ba trạng thái: đang chạy, lỗi, xong.
 * Mở được phân tích của chính người dùng và phân tích hệ thống tạo từ tin nóng.
 * 404 NOT_FOUND cho cả mã không tồn tại lẫn phân tích của người khác, cố ý giống hệt nhau.
 */
export function getAnalysis(id: string) {
  return request<AnalysisDetail>(`/analyses/${encodeURIComponent(id)}`, { auth: true })
}
