import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Notification, NotificationPage } from '@/types/notification.types'
import { ADMIN_ACCOUNT, DEMO_ACCOUNT } from './demoAccount'
import { handleMockRequest } from './mockApi'

const START = Date.parse('2026-12-25T08:00:00Z')
type Account = typeof DEMO_ACCOUNT

async function login(account: Account) {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(account),
  })
  const { accessToken } = (await response.json()).data
  return (path: string, method = 'GET', body?: object) =>
    handleMockRequest(path, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      ...(body && { body: JSON.stringify(body) }),
    })
}
type Call = Awaited<ReturnType<typeof login>>
const page = async (call: Call, after = ''): Promise<NotificationPage> =>
  (await call('/api/me/notifications' + (after && `?after=${encodeURIComponent(after)}`)).json())
    .data
const kinds = (items: Notification[]) => new Set(items.map((item) => item.kind))
const events = (items: Notification[]) => items.map((item) => item.params.event).filter(Boolean)

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(START)
})
afterEach(() => vi.useRealTimers())

describe('quyền', () => {
  it('chưa đăng nhập thì 401', () => {
    expect(handleMockRequest('/api/me/notifications').status).toBe(401)
  })

  it('quản trị viên bị từ chối ở mọi API của người dùng', async () => {
    const admin = await login(ADMIN_ACCOUNT as Account)
    const url = 'https://example.com/new-tariff'
    expect(admin('/api/me/analyses', 'POST', { type: 'URL', url }).status).toBe(403)
    for (const path of [
      '/api/analyses/a-demo-1',
      '/api/me/quota',
      '/api/me/analyses',
      '/api/me/ledger-results',
      '/api/me/milestones',
      '/api/me/usage',
      '/api/me/billing',
      '/api/me/billing/settings',
      '/api/me/invoices',
    ])
      expect(admin(path).status, path).toBe(403)
    expect(admin('/api/me').status).toBe(200)
  })

  it('hộp thư cũ của quản trị viên bỏ bài và gói cước của chính họ', async () => {
    const old = { id: 'old', params: {}, at: new Date(START).toISOString(), read: false }
    const inbox = {
      since: 0,
      items: [
        { ...old, kind: 'ANALYSIS_FAILED', target: { page: 'ANALYSIS', id: 'a' } },
        { ...old, id: 'old-2', kind: 'BILLING', target: { page: 'BILLING' } },
      ],
      settings: {},
      openErrors: [],
    }
    localStorage.setItem('bfn.mock.notifications', JSON.stringify({ [ADMIN_ACCOUNT.email]: inbox }))
    const { items } = await page(await login(ADMIN_ACCOUNT as Account))
    expect(items.length).toBeGreaterThan(0)
    expect(items.some((item) => item.id.startsWith('old'))).toBe(false)
  })

  it('người thường không nhận và không thấy cài đặt PROVIDER, COST', async () => {
    const call = await login(DEMO_ACCOUNT)
    expect(kinds((await page(call)).items)).not.toContain('PROVIDER')
    expect(kinds((await page(call)).items)).not.toContain('COST')
    const all = { REPORT_DONE: true, ANALYSIS_FAILED: true, PROVIDER: true, COST: true }
    const saved = await call('/api/me/notification-settings', 'PUT', all).json()
    expect(saved.data).toEqual({ REPORT_DONE: true, ANALYSIS_FAILED: true })
  })

  it('quản trị thấy API lỗi, chi phí và bài lỗi, không thấy tiêu đề bài người khác', async () => {
    const demo = await login(DEMO_ACCOUNT)
    await page(demo)
    const text = 'Bí mật fail ' + 'x'.repeat(200)
    expect(demo('/api/me/analyses', 'POST', { type: 'TEXT', text }).status).toBe(202)
    vi.setSystemTime(START + 60_000)
    const admin = await login(ADMIN_ACCOUNT as Account)
    const { version, config } = (await admin('/api/admin/costs/budget').json()).data
    const lower = { version, config: { ...config, monthlyUsd: 5 } }
    expect(admin('/api/admin/costs/budget', 'PUT', lower).status).toBe(200)
    const { items } = await page(admin)
    expect(items.filter((item) => item.kind === 'COST')).toHaveLength(3)
    expect(kinds(items)).toEqual(new Set(['ANALYSIS_FAILED', 'JOB', 'PROVIDER', 'COST']))
    const jobs = items.filter((item) => item.kind === 'JOB').map((item) => item.params)
    expect(jobs).toContainEqual({ job: 'SCORE', state: 'FAILED' })
    expect(jobs).toContainEqual({ job: 'SCORE', state: 'OVERDUE' })
    const pages = new Set(items.map((item) => item.target?.page))
    expect(pages).toEqual(new Set(['LIVE', 'SYSTEM', 'PROVIDER', 'COST']))
    expect(items.some((item) => item.params.origin === 'USER')).toBe(true)
    for (const item of items) expect(item.params).not.toHaveProperty('title')
    expect(JSON.stringify(items)).not.toContain('Bí mật')
  })
})

describe('nội dung', () => {
  it('bài vừa xong thì có thông báo dẫn tới đúng bài, `after` không lặp', async () => {
    const call = await login(DEMO_ACCOUNT)
    const before = await page(call)
    const cursor = before.items[0].id
    expect((await page(call, cursor)).items).toEqual([])
    const url = 'https://example.com/new-tariff'
    const { id } = (await call('/api/me/analyses', 'POST', { type: 'URL', url }).json()).data
    expect((await page(call, cursor)).items).toEqual([])
    vi.setSystemTime(START + 60_000)
    const fresh = await page(call, cursor)
    expect(fresh.items).toHaveLength(1)
    expect(fresh.items[0]).toMatchObject({
      kind: 'REPORT_DONE',
      target: { page: 'ANALYSIS', id },
      read: false,
    })
    expect(fresh.unread).toBe(before.unread + 1)
    expect((await page(call, fresh.items[0].id)).items).toEqual([])
  })

  it('API lỗi lặp lại chỉ báo một lần, tạm dừng thì báo riêng', async () => {
    const call = await login(ADMIN_ACCOUNT as Account)
    const errors = async () => (await page(call)).items.filter((item) => item.kind === 'PROVIDER')
    expect(await errors()).toHaveLength(1)
    call('/api/admin/providers/price/test', 'POST', {})
    vi.setSystemTime(START + 20 * 60_000)
    call('/api/admin/providers/price/test', 'POST', {})
    expect(await errors()).toHaveLength(1)
    call('/api/admin/providers/gemini/pause', 'POST', { until: null })
    expect((await errors()).map((item) => item.params)).toEqual([
      { provider: 'gemini', state: 'PAUSED' },
      { provider: 'price', state: 'ERROR' },
    ])
  })

  it('bài mẫu chạy liên tục không làm ngập hộp thư', async () => {
    const call = await login(ADMIN_ACCOUNT as Account)
    const count = (await page(call)).items.length
    vi.setSystemTime(START + 5 * 60_000)
    expect((await page(call)).items.length).toBeLessThanOrEqual(count + 1)
  })

  it('nhắc hết lượt theo cài đặt ở trang Gói, thu lỗi thì luôn báo', async () => {
    const settings = { notifyNear: false, notifyOut: false, notifyBefore: false, selfLimit: null }
    localStorage.setItem('bfn.mock.billing', 'out')
    const call = await login(DEMO_ACCOUNT)
    call('/api/me/billing/settings', 'PUT', settings)
    expect(events((await page(call)).items)).not.toContain('OUT')
    call('/api/me/billing/settings', 'PUT', { ...settings, notifyOut: true })
    expect(events((await page(call)).items)).toContain('OUT')
    localStorage.setItem('bfn.mock.billing', 'late')
    call('/api/me/billing/settings', 'PUT', settings)
    expect(events((await page(call)).items)).toContain('PAST_DUE')
  })
})

describe('đã đọc và cài đặt', () => {
  it('đọc từng dòng, đọc hết, còn nguyên sau khi tải lại và riêng từng tài khoản', async () => {
    const admin = await login(ADMIN_ACCOUNT as Account)
    const other = (await page(admin)).unread
    const call = await login(DEMO_ACCOUNT)
    const { items, unread } = await page(call)
    const target = items.find((item) => !item.read)!
    call('/api/me/notifications/read', 'POST', { ids: [target.id] })
    expect((await page(await login(DEMO_ACCOUNT))).unread).toBe(unread - 1)
    call('/api/me/notifications/read', 'POST', { ids: 'ALL' })
    expect((await page(await login(DEMO_ACCOUNT))).unread).toBe(0)
    expect((await page(admin)).unread).toBe(other)
    expect(call('/api/me/notifications/read', 'POST', { ids: 3 }).status).toBe(400)
  })

  it('loại đã tắt không vào danh sách và không tính chưa đọc', async () => {
    const call = await login(ADMIN_ACCOUNT as Account)
    const all = { ANALYSIS_FAILED: true, JOB: true, PROVIDER: true, COST: true }
    const before = await page(call)
    const hidden = before.items.filter((item) => item.kind === 'PROVIDER' && !item.read).length
    call('/api/me/notification-settings', 'PUT', { ...all, PROVIDER: false })
    const after = await page(call)
    expect(kinds(after.items)).not.toContain('PROVIDER')
    expect(after.unread).toBe(before.unread - hidden)
    const wrong = call('/api/me/notification-settings', 'PUT', { ...all, COST: 'có' })
    expect(wrong.status).toBe(400)
  })

  it('cờ lỗi tải và lỗi lưu', async () => {
    const call = await login(DEMO_ACCOUNT)
    localStorage.setItem('bfn.mock.fail', 'notifications')
    expect(call('/api/me/notifications').status).toBe(503)
    localStorage.setItem('bfn.mock.fail', 'notifications-save')
    expect(call('/api/me/notifications').status).toBe(200)
    expect(call('/api/me/notifications/read', 'POST', { ids: 'ALL' }).status).toBe(503)
  })
})
