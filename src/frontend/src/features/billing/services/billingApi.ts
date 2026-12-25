import { request } from '@/services/api/client'
import type {
  Billing,
  Buyer,
  Invoice,
  BillingSettings,
  Plan,
  PlanId,
  Quote,
  Usage,
  UsageEntry,
} from '@/types/billing.types'
import type { ItemList } from '@/types/workspace.types'

// Chế độ mock (`pnpm dev:mock`) trả dữ liệu từ src/mocks/billing. Backend thật chưa có.

export async function getPlans() {
  const list = await request<ItemList<Plan>>('/plans')
  return list.items
}

export const getBilling = () => request<Billing>('/me/billing', { auth: true })

export const getBillingSettings = () =>
  request<BillingSettings>('/me/billing/settings', { auth: true })

export const saveBillingSettings = (settings: BillingSettings) =>
  request<BillingSettings>('/me/billing/settings', { method: 'PUT', body: settings, auth: true })

/** Kỳ hiện tại, hoặc kỳ bắt đầu ngày `cycle`. */
export const getUsage = (cycle?: string) =>
  request<Usage>('/me/usage' + (cycle ? `?cycle=${encodeURIComponent(cycle)}` : ''), {
    auth: true,
  })

/** Từng lượt, mới nhất trước. Bỏ `cycle` thì lấy mọi kỳ, bỏ `limit` thì lấy hết. */
export async function getUsageEntries({ cycle, limit }: { cycle?: string; limit?: number } = {}) {
  const params = new URLSearchParams()
  if (cycle) params.set('cycle', cycle)
  if (limit) params.set('limit', String(limit))
  const query = params.size ? `?${params}` : ''
  const list = await request<ItemList<UsageEntry>>('/me/usage/entries' + query, { auth: true })
  return list.items
}

export const getQuote = (plan: PlanId) =>
  request<Quote>('/me/billing/quote', { method: 'POST', body: { plan }, auth: true })

/** Sang cổng thanh toán. Gói chỉ đổi khi backend nhận xác nhận từ cổng. */
export const checkout = (quoteId: string) =>
  request<{ redirectUrl: string }>('/me/billing/checkout', {
    method: 'POST',
    body: { quoteId },
    auth: true,
  })

/** "Trả ngay" khi thu kỳ mới bị lỗi. */
export const retryPayment = () =>
  request<{ redirectUrl: string }>('/me/billing/retry', { method: 'POST', auth: true })

/** Hạ gói từ kỳ sau; FREE là hủy. */
export const schedulePlan = (plan: PlanId) =>
  request<Billing>('/me/billing/schedule', { method: 'POST', body: { plan }, auth: true })

/** "Giữ gói": bỏ lịch hẹn. */
export const keepPlan = () =>
  request<Billing>('/me/billing/schedule', { method: 'DELETE', auth: true })

export type UsageQuery = {
  cycle?: string
  filter?: string
  day?: string
  q?: string
  before?: string
  limit?: number
  lang?: 'vi' | 'en'
}
function usageParams(query: UsageQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== '') params.set(key, String(value))
  return params
}
export const getHistory = (cycle?: string) =>
  request<Usage>(
    '/me/usage?' + new URLSearchParams({ history: '1', ...(cycle ? { cycle } : {}) }),
    { auth: true },
  )
export const getHistoryEntries = (query: UsageQuery) =>
  request<{ items: UsageEntry[]; nextBefore: string | null }>(
    '/me/usage/entries?' + usageParams({ ...query, limit: query.limit ?? 20 }),
    { auth: true },
  )
export async function exportUsage(query: UsageQuery) {
  const { getAccessToken, isAccessExpiringSoon } = await import('@/services/api/tokenStorage')
  const { refreshOnce } = await import('@/services/api/client')
  if (isAccessExpiringSoon()) await refreshOnce()
  const send = () =>
    fetch('/api/me/usage/export?' + usageParams(query), {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    })
  let response = await send()
  if (response.status === 401) {
    await refreshOnce()
    response = await send()
  }
  if (!response.ok) throw new Error('Export failed')
  return response.blob()
}

export async function getInvoices() {
  return (await request<ItemList<Invoice>>('/me/invoices', { auth: true })).items
}
export const getInvoice = (id: string) =>
  request<Invoice>(`/me/invoices/${encodeURIComponent(id)}`, { auth: true })
export const getBuyer = () => request<Buyer>('/me/billing/buyer', { auth: true })
export const saveBuyer = (buyer: Buyer) =>
  request<Buyer>('/me/billing/buyer', { method: 'PUT', body: buyer, auth: true })
export const changeCard = () =>
  request<{ redirectUrl: string }>('/me/billing/card', { method: 'POST', auth: true })
