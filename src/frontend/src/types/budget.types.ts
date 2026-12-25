import type { BudgetConfig } from './admin.types'

/** `field` là đường dẫn trong cấu hình, vd `dailyUsd`, `rungs.WARN.percent`. */
export type BudgetChange = {
  field: string
  from: number | boolean | null // null: lần đặt ngân sách đầu tiên
  to: number | boolean
}

export type BudgetHistoryEntry = {
  id: string
  at: string
  by: string
  kind: 'CONFIG' | 'AUTO_PAUSE' | 'AUTO_RESUME'
  version: number | null // chỉ với CONFIG
  before: BudgetConfig | null // để khôi phục; null ở lần đặt đầu và với bật/tắt tự phân tích
  changes: BudgetChange[]
}

/** GET, PUT /api/admin/costs/budget và POST /api/admin/costs/auto-analysis cùng trả kiểu này. */
export type BudgetState = {
  version: number // 0: chưa đặt lần nào
  config: BudgetConfig | null
  autoPaused: boolean
  history: BudgetHistoryEntry[] // mới nhất trước
}
