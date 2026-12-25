import { liveRequest } from '@/mocks/admin/live'
import type { Me } from '@/types/auth.types'
import { failing } from './mockFlags'
import { fail, ok, unauthorized, unavailable } from './responses'
import { runFor } from '@/mocks/admin/run'
import { graphFor } from '@/mocks/admin/graph'
import { nodeFor, searchNodes } from '@/mocks/admin/node'
import { aiFor } from '@/mocks/admin/ai'
import { metricsFor } from '@/mocks/admin/metrics'
import { adminData } from '@/mocks/admin/data'
import { providerRequest } from '@/mocks/admin/providers'
import { guideRequest } from '@/mocks/admin/guides'
import { costsFor } from '@/mocks/admin/costs'
import { budgetRequest } from '@/mocks/admin/budget'
import { pricesRequest } from '@/mocks/admin/prices'

export function adminScenario() {
  try {
    const value = localStorage.getItem('bfn.mock.admin')
    if (value === 'healthy' || value === 'empty' || value === 'no-budget') return value
  } catch {
    // Nếu không đọc được storage, dùng kịch bản mặc định.
  }
  return 'alerts'
}

export function handleAdminRequest(
  method: string,
  url: URL,
  user: (Me & { password?: string }) | null,
  body: Record<string, unknown> = {},
): Response {
  if (!user) return unauthorized()
  if (user.role !== 'ADMIN') return fail(403, 'FORBIDDEN', 'Access denied')
  if (failing('admin')) return unavailable()

  if (/^\/api\/admin\/live(\/|$)/.test(url.pathname))
    return liveRequest(method, url, body, user, Date.now(), adminScenario() === 'empty')

  if (method === 'GET' && url.pathname === '/api/admin/costs') {
    const scenario = adminScenario()
    const data = adminData(scenario)
    const supplied = url.searchParams.get('month') ?? ''
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(supplied) ? supplied : data.generatedAt.slice(0, 7)
    return month === '2026-12'
      ? ok(costsFor(data, month, scenario === 'no-budget'))
      : fail(404, 'NOT_FOUND', 'No cost details for this month')
  }

  if (/^\/api\/admin\/costs\/(prices|invoices)(\/|$)/.test(url.pathname))
    return pricesRequest(method, url.pathname, body, adminScenario() === 'empty')

  if (/^\/api\/admin\/costs\/(budget|auto-analysis)$/.test(url.pathname))
    return budgetRequest(method, url.pathname, body ?? {}, adminScenario() === 'no-budget')

  if (url.pathname.startsWith('/api/admin/providers')) {
    const scenario = adminScenario()
    return providerRequest(
      method,
      url.pathname,
      adminData(scenario),
      scenario === 'empty',
      body ?? {},
      user.password,
    )
  }

  if (/^\/api\/admin\/guides(\/|$)/.test(url.pathname)) {
    const scenario = adminScenario()
    return guideRequest(method, url.pathname, adminData(scenario), scenario === 'empty', body ?? {})
  }

  if (method === 'GET' && url.pathname === '/api/admin/graph')
    return ok(graphFor(adminData(adminScenario())))

  if (method === 'GET' && url.pathname === '/api/admin/graph/nodes')
    return ok(searchNodes(adminData(adminScenario()), url.searchParams.get('q') ?? ''))

  const node = /^\/api\/admin\/graph\/nodes\/([^/]+)$/.exec(url.pathname)
  if (method === 'GET' && node) {
    const result = nodeFor(adminData(adminScenario()), node[1])
    return result ? ok(result) : fail(404, 'NOT_FOUND', 'Entity not found')
  }

  const analysis = /^\/api\/admin\/analyses\/([^/]+)$/.exec(url.pathname)
  if (method === 'GET' && analysis) {
    const run = runFor(adminData(adminScenario()), analysis[1])
    return run ? ok(run) : fail(404, 'NOT_FOUND', 'Analysis not found')
  }

  if (method === 'GET' && ['/api/admin/metrics', '/api/admin/ai'].includes(url.pathname)) {
    const range = url.searchParams.get('range') ?? '7d'
    if (range !== '24h' && range !== '7d' && range !== '30d')
      return fail(400, 'INVALID_RANGE', 'Invalid range')
    if (url.pathname === '/api/admin/ai') {
      const filter = url.searchParams.get('filter') ?? 'all'
      if (filter !== 'all' && filter !== 'low' && filter !== 'failed')
        return fail(400, 'INVALID_FILTER', 'Invalid filter')
      return ok(aiFor(adminData(adminScenario()), range, filter))
    }
    return ok(metricsFor(adminData(adminScenario()), range))
  }
  return fail(404, 'NOT_FOUND', `No mock handler for ${method} ${url.pathname}`)
}
