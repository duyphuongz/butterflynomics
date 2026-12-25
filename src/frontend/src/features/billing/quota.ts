import type { AnalysisQuota } from '@/types/workspace.types'

/** Mức đang chặn: gói không có lượt ngày nào, kỳ, ngày của gói, hoặc giới hạn tự đặt. */
export type BlockReason = 'CLOSED' | 'CYCLE' | 'DAY' | 'SELF'

export type QuotaState = {
  /** Còn gửi được hôm nay: mức thấp nhất trong ba mức. */
  left: number
  /** Trần hôm nay: hạn mức ngày của gói hoặc giới hạn tự đặt nếu thấp hơn. */
  dayLimit: number
  reason: BlockReason | null
  /** Lúc gửi lại được. Chỉ có nghĩa khi đã bị chặn. */
  availableAt: string
}

/** Backend thật chưa trả `cycle` và `selfLimit`: khi thiếu thì chỉ còn hạn mức ngày. */
export function quotaState(quota: AnalysisQuota): QuotaState {
  const { limit, used, resetsAt, cycle, selfLimit } = quota
  const dayLimit = Math.min(limit, selfLimit ?? limit)
  const cycleLeft = cycle ? cycle.limit - cycle.used : Infinity
  const left = Math.max(0, Math.min(dayLimit - used, cycleLeft))
  // Quản trị viên đặt hạn mức ngày của gói bằng 0: sang ngày mai cũng không gửi được.
  const reason =
    left > 0
      ? null
      : limit <= 0
        ? 'CLOSED'
        : cycleLeft <= 0
          ? 'CYCLE'
          : used >= limit
            ? 'DAY'
            : 'SELF'
  return {
    left,
    dayLimit,
    reason,
    availableAt: reason === 'CYCLE' && cycle ? cycle.endsAt : resetsAt,
  }
}
