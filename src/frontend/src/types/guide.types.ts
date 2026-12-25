import type { EventFamily } from './workspace.types'

/** Hợp đồng dữ liệu của spec 018, mục 5. */
export type GuideTask = 'EXTRACT_EVENT' | 'WRITE_REPORT' | 'HOT_SUMMARY'
export type GuideFamily = Exclude<EventFamily, 'OTHER'>
export type GuideReader = 'BEGINNER' | 'GENERAL' | 'EXPERIENCED'
export type GuideLength = 'SHORT' | 'MEDIUM' | 'LONG'
export type GuideExample = { good: string; bad: string }

export type Guide = {
  main: string
  families: Partial<Record<GuideFamily, string>>
  /** Khóa cố định theo từng việc, xem features/admin/guide/tasks.ts. */
  items: Record<string, string>
  reader: GuideReader | null
  length: GuideLength | null
  /** Tối đa 3. */
  examples: GuideExample[]
}

/** value là tỉ lệ 0 đến 1. sample là số báo cáo (CITATION) hoặc số bài (FIELD) đã đo. */
export type GuideQuality = { kind: 'CITATION' | 'FIELD'; value: number; sample: number } | null

export type GuideVersion = {
  version: number
  /** ISO 8601. Chuỗi rỗng khi lịch sử mẫu không ghi ngày. */
  at: string
  guide: Guide
  restoredFrom: number | null
  quality: GuideQuality
}

/** GET /api/admin/guides */
export type GuideSummary = {
  task: GuideTask
  version: number
  at: string
  quality: GuideQuality
}

/** Số liệu để ước chi phí. Spec 018 chưa có trường này, xem api-theo-man-hinh.md mục Phiên 15. */
export type GuideUsage = {
  /** Lượt gọi AI của việc này, quy ra 30 ngày từ số đã gọi trong `days` ngày. */
  callsPerMonth: number
  days: number
  inputUsdPerMillion: number
  /** Giá một lần thử (hai lượt gọi). null khi chưa có lượt nào để ước. */
  testCostUsd: number | null
}

/** GET /api/admin/guides/{task} */
export type GuideDetail = {
  current: number
  versions: GuideVersion[]
  rules: string[]
  usage: GuideUsage
}

/** POST /api/admin/guides/{task}/preview */
export type GuidePreview = { text: string; tokens: number }

export type GuideSampleId = 's1' | 's2' | 's3'

/** POST /api/admin/guides/{task}/test: bài mẫu của hệ thống hoặc bài tự dán, không cả hai. */
export type GuideTestBody = { guide: Guide } & ({ sampleId: GuideSampleId } | { text: string })

export type GuideScore =
  | { kind: 'CITATION'; cited: number; total: number }
  /** correct là null với bài tự dán: không có đáp án để chấm. */
  | { kind: 'FIELD'; correct: number | null; filled: number; total: number }
  | { kind: 'SENTENCES'; total: number }

export type GuideOutput = {
  /** Viết báo cáo, Tóm tắt tin nóng: từng câu. */
  sentences?: string[]
  /** Trích sự kiện: khóa như Guide.items, chuỗi rỗng là để trống. */
  fields?: Record<string, string>
  score: GuideScore
  seconds: number
  costUsd: number | null
}

export type GuideTestResult = {
  testId: string
  draft: GuideOutput
  /** version: phiên bản đang dùng lúc máy chủ chạy thử. */
  current: GuideOutput & { version: number }
}

/** POST /api/admin/guides/{task}/versions */
export type GuidePublishBody = { baseVersion: number; guide: Guide } & (
  { testId: string } | { restoredFrom: number }
)
