import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { quotaState } from '@/features/billing/quota'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import {
  handleWorkspaceRequest,
  MOCK_PROCESSING_MS,
  refundStoppedAnalysis,
} from '@/mocks/workspaceMock'
import type { Billing, Usage, UsageEntry } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { addMonths } from './dates'
import { PLANS } from './plans'
import { chargeOf } from './ledger'
import { SCENES } from './sample'

type User = { userId: string; email: string }
const demo: User = { userId: 'demo-user', email: DEMO_ACCOUNT.email }
const fresh: User = { userId: 'u-new', email: 'moi@example.com' }
const NOW = Date.parse('2026-12-15T12:00:00Z')

function call(
  method: string,
  target: string,
  user: User | null,
  now = NOW,
  body: Record<string, unknown> = {},
) {
  const url = new URL(target, 'http://mock.local')
  return handleWorkspaceRequest(
    method,
    url.pathname,
    url.searchParams,
    body as Record<string, string>,
    user,
    now,
  )!
}
const read = async <T>(target: string, user: User, now = NOW): Promise<T> =>
  (await call('GET', target, user, now).json()).data
const quota = (user: User, now = NOW) => read<AnalysisQuota>('/api/me/quota', user, now)
const entries = async (user: User, now = NOW, query = '') =>
  (await read<{ items: UsageEntry[] }>('/api/me/usage/entries' + query, user, now)).items
const submit = (user: User, url: string, now = NOW) =>
  call('POST', '/api/me/analyses', user, now, { type: 'URL', url })
const link = (name: string) => 'https://example.com/trade/' + name

/** Ba nơi đọc số phải khớp nhau, và mỗi lượt trừ đều có dòng trong sổ. */
async function expectConsistent(user: User, now: number) {
  const q = await quota(user, now)
  const usage = await read<Usage>('/api/me/usage', user, now)
  const billing = await read<Billing>('/api/me/billing', user, now)
  const rows = await entries(user, now, '?cycle=' + usage.cycle.from)
  const today = new Date(now).toISOString().slice(0, 10)
  const total = rows.reduce((sum, row) => sum + chargeOf(row), 0)
  expect(usage.charged).toBe(total)
  expect(q.cycle!.used).toBe(total)
  expect(usage.days.reduce((sum, day) => sum + day.charged, 0)).toBe(total)
  expect(usage.days.reduce((sum, day) => sum + day.sent, 0)).toBe(rows.length)
  expect(usage.sent).toBe(rows.length)
  expect(usage.splits.ORIGIN.reduce((sum, item) => sum + item.count, 0)).toBe(total)
  expect(usage.splits.FAMILY.reduce((sum, item) => sum + item.count, 0)).toBe(total)
  expect(usage.splits.OUTCOME.reduce((sum, item) => sum + item.count, 0)).toBe(rows.length)
  expect(q.used).toBe(usage.days.find((day) => day.date === today)?.charged ?? 0)
  expect(q.cycle!.limit).toBe(usage.cycle.limit)
  expect(billing.cycle.from).toBe(usage.cycle.from)
  expect(billing.cycle.to).toBe(usage.cycle.to)
  if (rows.length) expect(rows[0].remaining).toBe(q.cycle!.limit - q.cycle!.used)
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

describe('sổ lượt', () => {
  it.each(['2026-12-15T12:00:00Z', '2026-12-25T00:05:00Z', '2027-03-31T23:59:00Z'])(
    'quota, billing và usage cùng một số ở mọi tình huống, lúc %s',
    async (time) => {
      const now = Date.parse(time)
      for (const scene of SCENES) {
        localStorage.clear()
        localStorage.setItem('bfn.mock.billing', scene)
        await expectConsistent(demo, now)
        // Số hôm nay của tình huống giữ đúng cả ngay sau nửa đêm UTC.
        if (scene === 'paid') expect((await quota(demo, now)).used).toBe(3)
        if (scene === 'out') expect((await quota(demo, now)).used).toBe(5)
      }
    },
  )

  it('tài khoản demo mặc định ở gói Cá nhân, hôm nay đã dùng 3 lượt như bản mẫu', async () => {
    expect(await quota(demo)).toMatchObject({ limit: 20, used: 3, cycle: { limit: 150 } })
    expect(await read<Billing>('/api/me/billing', demo)).toMatchObject({
      plan: 'PERSONAL',
      status: 'ACTIVE',
      totalPaidVnd: 1_188_000,
      invoiceCount: 4,
      card: { last4: '4242' },
    })
    const usage = await read<Usage>('/api/me/usage', demo)
    expect(usage.cycles).toHaveLength(2)
    expect(usage.forecast).toBeGreaterThan(usage.charged)
    const previous = await read<Usage>('/api/me/usage?cycle=' + usage.cycles[1].from, demo)
    expect(previous.forecast).toBeNull()
    expect(previous.charged).toBeGreaterThan(0)
    expect(call('GET', '/api/me/usage?cycle=2001-01-01', demo).status).toBe(404)
  })

  it('mỗi tình huống cho đúng trạng thái gói và lượt', async () => {
    const at = async (scene: string) => {
      localStorage.clear()
      localStorage.setItem('bfn.mock.billing', scene)
      return {
        billing: await read<Billing>('/api/me/billing', demo),
        quota: await quota(demo),
      }
    }
    expect((await at('free')).quota).toMatchObject({ limit: 5, used: 2, cycle: { limit: 30 } })
    expect((await at('out')).quota).toMatchObject({ limit: 5, used: 5 })
    const late = await at('late')
    expect(late.billing).toMatchObject({ plan: 'PERSONAL', status: 'PAST_DUE', invoiceCount: 3 })
    expect(late.billing.retries).toEqual(['2026-12-18', '2026-12-21'])
    expect(late.quota).toMatchObject({ limit: 5, used: 3, cycle: { limit: 30, used: 3 } })
    expect((await at('ending')).billing).toMatchObject({
      status: 'ENDING',
      next: { plan: 'FREE', amountVnd: 0 },
    })
    expect((await at('pending')).billing).toMatchObject({
      plan: 'FREE',
      status: 'PENDING',
      pendingPlan: 'PERSONAL',
      next: null,
    })
    expect(late.billing.pendingPlan).toBeNull()
    const empty = await at('fresh')
    expect(empty.quota).toMatchObject({ limit: 5, used: 0, cycle: { used: 0 } })
    expect(await entries(demo)).toEqual([])
  })

  it('sổ lượt nhận limit: chỉ trả các dòng mới nhất, giá trị sai thì 400', async () => {
    const all = await entries(demo)
    expect(all.length).toBeGreaterThan(5)
    expect(await entries(demo, NOW, '?limit=5')).toEqual(all.slice(0, 5))
    for (const bad of ['0', '-1', 'abc', ''])
      expect(call('GET', '/api/me/usage/entries?limit=' + bad, demo).status).toBe(400)
  })

  it('tài khoản mới ở gói Miễn phí, sổ trống; kỳ lăn theo tháng', async () => {
    expect(await quota(fresh)).toMatchObject({ limit: 5, used: 0, cycle: { limit: 30, used: 0 } })
    expect(await entries(fresh)).toEqual([])
    const later = await read<Billing>('/api/me/billing', fresh, Date.parse('2027-02-20T00:00:00Z'))
    expect(later.cycle).toMatchObject({ from: '2027-02-15', to: '2027-03-14' })
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(addMonths('2027-01-31', 2)).toBe('2027-03-31')
  })
})

describe('trừ và hoàn lượt', () => {
  it.each([
    ['URL', 'https://example.com/fail', 'FETCH_FAILED', 0],
    ['URL', 'https://example.com/fail-internal', 'INTERNAL', 0],
    ['TEXT', 'fail '.repeat(50), 'NOT_POLICY_NEWS', 1],
  ])('%s %s kết thúc %s thì còn trừ %i', async (type, value, outcome, charge) => {
    await quota(fresh)
    const body = type === 'URL' ? { type, url: value } : { type, text: value }
    expect(call('POST', '/api/me/analyses', fresh, NOW, body).status).toBe(202)
    expect(await quota(fresh)).toMatchObject({ used: 1, cycle: { used: 1 } })
    expect((await entries(fresh))[0]).toMatchObject({ outcome: null })
    const done = NOW + MOCK_PROCESSING_MS
    expect(await quota(fresh, done)).toMatchObject({ used: charge, cycle: { used: charge } })
    const [row] = await entries(fresh, done)
    expect(row.outcome).toBe(outcome)
    expect(row.events.map((event) => event.amount)).toEqual(charge ? [-1] : [-1, 1])
    await expectConsistent(fresh, done)
  })

  it('hoàn qua nửa đêm UTC tính cho ngày đã gửi, không làm hôm sau âm', async () => {
    const before = Date.parse('2026-12-15T23:59:58Z')
    submit(fresh, 'https://example.com/fail', before)
    const after = before + MOCK_PROCESSING_MS
    expect(await quota(fresh, after)).toMatchObject({ used: 0, cycle: { used: 0 } })
    await expectConsistent(fresh, after)
  })

  it('bài bị dừng được hoàn lượt', async () => {
    const { id } = (await submit(fresh, link('a')).json()).data
    refundStoppedAnalysis(fresh.email, id, NOW + 1000)
    expect(await quota(fresh)).toMatchObject({ used: 0, cycle: { used: 0 } })
    expect((await entries(fresh))[0]).toMatchObject({ outcome: 'STOPPED' })
  })

  it('thử lại link lỗi là một dòng RETRY bị trừ; tin nóng ghi HOT_NEWS', async () => {
    submit(fresh, 'https://example.com/fail')
    const later = NOW + MOCK_PROCESSING_MS
    expect(submit(fresh, 'https://example.com/fail', later).status).toBe(202)
    const news = await read<{ items: { representativeUrl: string }[] }>('/api/news/hot', fresh)
    submit(fresh, news.items[1].representativeUrl, later + 1)
    const rows = await entries(fresh, later + 1)
    expect(rows.map((row) => row.origin)).toEqual(['HOT_NEWS', 'RETRY', 'URL'])
  })

  it('còn đúng một lượt, hai bài gửi cùng lúc thì chỉ một bài được nhận', async () => {
    const login = await handleMockRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'hai@example.com', password: 'a', confirmPassword: 'a' }),
    }).json()
    const headers = { Authorization: `Bearer ${login.data.accessToken}` }
    const post = async (name: string) =>
      handleMockRequest('/api/me/analyses', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'URL', url: link(name) }),
      })
    for (let i = 0; i < 4; i++) await post('n' + i)
    const results = await Promise.all([post('x'), post('y')])
    expect(results.map((res) => res.status).sort()).toEqual([202, 429])
  })

  it('gửi lại link đã có báo cáo: 200, bài cũ, không trừ, kể cả khi hết lượt', async () => {
    const first = (await submit(fresh, link('cu')).json()).data
    const later = NOW + MOCK_PROCESSING_MS
    for (let i = 0; i < 4; i++) submit(fresh, link('khac' + i), later)
    const done = later + MOCK_PROCESSING_MS
    expect(submit(fresh, link('moi'), done).status).toBe(429)
    const again = submit(fresh, link('cu'), done)
    expect(again.status).toBe(200)
    expect((await again.json()).data).toMatchObject({ id: first.id, status: 'COMPLETED' })
    expect(await quota(fresh, done)).toMatchObject({ used: 5, cycle: { used: 5 } })
    const [row] = await entries(fresh, done)
    expect(row).toMatchObject({ outcome: 'REUSED', analysisId: first.id, events: [] })
    await expectConsistent(fresh, done)
  })
})

describe('ba kiểu hết lượt', () => {
  it('hết lượt ngày: Retry-After tới 00:00 UTC', async () => {
    for (let i = 0; i < 5; i++) submit(fresh, link('n' + i))
    const res = submit(fresh, link('thua'))
    expect(res.status).toBe(429)
    expect((await res.json()).error.code).toBe('QUOTA_EXCEEDED')
    expect(Number(res.headers.get('Retry-After'))).toBe(12 * 3600)
    expect(quotaState(await quota(fresh))).toMatchObject({ reason: 'DAY', left: 0 })
  })

  it('hết lượt kỳ: Retry-After tới lúc kỳ sau bắt đầu', async () => {
    const day = (index: number) => NOW + index * 86_400_000
    await quota(fresh)
    for (let d = 0; d < 6; d++) {
      for (let i = 0; i < 5; i++) expect(submit(fresh, link(`${d}-${i}`), day(d)).status).toBe(202)
    }
    const res = submit(fresh, link('thua'), day(6))
    expect(res.status).toBe(429)
    const state = quotaState(await quota(fresh, day(6)))
    expect(state).toMatchObject({ reason: 'CYCLE', availableAt: '2027-01-15T00:00:00.000Z' })
    expect(Number(res.headers.get('Retry-After'))).toBe(
      (Date.parse(state.availableAt) - day(6)) / 1000,
    )
  })

  it('chạm giới hạn tự đặt: 429, đổi giới hạn thì gửi tiếp', async () => {
    const save = (selfLimit: number | null) =>
      call('PUT', '/api/me/billing/settings', fresh, NOW, {
        notifyNear: true,
        notifyOut: true,
        notifyBefore: true,
        selfLimit,
      })
    expect(save(2).status).toBe(200)
    submit(fresh, link('1'))
    submit(fresh, link('2'))
    const res = submit(fresh, link('3'))
    expect(res.status).toBe(429)
    expect(Number(res.headers.get('Retry-After'))).toBe(12 * 3600)
    expect(quotaState(await quota(fresh))).toMatchObject({ reason: 'SELF', dayLimit: 2 })
    save(null)
    expect(submit(fresh, link('3')).status).toBe(202)
  })
})

describe('cài đặt, gói và lỗi', () => {
  const settings = { notifyNear: true, notifyOut: false, notifyBefore: true, selfLimit: 4 }

  it('lưu, còn lại sau khi đọc lại, từ chối giới hạn ngoài khoảng', async () => {
    expect(call('PUT', '/api/me/billing/settings', fresh, NOW, settings).status).toBe(200)
    expect(await read('/api/me/billing/settings', fresh)).toEqual(settings)
    for (const selfLimit of [0, 6, 1.5, 'ba']) {
      const res = call('PUT', '/api/me/billing/settings', fresh, NOW, { ...settings, selfLimit })
      expect(res.status).toBe(400)
      expect((await res.json()).error.details[0].field).toBe('selfLimit')
    }
    expect(await read('/api/me/billing/settings', fresh)).toEqual(settings)
    localStorage.setItem('bfn.mock.billing', 'free')
    expect(await read('/api/me/billing/settings', fresh)).toEqual(settings)
  })

  it('giới hạn đã lưu từ gói cao hơn không chặn việc đổi nhắc nhở', async () => {
    const save = (body: object) => call('PUT', '/api/me/billing/settings', demo, NOW, { ...body })
    expect(save({ ...settings, selfLimit: 15 }).status).toBe(200)
    localStorage.setItem('bfn.mock.billing', 'free')
    expect(save({ ...settings, selfLimit: 15, notifyNear: false }).status).toBe(200)
    expect(quotaState(await quota(demo))).toMatchObject({ dayLimit: 5 })
  })

  it('gói công khai lấy từ một bảng', async () => {
    const res = call('GET', '/api/plans', null)
    expect((await res.json()).data.items).toEqual(Object.values(PLANS))
  })

  it('cần đăng nhập', () => {
    for (const path of ['billing', 'billing/settings', 'usage', 'usage/entries', 'quota'])
      expect(call('GET', '/api/me/' + path, null).status).toBe(401)
  })

  it('cờ lỗi làm đúng khối đó trả 503', () => {
    const status = (path: string) => call('GET', path, demo).status
    localStorage.setItem('bfn.mock.fail', 'billing')
    expect([status('/api/me/billing'), status('/api/plans'), status('/api/me/usage')]).toEqual([
      503, 503, 200,
    ])
    localStorage.setItem('bfn.mock.fail', 'usage')
    expect([status('/api/me/usage'), status('/api/me/usage/entries')]).toEqual([503, 503])
    localStorage.setItem('bfn.mock.fail', 'billing-settings')
    expect([status('/api/me/billing/settings'), status('/api/me/billing')]).toEqual([503, 200])
  })
})

it('quota không có cycle (backend thật) chỉ còn hạn mức ngày', () => {
  const base = { limit: 5, used: 2, resetsAt: '2026-12-16T00:00:00Z' }
  expect(quotaState(base)).toEqual({
    left: 3,
    dayLimit: 5,
    reason: null,
    availableAt: base.resetsAt,
  })
  expect(quotaState({ ...base, used: 5 })).toMatchObject({ reason: 'DAY', left: 0 })
})
