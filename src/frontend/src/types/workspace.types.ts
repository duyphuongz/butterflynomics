/**
 * Hợp đồng dữ liệu của trang Tổng quan.
 * Đây là bản nháp hợp đồng API: backend thật sẽ trả đúng các kiểu này. Đổi kiểu ở đây
 * thì phải đổi cùng lúc ở backend giả (src/mocks/workspaceMock.ts) và backend thật.
 * Thời điểm: chuỗi ISO 8601 UTC. Ngày không có giờ: 'YYYY-MM-DD'.
 */

/** Họ sự kiện chính sách (proposal mục 5.2). OTHER: chưa có mô hình truyền dẫn. */
export type EventFamily = 'TRADE' | 'EXPORT_CONTROL' | 'INTEREST_RATE' | 'OTHER'

export type AnalysisStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED'

/** Lý do một phân tích thất bại. */
export type AnalysisFailure = 'FETCH_FAILED' | 'NOT_POLICY_NEWS' | 'INTERNAL'

export type AnalysisSource =
  { type: 'URL'; url: string; publisher: string | null } | { type: 'TEXT' }

/** Kết quả chấm của sổ dự đoán (proposal mục 12.3). null khi phân tích chưa COMPLETED. */
export type AnalysisScoring =
  | { state: 'PENDING' }
  | { state: 'SCORED'; scoredAt: string; directionalHits: number; evaluatedCount: number }

/** Một dòng trong "Phân tích gần đây". */
export type AnalysisSummary = {
  id: string
  /** Tiêu đề bài báo; với văn bản dán là tiêu đề do hệ thống trích. */
  title: string
  source: AnalysisSource
  /** null khi chưa trích xong sự kiện. */
  family: EventFamily | null
  status: AnalysisStatus
  createdAt: string
  completedAt: string | null
  failure: AnalysisFailure | null
  scoring: AnalysisScoring | null
}

/** Hạn mức dán bài trong ngày (reset lúc 00:00 UTC). */
export type AnalysisQuota = {
  limit: number
  used: number
  resetsAt: string
}

/** Body của POST /api/me/analyses. */
export type NewAnalysisRequest = { type: 'URL'; url: string } | { type: 'TEXT'; text: string }

export type HeatLevel = 'RISING' | 'HOT' | 'VERY_HOT'

/** Một cụm tin nóng (proposal mục 8). */
export type HotCluster = {
  id: string
  title: string
  family: EventFamily
  heat: HeatLevel
  articleCount: number
  sourceCount: number
  firstSeenAt: string
  /** Bài đại diện, dùng cho nút "Phân tích tin này". */
  representativeUrl: string
  /** Ảnh bìa, link tới máy chủ bên ngoài. null thì dùng ảnh chủ đề. */
  imageUrl: string | null
  /** Có giá trị khi hệ thống đã tự phân tích cụm này. */
  analysisId: string | null
}

/**
 * Một bài báo trong cụm tin nóng (GET /api/news/hot/{clusterId}/articles).
 * Ảnh là link do nguồn tin trả về, hệ thống không lưu ảnh.
 */
export type ClusterArticle = {
  id: string
  /** Tiêu đề gốc của bài, không dịch. */
  title: string
  publisher: string
  url: string
  publishedAt: string
  /** null thì dùng ảnh chủ đề. */
  imageUrl: string | null
}

export type HotNews = {
  items: HotCluster[]
  /** Lần cuối pipeline tin nóng chạy. */
  updatedAt: string
}

/** Một kết quả chấm điểm vừa có của phân tích thuộc người dùng. */
export type LedgerResult = {
  analysisId: string
  title: string
  family: EventFamily
  scoredAt: string
  /** Cửa sổ chấm, tính bằng ngày giao dịch (ngày sàn mở cửa). */
  windowTradingDays: number
  /** Số công ty được chấm (thường là top 10 của bảng xếp hạng). */
  evaluatedCount: number
  /** Số công ty có lợi suất bất thường đúng chiều hệ thống dự kiến. */
  directionalHits: number
}

export type MilestoneKind = 'EFFECTIVE' | 'DEADLINE' | 'OTHER'

/** Mốc sắp tới, lấy từ sự kiện trong các phân tích của người dùng. */
export type Milestone = {
  id: string
  analysisId: string
  analysisTitle: string
  kind: MilestoneKind
  /** 'YYYY-MM-DD' */
  date: string
  description: string
}

/** Danh sách trả về từ API: luôn bọc trong items để sau này thêm phân trang. */
export type ItemList<T> = { items: T[] }
