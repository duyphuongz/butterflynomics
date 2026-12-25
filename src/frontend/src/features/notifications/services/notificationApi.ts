import { request } from '@/services/api/client'
import type { NotificationPage, NotificationSettings } from '@/types/notification.types'

export const getNotifications = (after?: string) =>
  request<NotificationPage>(
    '/me/notifications' + (after ? `?after=${encodeURIComponent(after)}` : ''),
    { auth: true },
  )
export const readNotifications = (ids: string[] | 'ALL') =>
  request<unknown>('/me/notifications/read', { method: 'POST', body: { ids }, auth: true })
export const getNotificationSettings = () =>
  request<NotificationSettings>('/me/notification-settings', { auth: true })
export const saveNotificationSettings = (settings: NotificationSettings) =>
  request<NotificationSettings>('/me/notification-settings', {
    method: 'PUT',
    body: settings,
    auth: true,
  })
