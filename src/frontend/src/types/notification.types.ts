import type { ProviderId } from '@/types/provider.types'

export type NotificationKind = 'REPORT_DONE' | 'ANALYSIS_FAILED' | 'PROVIDER' | 'COST' | 'BILLING'
export type NotificationTarget =
  | { page: 'ANALYSIS'; id: string }
  | { page: 'LIVE'; id: string }
  | { page: 'PROVIDER'; id: ProviderId }
  | { page: 'COST' }
  | { page: 'BILLING' }
export type Notification = {
  id: string
  kind: NotificationKind
  params: Record<string, string | number>
  target: NotificationTarget | null
  at: string
  read: boolean
}
/** Người thường chỉ có hai loại đầu. Loại BILLING chỉnh ở trang Gói và sử dụng. */
export type NotificationSettings = {
  REPORT_DONE: boolean
  ANALYSIS_FAILED: boolean
  PROVIDER?: boolean
  COST?: boolean
}
export type NotificationPage = { items: Notification[]; unread: number }
