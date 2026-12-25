import { analysisPath, ROUTES } from '@/config/appConfig'
import type { NotificationTarget } from '@/types/notification.types'
export function notificationPath(target: NotificationTarget | null): string | null {
  if (!target) return null
  switch (target.page) {
    case 'ANALYSIS':
      return analysisPath(target.id)
    case 'LIVE':
      return `${ROUTES.adminLive}?${new URLSearchParams({ run: target.id })}`
    case 'SYSTEM':
      return ROUTES.admin
    case 'PROVIDER':
      return ROUTES.adminProvider.replace(':provider', encodeURIComponent(target.id))
    case 'COST':
      return ROUTES.adminCosts
    case 'BILLING':
      return ROUTES.billing
  }
}
