import { request } from '@/services/api/client'
import type {
  AnalysisQuota,
  ClusterArticle,
  AnalysisSummary,
  HotNews,
  ItemList,
  LedgerResult,
  Milestone,
  NewAnalysisRequest,
  StorySummary,
} from '@/types/workspace.types'

// Các hàm gọi API của trang Tổng quan.
// Mỗi khối trên trang gọi một hàm riêng, để một khối lỗi không kéo cả trang lỗi.
// Chế độ mock (`pnpm dev:mock`) trả dữ liệu từ src/mocks/workspaceMock.ts.

/** Hạn mức dán bài trong ngày. */
export function getQuota() {
  return request<AnalysisQuota>('/me/quota', { auth: true })
}

/** Phân tích gần nhất của người dùng, mới nhất trước. */
export async function getRecentAnalyses(limit = 5) {
  const page = await request<ItemList<AnalysisSummary>>(`/me/analyses?limit=${limit}`, {
    auth: true,
  })
  return page.items
}

/**
 * Gửi một bài để phân tích. Backend trả 202 kèm phân tích ở trạng thái PROCESSING.
 * Lỗi: 400 VALIDATION_FAILED (details theo trường url/text), 429 QUOTA_EXCEEDED.
 * 429 kèm header Retry-After (số giây tới lúc có lượt mới) theo chuẩn HTTP; frontend chưa cần đọc.
 */
export function submitAnalysis(input: NewAnalysisRequest) {
  return request<AnalysisSummary>('/me/analyses', { method: 'POST', body: input, auth: true })
}

/** Tin nóng: dữ liệu chung, không cần đăng nhập. */
export function getHotNews(limit = 3) {
  return request<HotNews>(`/news/hot?limit=${limit}`, { auth: true })
}

/** Các bài trong một cụm tin nóng, mới đăng trước. Gọi khi người dùng mở danh sách. */
export async function getClusterArticles(clusterId: string, limit = 100) {
  const page = await request<ItemList<ClusterArticle>>(
    `/news/hot/${encodeURIComponent(clusterId)}/articles?limit=${limit}`,
    { auth: true },
  )
  return page.items
}

/** AI tóm tắt một cụm tin nóng. 404 khi không bài nào có mô tả, 503 khi AI lỗi. */
export function getStorySummary(clusterId: string) {
  return request<StorySummary>(`/news/hot/${encodeURIComponent(clusterId)}/summary`, {
    auth: true,
  })
}

/** Kết quả chấm điểm mới nhất của các phân tích thuộc người dùng. */
export async function getLedgerResults(limit = 3) {
  const page = await request<ItemList<LedgerResult>>(`/me/ledger-results?limit=${limit}`, {
    auth: true,
  })
  return page.items
}

/** Mốc từ hôm nay trở đi, gần nhất trước. */
export async function getUpcomingMilestones(limit = 5) {
  const page = await request<ItemList<Milestone>>(`/me/milestones?limit=${limit}`, { auth: true })
  return page.items
}
