/**
 * Hợp đồng dữ liệu của "Gói và sử dụng" (spec 019 mục 6).
 * Thời điểm: chuỗi ISO 8601 UTC. Ngày không có giờ: 'YYYY-MM-DD' theo UTC. Tiền: số nguyên đồng.
 */
import type { EventFamily } from './workspace.types'

export type PlanId = 'FREE' | 'PERSONAL' | 'PRO'

/** GET /api/plans (công khai). */
export type Plan = {
  id: PlanId
  perDay: number
  perCycle: number
  netVnd: number
  taxVnd: number
}

export type BillingStatus = 'ACTIVE' | 'PAST_DUE' | 'ENDING' | 'PENDING'

/** GET /api/me/billing. */
export type Billing = {
  /** Gói đã đăng ký. Khi PAST_DUE, hạn mức đang dùng lấy từ quota, không lấy từ đây. */
  plan: PlanId
  status: BillingStatus
  /** `from` và `to` đều tính cả ngày đó. */
  cycle: { from: string; to: string; carried: number }
  /** Lần thu kế tiếp hoặc gói đã hẹn. */
  next: { plan: PlanId; at: string; amountVnd: number } | null
  /** Gói đang chờ cổng xác nhận tiền. Khác null chỉ khi `status` là PENDING. */
  pendingPlan: PlanId | null
  /** Ngày thu lại khi PAST_DUE. */
  retries: string[]
  card: { last4: string; expires: string } | null
  totalPaidVnd: number
  /** Số hóa đơn đã trả, tức số hóa đơn nằm trong totalPaidVnd. */
  invoiceCount: number
  /** Lần trả tiền gần nhất do người dùng làm, để báo kết quả khi quay lại từ cổng. */
  lastPayment: PaymentAttempt | null
}

/** Một lần người dùng trả tiền ở cổng. `at` là lúc cổng nhận tiền hoặc từ chối. */
export type PaymentAttempt = {
  id: string
  plan: PlanId
  amountVnd: number
  status: 'PENDING' | 'PAID' | 'DECLINED'
  at: string
}

/** POST /api/me/billing/quote. Mọi số do backend tính. */
export type Quote = {
  quoteId: string
  plan: PlanId
  /** Trả hôm nay, đã gồm thuế. 0 khi hạ gói hoặc hủy. */
  amountVnd: number
  taxVnd: number
  /** Nâng gói: kỳ mới. Hạ hoặc hủy: kỳ đang dùng, tới hết `to`. */
  cycle: { from: string; to: string }
  /** Số lượt còn lại của gói cũ được chuyển sang kỳ mới. */
  carried: number
  /** Lần thu sau. null khi không thu nữa. */
  next: { at: string; amountVnd: number } | null
  expiresAt: string
}

/** GET, PUT /api/me/billing/buyer (phiên 19). */
export type Buyer = {
  kind: 'PERSON' | 'COMPANY'
  name: string
  email: string
  taxId: string
  address: string
}

/** GET /api/me/invoices (phiên 19). Mỗi lần thu tạo một bản ghi. */
export type Invoice = {
  id: string
  at: string
  plan: PlanId
  cycle: { from: string; to: string }
  lines: { kind: 'PLAN' | 'TAX'; amountVnd: number }[]
  totalVnd: number
  refundedVnd: number
  status: 'PAID' | 'UNPAID' | 'REFUNDED' | 'PARTLY_REFUNDED'
  /** Chụp lại lúc xuất, không đổi theo hồ sơ. */
  buyer: Buyer
  events: { at: string; kind: 'CREATED' | 'DECLINED' | 'PAID' | 'REFUNDED'; note: string | null }[]
}

/** GET, PUT /api/me/billing/settings. */
export type BillingSettings = {
  notifyNear: boolean
  notifyOut: boolean
  notifyBefore: boolean
  selfLimit: number | null
}

export type UsageOrigin = 'URL' | 'TEXT' | 'HOT_NEWS' | 'RETRY'

export type UsageOutcome =
  'COMPLETED' | 'NOT_POLICY_NEWS' | 'FETCH_FAILED' | 'INTERNAL' | 'STOPPED' | 'REUSED'

/** Một dòng của sổ lượt. Số lượt bị trừ là tổng các `events` đổi dấu. */
export type UsageEntry = {
  id: string
  analysisId: string | null
  at: string
  title: string
  origin: UsageOrigin
  family: EventFamily | null
  /** null: bài đang chạy, đã trừ lượt nhưng chưa có kết quả. */
  outcome: UsageOutcome | null
  events: { at: string; amount: -1 | 1 }[]
  /** Số lượt còn lại trong kỳ của dòng này, ngay sau dòng này. */
  remaining: number
}

export type UsageSplit = 'ORIGIN' | 'FAMILY' | 'OUTCOME'

/** GET /api/me/usage?cycle=<from>. Bỏ `cycle` thì là kỳ hiện tại. */
export type Usage = {
  cycle: { from: string; to: string; limit: number }
  plan: PlanId
  paidVnd: number
  charged: number
  sent: number
  refunded: number
  /** Số lượt dự kiến dùng tới cuối kỳ. null: chưa đủ dữ liệu hoặc kỳ đã qua. */
  forecast: number | null
  days: { date: string; sent: number; charged: number }[]
  splits: Record<UsageSplit, { key: string; count: number }[]>
  cycles: { from: string; to: string }[]
}
