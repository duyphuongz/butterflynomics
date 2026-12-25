import { getSession, revokeAdminAccess } from '@/features/auth/session/sessionStore'
import { request, type RequestOptions } from '@/services/api/client'
import { ApiError } from '@/services/api/errors'
import type {
  ConnectionResult,
  ProviderConfig,
  ProviderDetail,
  ProviderId,
  ProviderList,
} from '@/types/provider.types'
import type {
  AdminAi,
  AdminCosts,
  AdminGraph,
  AdminMetrics,
  AdminNode,
  AdminNodeMatch,
  AdminRun,
  BudgetConfig,
  Range,
  RunFilter,
} from '@/types/admin.types'
import type { BudgetState } from '@/types/budget.types'

export function getAdminCosts(month?: string) {
  return adminRequest<AdminCosts>(month ? 'costs?month=' + encodeURIComponent(month) : 'costs')
}

export function getBudget() {
  return adminRequest<BudgetState>('costs/budget')
}

export function saveBudgetConfig(version: number, config: BudgetConfig) {
  return adminRequest<BudgetState>('costs/budget', { method: 'PUT', body: { version, config } })
}

export function setAutoAnalysis(enabled: boolean) {
  return adminRequest<BudgetState>('costs/auto-analysis', { method: 'POST', body: { enabled } })
}

export function getMetrics(range: Range) {
  return adminRequest<AdminMetrics>('metrics?range=' + range)
}

export function getAdminAi(range: Range, filter: RunFilter) {
  return adminRequest<AdminAi>('ai?range=' + range + '&filter=' + filter)
}

export function getAdminGraph() {
  return adminRequest<AdminGraph>('graph')
}

export function getProviders() {
  return adminRequest<ProviderList>('providers')
}

export function getProvider(id: string) {
  return adminRequest<ProviderDetail>('providers/' + encodeURIComponent(id))
}

export function saveConfig(id: ProviderId, version: number, config: ProviderConfig) {
  return adminRequest<ProviderDetail>('providers/' + id + '/config', {
    method: 'PUT',
    body: { version, config },
  })
}

export function replaceKey(id: ProviderId, key: string, password: string) {
  return adminRequest<ProviderDetail>('providers/' + id + '/key', {
    method: 'PUT',
    body: { key, password },
  })
}
export function pauseProvider(id: ProviderId, until: string | null) {
  return adminRequest<ProviderDetail>('providers/' + id + '/pause', {
    method: 'POST',
    body: { until },
  })
}
export function resumeProvider(id: ProviderId) {
  return adminRequest<ProviderDetail>('providers/' + id + '/resume', { method: 'POST' })
}
export function testConnection(id: ProviderId, key?: string) {
  return adminRequest<ConnectionResult>('providers/' + id + '/test', {
    method: 'POST',
    body: { key },
  })
}

export function getAdminNode(id: string) {
  return adminRequest<AdminNode>('graph/nodes/' + encodeURIComponent(id))
}

export function searchAdminNodes(query: string) {
  return adminRequest<AdminNodeMatch[]>('graph/nodes?q=' + encodeURIComponent(query))
}

export function getAdminRun(id: string) {
  return adminRequest<AdminRun>('analyses/' + encodeURIComponent(id))
}

export async function adminRequest<T>(
  path: string,
  options: Pick<RequestOptions, 'method' | 'body'> = {},
) {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Access denied')
  }
  try {
    return await request<T>('/admin/' + path, { ...options, auth: true })
  } catch (error) {
    if (error instanceof ApiError && error.status === 403 && error.code !== 'WRONG_PASSWORD')
      revokeAdminAccess(session)
    throw error
  }
}
