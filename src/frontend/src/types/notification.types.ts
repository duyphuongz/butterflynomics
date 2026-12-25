import type { ProviderId } from '@/types/provider.types'

/**
 * Người dùng: REPORT_DONE, ANALYSIS_FAILED, BILLING, đều của chính họ.
 * Quản trị viên: ANALYSIS_FAILED (mọi bài), JOB, PROVIDER, COST. Chỉ sự kiện hệ thống.
 */
export type NotificationKind =
  'REPORT_DONE' | 'ANALYSIS_FAILED' | 'JOB' | 'PROVIDER' | 'COST' | 'BILLING'
export type NotificationTarget =
  | { page: 'ANALYSIS'; id: string }
  | { page: 'LIVE'; id: string }
  | { page: 'SYSTEM' }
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
/** Chỉ có các loại của vai trò đó. Loại BILLING chỉnh ở trang Gói và sử dụng. */
export type NotificationSettings = Partial<Record<Exclude<NotificationKind, 'BILLING'>, boolean>>
export type NotificationPage = { items: Notification[]; unread: number }
