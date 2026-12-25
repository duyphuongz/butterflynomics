import { billingContent } from '@/features/billing/content'
import { fullDate } from '@/features/billing/format'
import type { Language } from '@/hooks/useLanguage'
import type { Notification } from '@/types/notification.types'

export const notificationContent = {
  vi: {
    title: 'Thông báo',
    unread: (n: number) => `Thông báo, ${n} chưa đọc`,
    readAll: 'Đã đọc hết',
    settings: 'Chọn loại thông báo',
    settingsTitle: 'Nhận thông báo về',
    done: 'Xong',
    empty: 'Chưa có thông báo nào.',
    loading: 'Đang tải thông báo…',
    error: 'Không tải được thông báo.',
    saveError: 'Không lưu được thay đổi.',
    retry: 'Thử lại',
    close: 'Đóng thông báo',
    notRead: 'Chưa đọc',
    billingLink: 'Quản lý nhắc nhở tại Gói và sử dụng',
    kinds: {
      REPORT_DONE: 'Báo cáo xong',
      ANALYSIS_FAILED: 'Bài lỗi',
      JOB: 'Job nền lỗi hoặc quá hạn',
      PROVIDER: 'API lỗi hoặc tạm dừng',
      COST: 'Chi phí chạm ngưỡng',
      BILLING: 'Gói và thanh toán',
    },
  },
  en: {
    title: 'Notifications',
    unread: (n: number) => `Notifications, ${n} unread`,
    readAll: 'Mark all read',
    settings: 'Choose notification types',
    settingsTitle: 'Notify me about',
    done: 'Done',
    empty: 'No notifications yet.',
    loading: 'Loading notifications…',
    error: 'Could not load notifications.',
    saveError: 'Could not save changes.',
    retry: 'Try again',
    close: 'Close notification',
    notRead: 'Unread',
    billingLink: 'Manage reminders in Plan and usage',
    kinds: {
      REPORT_DONE: 'Report complete',
      ANALYSIS_FAILED: 'Analysis failed',
      JOB: 'Background job failed or overdue',
      PROVIDER: 'API error or paused',
      COST: 'Cost threshold reached',
      BILLING: 'Plan and billing',
    },
  },
} as const
const num = (value: Param) => Number(value ?? 0)
type Param = string | number | undefined

const vi = {
  reportDone: 'Báo cáo đã xong',
  failed: 'Phân tích bị lỗi',
  failures: {
    NOT_POLICY_NEWS: 'Bài không phải tin chính sách',
    FETCH_FAILED: 'Không đọc được link',
    STOPPED: 'Phân tích đã bị dừng',
  } as Record<string, string>,
  runFailed: (id: Param) => `Phân tích ${id} bị lỗi`,
  system: 'Hệ thống tự chạy',
  user: 'Người dùng gửi',
  jobs: {
    NEWS_COLLECT: 'Thu thập tin',
    SCORE: 'Chấm điểm',
    SEC_INGEST: 'Nhập dữ liệu SEC',
    BACKTEST: 'Backtest',
  } as Record<string, string>,
  jobFailed: (name: string) => `${name} bị lỗi`,
  jobOverdue: (name: string) => `${name} quá hạn`,
  jobDetail: 'Xem ở Tổng quan hệ thống',
  providers: {
    gemini: 'Gemini',
    tinyfish: 'TinyFish',
    sec: 'SEC EDGAR',
    price: 'Nguồn giá cổ phiếu',
  } as Record<string, string>,
  providerError: (name: string) => `${name} đang lỗi`,
  providerPaused: (name: string) => `${name} đang tạm dừng`,
  providerDetail: 'Xem ở Cấu hình API',
  cost: (percent: Param) => `Chi phí API đã chạm ${percent}% ngân sách`,
  costDetail: (spent: string, budget: string) => `Đã tốn ${spent} trên ${budget} của tháng`,
  near: 'Sắp hết lượt của kỳ',
  out: 'Đã hết lượt',
  used: (used: Param, limit: Param) => `Đã dùng ${used}/${limit} lượt`,
  before: (amount: string) => `Sắp thu ${amount}`,
  beforeDetail: (date: string) => `Ngày ${date}`,
  pastDue: (amount: string) => `Chưa thu được ${amount}`,
  pastDueDetail: 'Xem cách trả ở Gói và sử dụng',
  paid: (amount: string) => `Đã nhận ${amount}`,
  paidBack: (amount: string) => `Đã hoàn ${amount}`,
}
const en: typeof vi = {
  reportDone: 'Report ready',
  failed: 'Analysis failed',
  failures: {
    NOT_POLICY_NEWS: 'Article is not policy news',
    FETCH_FAILED: 'Could not read the link',
    STOPPED: 'The analysis was stopped',
  },
  runFailed: (id) => `Analysis ${id} failed`,
  system: 'Started by the system',
  user: 'Submitted by a user',
  jobs: {
    NEWS_COLLECT: 'News collection',
    SCORE: 'Scoring',
    SEC_INGEST: 'SEC ingestion',
    BACKTEST: 'Backtest',
  },
  jobFailed: (name) => `${name} failed`,
  jobOverdue: (name) => `${name} is overdue`,
  jobDetail: 'See System overview',
  providers: {
    gemini: 'Gemini',
    tinyfish: 'TinyFish',
    sec: 'SEC EDGAR',
    price: 'Stock price feed',
  },
  providerError: (name) => `${name} is failing`,
  providerPaused: (name) => `${name} is paused`,
  providerDetail: 'See API settings',
  cost: (percent) => `API costs reached ${percent}% of the budget`,
  costDetail: (spent, budget) => `Spent ${spent} of ${budget} this month`,
  near: 'Almost out of analyses this cycle',
  out: 'No analyses left',
  used: (used, limit) => `Used ${used}/${limit}`,
  before: (amount) => `${amount} will be charged soon`,
  beforeDetail: (date) => `On ${date}`,
  pastDue: (amount) => `Could not charge ${amount}`,
  pastDueDetail: 'See how to pay in Plan and usage',
  paid: (amount) => `Received ${amount}`,
  paidBack: (amount) => `Refunded ${amount}`,
}

/** Câu của một thông báo. `bad`: việc cần chú ý, dùng cho màu biểu tượng. */
export function notificationText(
  { kind, params: p }: Notification,
  lang: Language,
): { title: string; detail: string; bad: boolean } {
  const t = { vi, en }[lang]
  const kinds = notificationContent[lang].kinds
  const usd = (value: Param) => `$${num(value).toFixed(2)}`
  const amount = billingContent[lang].money(num(p.amountVnd))
  const origin = p.origin === 'USER' ? t.user : t.system
  const good = (title: string, detail: string) => ({ title, detail, bad: false })
  const bad = (title: string, detail: string) => ({ title, detail, bad: true })
  switch (kind) {
    case 'REPORT_DONE':
      return good(t.reportDone, String(p.title))
    case 'ANALYSIS_FAILED':
      return p.runId
        ? bad(t.runFailed(p.runId), origin)
        : bad(t.failures[String(p.failure)] ?? t.failed, String(p.title))
    case 'JOB': {
      const name = t.jobs[String(p.job)] ?? String(p.job)
      return bad(p.state === 'OVERDUE' ? t.jobOverdue(name) : t.jobFailed(name), t.jobDetail)
    }
    case 'PROVIDER': {
      const name = t.providers[String(p.provider)] ?? String(p.provider)
      return bad(
        p.state === 'PAUSED' ? t.providerPaused(name) : t.providerError(name),
        t.providerDetail,
      )
    }
    case 'COST':
      return bad(t.cost(p.percent), t.costDetail(usd(p.spentUsd), usd(p.budgetUsd)))
    case 'BILLING':
      switch (p.event) {
        case 'NEAR':
          return good(t.near, t.used(p.used, p.limit))
        case 'OUT':
          return bad(t.out, t.used(p.used, p.limit))
        case 'BEFORE':
          return good(t.before(amount), t.beforeDetail(fullDate(String(p.date))))
        case 'PAST_DUE':
          return bad(t.pastDue(amount), t.pastDueDetail)
        case 'PAID':
          return good(t.paid(amount), kinds.BILLING)
        case 'REFUNDED':
          return good(t.paidBack(amount), kinds.BILLING)
      }
  }
  return good(kinds[kind], '')
}
