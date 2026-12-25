/**
 * Hợp đồng của trang Theo dõi trực tiếp (spec 017 mục 2 và 4). Chỉ quản trị viên.
 * Thời điểm: chuỗi ISO 8601 UTC. Tiền tính bằng USD.
 */
import type { AnalysisStep } from './analysis.types'
import type { EventFamily } from './workspace.types'

export type LiveStatus = 'WAITING' | 'RUNNING' | 'DONE' | 'FAILED' | 'STOPPED'

export type LiveRun = {
  id: string
  origin: 'USER' | 'SYSTEM'
  family: EventFamily | null
  status: LiveStatus
  /** RUNNING: bước đang làm. FAILED, STOPPED: bước dừng lại. WAITING, DONE: null. */
  step: AnalysisStep | null
  startedAt: string | null
  /** RUNNING: thời gian đã chạy tính tới lúc trả lời. Đã kết thúc: tổng thời gian. */
  durationMs: number | null
  costUsd: number
  /** Chỉ true ở bước Viết báo cáo, khi có model dự phòng và chưa dùng. */
  canUseBackup: boolean
}

/** GET /api/admin/live. POST stop, use-backup, move-first và hold cũng trả kiểu này. */
export type AdminLive = {
  holding: boolean
  maxConcurrent: number
  running: LiveRun[]
  /** Theo thứ tự sẽ chạy. */
  waiting: LiveRun[]
  /** Mới kết thúc trước, tối đa 10. */
  ended: LiveRun[]
}

export type LiveActor = 'AI' | 'ALGORITHM' | 'EXTERNAL' | 'SYSTEM' | 'ADMIN'

/** Mã việc trong nhật ký. Giao diện dịch thành câu; mã lạ hiện câu chung. */
export type LiveCode =
  | 'SOURCE_FETCHED'
  | 'RELATED_SEARCHED'
  | 'RELATED_FETCHED'
  | 'EVENT_EXTRACTED'
  | 'ENTITIES_LINKED'
  | 'PATHS_PROPAGATED'
  | 'WRITE_STARTED'
  | 'WRITE_PART_DONE'
  | 'CITATIONS_CHECKING'
  | 'CITATIONS_CHECKED'
  | 'REPORT_LOCKED'
  | 'LLM_REJECTED'
  | 'LLM_RETRY_FAILED'
  | 'BACKUP_AUTO'
  | 'RUN_FAILED'
  | 'BACKUP_BY_ADMIN'
  | 'STOPPED_BY_ADMIN'
  | 'REMOVED_BY_ADMIN'

/** GET /api/admin/live/{id}/events?after=<seq> trả { items }, cũ trước. */
export type LiveEvent = {
  /** Tăng dần trong một bài, không đổi sau khi đã phát. */
  seq: number
  /** Tính từ lúc bài bắt đầu chạy. */
  atMs: number
  step: AnalysisStep
  actor: LiveActor
  code: string
  /** Bài USER không có params lộ nội dung. */
  params: Record<string, string | number>
  model: string | null
  tokens: { in: number; out: number } | null
  costUsd: number | null
  failed: boolean
}
