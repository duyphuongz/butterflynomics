import { adminData } from '@/mocks/admin/data'
import { providerRequest } from '@/mocks/admin/providers'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AnalysisSummary } from '@/types/workspace.types'
import { PLANS } from './billing/plans'
import { DEMO_ACCOUNT } from './demoAccount'
import { handleMockRequest } from './mockApi'
import { MIN_TEXT_LENGTH, MOCK_PROCESSING_MS, handleWorkspaceRequest } from './workspaceMock'

const demo = { userId: 'demo-user', email: DEMO_ACCOUNT.email }
const fresh = { userId: 'u-new', email: 'moi@example.com' }
const NOW = Date.parse('2026-12-15T12:00:00Z')

const call = (
  method: string,
  target: string,
  user: { userId: string; email: string } | null,
  body: Record<string, string> = {},
  now = NOW,
) => {
  const url = new URL(target, 'http://mock.local')
  const res = handleWorkspaceRequest(method, url.pathname, url.searchParams, body, user, now)
  if (!res) throw new Error(`no handler for ${method} ${target}`)
  return res
}
const data = async (res: Response) => (await res.json()).data

beforeEach(() => localStorage.clear())

describe('workspaceMock', () => {
  it('tài khoản demo có đủ trạng thái: xong, lỗi, đã chấm, chưa chấm', async () => {
    const { items } = await data(call('GET', '/api/me/analyses?limit=10', demo))
    const statuses = new Set(items.map((a: AnalysisSummary) => a.status))
    expect(statuses).toEqual(new Set(['COMPLETED', 'FAILED']))
    expect(items.some((a: AnalysisSummary) => a.scoring?.state === 'SCORED')).toBe(true)
    expect(items.some((a: AnalysisSummary) => a.scoring?.state === 'PENDING')).toBe(true)
  })

  it('tài khoản mới không có phân tích, kết quả chấm hay mốc nào', async () => {
    expect((await data(call('GET', '/api/me/analyses', fresh))).items).toEqual([])
    expect((await data(call('GET', '/api/me/ledger-results', fresh))).items).toEqual([])
    expect((await data(call('GET', '/api/me/milestones', fresh))).items).toEqual([])
    expect(await data(call('GET', '/api/me/quota', fresh))).toMatchObject({
      limit: PLANS.FREE.perDay,
      used: 0,
    })
  })

  it('mốc sắp tới bỏ mốc đã qua và xếp gần nhất trước', async () => {
    const { items } = await data(call('GET', '/api/me/milestones', demo))
    const today = new Date(NOW).toISOString().slice(0, 10)
    expect(items.every((m: { date: string }) => m.date >= today)).toBe(true)
    expect(items.map((m: { date: string }) => m.date)).toEqual(
      [...items.map((m: { date: string }) => m.date)].sort(),
    )
  })

  it('kết quả chấm chỉ gồm phân tích SCORED, mới nhất trước', async () => {
    const { items } = await data(call('GET', '/api/me/ledger-results', demo))
    expect(items.length).toBeGreaterThan(0)
    expect(items[0].scoredAt >= items[items.length - 1].scoredAt).toBe(true)
    expect(items[0]).toMatchObject({ window: { from: -1, to: 3 }, evaluatedCount: 10 })
  })

  it('gửi link: 202 PROCESSING, trừ hạn mức, sau thời gian xử lý thì COMPLETED', async () => {
    const res = call('POST', '/api/me/analyses', fresh, {
      type: 'URL',
      url: 'https://example.com/news/us-tariffs-on-chips',
    })
    expect(res.status).toBe(202)
    expect(await data(res)).toMatchObject({ status: 'PROCESSING', scoring: null })
    expect((await data(call('GET', '/api/me/quota', fresh))).used).toBe(1)

    const later = await data(call('GET', '/api/me/analyses', fresh, {}, NOW + MOCK_PROCESSING_MS))
    expect(later.items[0]).toMatchObject({
      status: 'COMPLETED',
      family: 'TRADE',
      title: 'Us tariffs on chips',
    })
  })

  it('link có chữ "fail" thì chuyển FAILED', async () => {
    call('POST', '/api/me/analyses', fresh, { type: 'URL', url: 'https://example.com/fail' })
    const later = await data(call('GET', '/api/me/analyses', fresh, {}, NOW + MOCK_PROCESSING_MS))
    expect(later.items[0]).toMatchObject({ status: 'FAILED', failure: 'FETCH_FAILED' })
  })

  it('kiểm tra dữ liệu gửi: link sai, văn bản quá ngắn', async () => {
    const badUrl = call('POST', '/api/me/analyses', fresh, { type: 'URL', url: 'không phải link' })
    expect(badUrl.status).toBe(400)
    expect((await badUrl.json()).error.details[0].field).toBe('url')
    const short = call('POST', '/api/me/analyses', fresh, { type: 'TEXT', text: 'ngắn quá' })
    expect((await short.json()).error.details[0].field).toBe('text')
    const longEnough = call('POST', '/api/me/analyses', fresh, {
      type: 'TEXT',
      text: 'x'.repeat(MIN_TEXT_LENGTH),
    })
    expect(longEnough.status).toBe(202)
  })

  it('hết hạn mức: 429 QUOTA_EXCEEDED', async () => {
    for (let i = 0; i < PLANS.FREE.perDay; i++) {
      call('POST', '/api/me/analyses', fresh, { type: 'URL', url: `https://example.com/n${i}` })
    }
    const res = call('POST', '/api/me/analyses', fresh, {
      type: 'URL',
      url: 'https://example.com/more',
    })
    expect(res.status).toBe(429)
    expect((await res.json()).error.code).toBe('QUOTA_EXCEEDED')
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0)
  })

  it('bài trong cụm: đúng số bài, đúng số tòa soạn, mới nhất trước', async () => {
    const news = await data(call('GET', '/api/news/hot', demo))
    const cluster = news.items[0]
    const { items } = await data(call('GET', `/api/news/hot/${cluster.id}/articles`, demo))
    expect(items).toHaveLength(cluster.articleCount)
    expect(new Set(items.map((a: { publisher: string }) => a.publisher)).size).toBe(
      cluster.sourceCount,
    )
    expect(new Set(items.map((a: { title: string }) => a.title)).size).toBe(items.length)
    expect(items[0].publishedAt >= items[items.length - 1].publishedAt).toBe(true)
    expect(Object.keys(items[0]).sort()).toEqual([
      'id',
      'imageUrl',
      'publishedAt',
      'publisher',
      'title',
      'url',
    ])
    expect(call('GET', '/api/news/hot/khong-co/articles', demo).status).toBe(404)
  })

  it('tin nóng cần đăng nhập và tôn trọng limit', async () => {
    const news = await data(call('GET', '/api/news/hot?limit=2', demo))
    expect(news.items).toHaveLength(2)
    expect(news.updatedAt).toBeTypeOf('string')
    expect(call('GET', '/api/news/hot', null).status).toBe(401)
    expect(call('GET', '/api/news/hot/h-1/articles', null).status).toBe(401)
  })

  it('/api/me/* không có token: 401 body rỗng', async () => {
    const res = call('GET', '/api/me/quota', null)
    expect(res.status).toBe(401)
    expect(await res.text()).toBe('')
  })

  it('bfn.mock.fail làm đúng khối đó trả 503, khối khác vẫn chạy', () => {
    localStorage.setItem('bfn.mock.fail', 'news, ledger')
    expect(call('GET', '/api/news/hot', demo).status).toBe(503)
    expect(call('GET', '/api/me/ledger-results', demo).status).toBe(503)
    expect(call('GET', '/api/me/analyses', demo).status).toBe(200)
  })

  it('đi qua handleMockRequest: query được giữ, token demo dùng được', async () => {
    const login = await handleMockRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(DEMO_ACCOUNT),
    }).json()
    const res = handleMockRequest('/api/me/analyses?limit=2', {
      headers: { Authorization: `Bearer ${login.data.accessToken}` },
    })
    expect(res.status).toBe(200)
    expect((await res.json()).data.items).toHaveLength(2)
  })
})

it('Gemini dừng sau bước đang chạy, bật lại tiếp tục dù người dùng đóng tab', async () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(NOW)
    const submitted = await data(
      call('POST', '/api/me/analyses', fresh, { type: 'URL', url: 'https://example.com/a' }),
    )
    const read = () => data(call('GET', '/api/analyses/' + submitted.id, fresh, {}, Date.now()))
    const toggle = (action: string) =>
      providerRequest('POST', '/api/admin/providers/gemini/' + action, adminData('alerts'), false, {
        until: null,
      })
    vi.advanceTimersByTime(1300)
    expect((await read()).step).toBe('READ')
    toggle('pause')
    vi.advanceTimersByTime(9000)
    expect(await read()).toMatchObject({ step: 'EXTRACT', status: 'PROCESSING' })
    vi.advanceTimersByTime(30000)
    expect((await read()).step).toBe('EXTRACT')
    toggle('resume')
    vi.advanceTimersByTime(6000)
    expect((await read()).status).toBe('COMPLETED')
  } finally {
    vi.useRealTimers()
  }
})
