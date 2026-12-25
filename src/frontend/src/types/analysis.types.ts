/**
 * Hợp đồng dữ liệu của trang đọc bản phân tích (spec 011): GET /api/analyses/{id}.
 * Bản phân tích đã khóa là bất biến, nên mọi thứ cần để đọc nằm sẵn trong một response.
 * Thời điểm: chuỗi ISO 8601 UTC. Ngày không có giờ: 'YYYY-MM-DD'.
 */
import type { HitCount, ScoreWindow } from './ledger.types'
import type { AnalysisFailure, AnalysisSummary, MilestoneKind } from './workspace.types'

/** Bước đang chạy của pipeline (proposal mục 9.1). */
export type AnalysisStep = 'READ' | 'EXTRACT' | 'PROPAGATE' | 'WRITE' | 'VERIFY'

type DetailBase = Omit<AnalysisSummary, 'status' | 'failure' | 'completedAt'> & {
  /** SYSTEM: hệ thống tự tạo từ tin nóng, mọi người đã đăng nhập đều mở được. */
  origin: 'USER' | 'SYSTEM'
}

export type AnalysisDetail =
  /** step = null: còn đang chờ tới lượt xử lý. */
  | (DetailBase & { status: 'PROCESSING'; step: AnalysisStep | null })
  | (DetailBase & { status: 'FAILED'; completedAt: string; failure: AnalysisFailure })
  /** completedAt cũng là thời điểm khóa bản phân tích. */
  | (DetailBase & {
      status: 'COMPLETED'
      completedAt: string
      report: AnalysisReport
      /** Chi tiết điểm (spec 013). null khi chưa chấm; backend thật chưa trả trường này. */
      score: ScoreDetail | null
    })

export type ScoreDetail = {
  scoredAt: string
  window: ScoreWindow
  /** Theo thứ hạng trong báo cáo. Hướng dự kiến lấy từ ranking của báo cáo. */
  companies: { exposureId: string; abnormalReturnPct: number; hit: boolean }[]
  /** null: không tính được cách đơn giản cho sự kiện này. */
  baseline: HitCount | null
}

/** Một câu nhận định. citationIds rỗng: hiển thị nhãn "Suy đoán". */
export type Claim = { text: string; citationIds: string[] }

export type AnalysisReport = {
  /** Ngôn ngữ của nội dung báo cáo. Đoạn trích bằng chứng có ngôn ngữ riêng. */
  language: 'vi'
  summary: Claim[]
  event: ReportEvent
  coverage: Coverage
  mechanisms: { channel: Channel; claims: Claim[] }[]
  /** null khi họ sự kiện là OTHER. Mỗi danh sách xếp điểm giảm dần. */
  ranking: { adverse: Exposure[]; beneficial: Exposure[] } | null
  similarEvents: SimilarEvent[]
  caveats: Claim[]
  watchlist: { kind: MilestoneKind; date: string | null; description: Claim }[]
  /** Thứ tự trong mảng quyết định số trích dẫn: phần tử đầu là [1]. */
  citations: Citation[]
  sources: SourceDocument[]
}

/** Trường null: bài không nêu. */
export type ReportEvent = {
  eventType: string
  actor: string | null
  targets: string[]
  magnitude: string | null
  /** 'YYYY-MM-DD' */
  announcedAt: string | null
  /** 'YYYY-MM-DD' */
  effectiveAt: string | null
}

export type Coverage = {
  matched: number
  total: number
  /** Đối tượng của sự kiện chưa có trong dữ liệu. */
  missing: string[]
  confidence: 'LOW' | 'MEDIUM' | 'HIGH'
  /** Đồ thị tính tới ngày này, 'YYYY-MM-DD'. */
  graphAsOf: string
}

export type Channel = 'REVENUE' | 'COST' | 'COMPETITION' | 'SUPPLY' | 'FINANCING'

export type Exposure = {
  id: string
  kind: 'COMPANY' | 'INDUSTRY'
  name: string
  ticker: string | null
  /** 0 đến 1, so với đối tượng có điểm cao nhất trong bản phân tích. */
  score: number
  channel: Channel
  explanation: Claim
  path: PathEdge[]
}

export type RelationType =
  | 'REVENUE_FROM'
  | 'SOURCES_FROM'
  | 'SUPPLIES'
  | 'PRODUCES'
  | 'IN_INDUSTRY'
  | 'TARGETS'
  | 'DEBT_SENSITIVITY'

/**
 * Một chặng trên đường lan truyền. Mọi chặng bắt buộc có bằng chứng.
 * from → to theo chiều tác động lan đi, có thể ngược chiều cạnh trong đồ thị.
 * Các chặng nối liền nhau: to của chặng trước là from của chặng sau.
 */
export type PathEdge = { from: string; to: string; relation: RelationType; citationId: string }

export type SimilarEvent = {
  id: string
  title: string
  /** 'YYYY-MM-DD' */
  date: string
  similarity: Claim
  reaction: Claim
}

export type Citation = {
  id: string
  sourceId: string
  /** Đoạn trích ngắn, nguyên văn, không dịch. */
  excerpt: string
  /** Mã ngôn ngữ của đoạn trích, ví dụ 'en'. */
  language: string
  /** Vị trí trong tài liệu, ví dụ tên mục. */
  location: string | null
}

export type SourceDocument = {
  id: string
  title: string
  publisher: string | null
  /** 'YYYY-MM-DD' */
  publishedAt: string | null
  /** null khi nguồn là văn bản người dùng dán. */
  url: string | null
}
