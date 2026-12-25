import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { quotaState } from '@/features/billing/quota'
import { readBudget, saveBudget } from '@/mocks/admin/budgetStore'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleWorkspaceRequest, MOCK_PROCESSING_MS } from '@/mocks/workspaceMock'
import type { Billing, Plan, Quote, Usage, UsageEntry } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { chargeOf } from './ledger'
import { STUCK_AGE_MS } from './gateway'

type User = { userId: string; email: string }
const demo: User = { userId: 'demo-user', email: DEMO_ACCOUNT.email }
const fresh: User = { userId: 'u-new', email: 'moi@example.com' }
const NOW = Date.parse('2026-12-15T12:00:00Z')
const MINUTE = 60_000
const DAY = 86_400_000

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
const data = async <T>(response: Response): Promise<T> => (await response.json()).data
const read = <T>(target: string, user: User, now = NOW) => data<T>(call('GET', target, user, now))
const billing = (user: User, now = NOW) => read<Billing>('/api/me/billing', user, now)
const quota = (user: User, now = NOW) => read<AnalysisQuota>('/api/me/quota', user, now)
const usage = (user: User, now = NOW, cycle = '') =>
  read<Usage>('/api/me/usage' + (cycle && '?cycle=' + cycle), user, now)
const entries = async (user: User, now = NOW, query = '') =>
  (await read<{ items: UsageEntry[] }>('/api/me/usage/entries' + query, user, now)).items
const submit = (user: User, name: string, now = NOW) =>
  call('POST', '/api/me/analyses', user, now, {
    type: 'URL',
    url: 'https://example.com/trade/' + name,
  })
const scene = (name: string) => localStorage.setItem('bfn.mock.billing', name)

const post = (path: string, user: User, body: Record<string, unknown> = {}, now = NOW) =>
  call('POST', '/api/me/billing/' + path, user, now, body)
const getQuote = (user: User, plan: string, now = NOW) =>
  data<Quote>(post('quote', user, { plan }, now))
const sessionOf = async (response: Response) =>
  (await data<{ redirectUrl: string }>(response)).redirectUrl.split('/').pop()!
/** Báo giá rồi sang cổng: trả về mã phiên trả tiền. */
async function toGateway(user: User, plan: string, now = NOW) {
  const { quoteId } = await getQuote(user, plan, now)
  return sessionOf(post('checkout', user, { quoteId }, now))
}
const gateway = (id: string, outcome: string, now = NOW) =>
  call('POST', '/api/mock-gateway/' + id, null, now, { outcome })
/** Trả thành công; xác nhận tới sau 1,5 giây, đọc lại lúc `now + 2 giây`. */
async function buy(user: User, plan: string, now = NOW) {
  gateway(await toGateway(user, plan, now), 'PAY', now)
  return now + 2000
}

/** Quota, billing, usage và sổ từng lượt của kỳ hiện tại cùng một số. */
async function expectTotals(user: User, now: number) {
  const q = await quota(user, now)
  const u = await usage(user, now)
  const b = await billing(user, now)
  const rows = await entries(user, now, '?cycle=' + u.cycle.from)
  const total = rows.reduce((sum, row) => sum + chargeOf(row), 0)
  expect(u.charged).toBe(total)
  expect(q.cycle!.used).toBe(total)
  expect(u.days.reduce((sum, day) => sum + day.charged, 0)).toBe(total)
  expect(q.cycle!.limit).toBe(u.cycle.limit)
  expect(b.cycle.from).toBe(u.cycle.from)
  expect(b.cycle.to).toBe(u.cycle.to)
  if (rows.length) expect(rows[0].remaining).toBe(q.cycle!.limit - total)
  expect(new Set(u.cycles.map((cycle) => cycle.from)).size).toBe(u.cycles.length)
}

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

describe('mua và nâng gói', () => {
  it('Miễn phí lên Cá nhân: chỉ đổi khi cổng xác nhận, kỳ mới bắt đầu hôm nay', async () => {
    submit(fresh, 'truoc')
    const quoted = await getQuote(fresh, 'PERSONAL')
    expect(quoted).toMatchObject({
      amountVnd: 297_000,
      taxVnd: 27_000,
      carried: 0,
      cycle: { from: '2026-12-15', to: '2027-01-14' },
      next: { at: '2027-01-15', amountVnd: 297_000 },
    })
    expect(quoted).not.toHaveProperty('basis')
    const id = await sessionOf(post('checkout', fresh, { quoteId: quoted.quoteId }))
    // Đang ở trang của cổng thì chưa có gì đổi.
    expect(await billing(fresh)).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
      lastPayment: null,
    })
    expect((await gateway(id, 'PAY').json()).data).toMatchObject({
      status: 'PENDING',
      returnUrl: '/workspace/billing',
    })
    expect(await billing(fresh)).toMatchObject({
      plan: 'FREE',
      status: 'PENDING',
      pendingPlan: 'PERSONAL',
      lastPayment: { id, status: 'PENDING' },
    })
    expect((await quota(fresh)).limit).toBe(5)

    const later = NOW + 2000
    expect(await billing(fresh, later)).toMatchObject({
      plan: 'PERSONAL',
      status: 'ACTIVE',
      pendingPlan: null,
      cycle: { from: '2026-12-15', to: '2027-01-14', carried: 0 },
      card: { last4: '4242' },
      totalPaidVnd: 297_000,
      invoiceCount: 1,
      lastPayment: { id, status: 'PAID' },
    })
    // Lượt đã gửi sáng nay vẫn tính vào ngày, nhưng kỳ mới đủ 150 lượt.
    expect(await quota(fresh, later)).toMatchObject({
      limit: 20,
      used: 1,
      cycle: { limit: 150, used: 0 },
    })
    await expectTotals(fresh, later)
  })

  it('Cá nhân lên Chuyên sâu cộng lượt còn lại đúng một lần; kỳ cũ giữ gói và giá cũ', async () => {
    const before = await quota(demo)
    const left = before.cycle!.limit - before.cycle!.used
    const old = await usage(demo)
    const quoted = await getQuote(demo, 'PRO')
    expect(quoted).toMatchObject({ amountVnd: 704_000, carried: left })
    const later = await buy(demo, 'PRO')
    expect(await billing(demo, later)).toMatchObject({
      plan: 'PRO',
      cycle: { from: '2026-12-15', to: '2027-01-14', carried: left },
      totalPaidVnd: 1_188_000 + 704_000,
      invoiceCount: 5,
    })
    expect(await quota(demo, later)).toMatchObject({
      limit: 50,
      used: before.used,
      cycle: { limit: 400 + left, used: 0 },
    })
    await expectTotals(demo, later)
    const previous = await usage(demo, later, old.cycle.from)
    expect(previous).toMatchObject({
      plan: 'PERSONAL',
      paidVnd: 297_000,
      charged: old.charged,
      cycle: { from: old.cycle.from, to: '2026-12-15', limit: 150 },
    })
    // Kỳ sau không còn lượt chuyển sang.
    const next = Date.parse('2027-01-15T00:00:01Z')
    expect(await quota(demo, next)).toMatchObject({ cycle: { limit: 400 } })
    expect((await billing(demo, next)).invoiceCount).toBe(6)
  })

  it('bấm trả hai lần dùng chung một phiên; cổng gửi xác nhận nhiều lần chỉ xử lý một lần', async () => {
    const { quoteId } = await getQuote(demo, 'PRO')
    const first = await sessionOf(post('checkout', demo, { quoteId }))
    expect(await sessionOf(post('checkout', demo, { quoteId }))).toBe(first)
    for (let i = 0; i < 3; i++) expect(gateway(first, 'PAY', NOW + i).status).toBe(200)
    const later = NOW + 5000
    const once = await billing(demo, later)
    expect(gateway(first, 'PAY', later).status).toBe(200)
    expect(await billing(demo, later)).toEqual(once)
    expect(once.invoiceCount).toBe(5)
    // Đã chuyển lượt một lần, không cộng dồn.
    const q = await quota(demo, later)
    expect(q.cycle!.limit).toBe(400 + once.cycle.carried)
  })

  it('mở phiên mới thì phiên cũ không trả được nữa', async () => {
    const old = await toGateway(demo, 'PRO')
    await toGateway(demo, 'PRO')
    const res = gateway(old, 'PAY')
    expect(res.status).toBe(409)
    expect((await res.json()).error.code).toBe('SESSION_CLOSED')
    expect(await billing(demo)).toMatchObject({ plan: 'PERSONAL', status: 'ACTIVE' })
  })

  it('bị từ chối: gói giữ nguyên, không có hóa đơn', async () => {
    const before = await billing(demo)
    const id = await toGateway(demo, 'PRO')
    expect((await gateway(id, 'DECLINE').json()).data.returnUrl).toBe('/workspace/billing/plans')
    expect(await billing(demo, NOW + MINUTE)).toEqual({
      ...before,
      lastPayment: {
        id,
        plan: 'PRO',
        amountVnd: 704_000,
        status: 'DECLINED',
        at: new Date(NOW).toISOString(),
      },
    })
  })

  it('đóng trang không trả: không khóa gì, mua lại được', async () => {
    const before = await billing(demo)
    gateway(await toGateway(demo, 'PRO'), 'CANCEL')
    expect(await billing(demo)).toEqual(before)
    expect(post('quote', demo, { plan: 'PRO' }).status).toBe(200)
  })

  it('chờ quá lâu: khóa đổi gói, lúc nhận tiền giữ nguyên, có xác nhận thì đổi', async () => {
    const id = await toGateway(demo, 'PRO')
    gateway(id, 'STUCK')
    const pending = await billing(demo, NOW + 1000)
    expect(pending).toMatchObject({ status: 'PENDING', pendingPlan: 'PRO' })
    expect(Date.parse(pending.lastPayment!.at)).toBe(NOW - STUCK_AGE_MS)
    for (const [method, path, body] of [
      ['POST', 'quote', { plan: 'FREE' }],
      ['POST', 'checkout', { quoteId: 'x' }],
      ['POST', 'schedule', { plan: 'FREE' }],
      ['DELETE', 'schedule', {}],
      ['POST', 'retry', {}],
    ] as const) {
      const res = call(method, '/api/me/billing/' + path, demo, NOW + 1000, body)
      expect(res.status, path).toBe(409)
      expect((await res.json()).error.code).toBe('PLAN_CHANGE_LOCKED')
    }
    expect(await billing(demo, NOW + 2 * MINUTE)).toMatchObject({ plan: 'PRO', status: 'ACTIVE' })
  })

  it('báo giá quá hạn hoặc gói đã đổi: 409 QUOTE_EXPIRED, không mở phiên trả tiền', async () => {
    const { quoteId } = await getQuote(demo, 'PRO')
    const late = post('checkout', demo, { quoteId }, NOW + 11 * MINUTE)
    expect(late.status).toBe(409)
    expect((await late.json()).error.code).toBe('QUOTE_EXPIRED')
    // Qua kỳ mới thì báo giá của kỳ cũ cũng hết dùng.
    const edge = Date.parse('2026-12-28T23:59:00Z')
    const old = await getQuote(demo, 'PRO', edge)
    expect(post('checkout', demo, { quoteId: old.quoteId }, edge + 2 * MINUTE).status).toBe(409)
    expect(post('checkout', demo, { quoteId: 'khong-co' }).status).toBe(409)
  })

  it('từ chối mã gói sai và gói đang dùng; client không gửi được số tiền', async () => {
    expect(post('quote', demo, { plan: 'PERSONAL' }).status).toBe(400)
    expect(post('quote', demo, { plan: 'VIP' }).status).toBe(400)
    const quoted = await data<Quote>(post('quote', demo, { plan: 'PRO', amountVnd: 1 }))
    expect(quoted.amountVnd).toBe(704_000)
    expect(post('schedule', demo, { plan: 'PRO' }).status).toBe(400)
    expect(post('retry', demo).status).toBe(409)
    expect(post('quote', null as unknown as User, { plan: 'PRO' }).status).toBe(401)
  })

  it('bài đang chạy lúc nâng gói bị lỗi sau đó: lượt hoàn vẫn được chuyển sang', async () => {
    let now = await buy(fresh, 'PERSONAL')
    call('POST', '/api/me/analyses', fresh, now, { type: 'URL', url: 'https://example.com/fail' })
    now = await buy(fresh, 'PRO', now + 1000)
    expect((await quota(fresh, now)).cycle!.limit).toBe(400 + 149)
    const done = now + MOCK_PROCESSING_MS
    expect((await quota(fresh, done)).cycle!.limit).toBe(400 + 150)
    await expectTotals(fresh, done)
  })

  it('đăng ký rồi mua ngay trong ngày: hai kỳ cùng ngày bắt đầu, chỉ kê kỳ mới', async () => {
    submit(fresh, 'sang')
    const later = await buy(fresh, 'PERSONAL')
    submit(fresh, 'chieu', later)
    const u = await usage(fresh, later)
    expect(u.cycles).toEqual([{ from: '2026-12-15', to: '2027-01-14' }])
    expect(u.charged).toBe(1)
    expect((await entries(fresh, later)).map((row) => row.remaining)).toEqual([149, 29])
    await expectTotals(fresh, later)
  })
})

describe('hạ, hủy, giữ gói', () => {
  const renew = Date.parse('2026-12-29T00:00:01Z')

  it('hạ gói có hiệu lực kỳ sau, hôm nay không thu', async () => {
    const later = await buy(demo, 'PRO')
    const quoted = await getQuote(demo, 'PERSONAL', later)
    expect(quoted).toMatchObject({
      amountVnd: 0,
      carried: 0,
      cycle: { from: '2026-12-15', to: '2027-01-14' },
      next: { at: '2027-01-15', amountVnd: 297_000 },
    })
    const scheduled = await data<Billing>(post('schedule', demo, { plan: 'PERSONAL' }, later))
    expect(scheduled).toMatchObject({
      plan: 'PRO',
      status: 'ACTIVE',
      next: { plan: 'PERSONAL', at: '2027-01-15', amountVnd: 297_000 },
    })
    expect((await quota(demo, later)).limit).toBe(50)
    const next = Date.parse('2027-01-15T00:00:00Z')
    expect(await billing(demo, next)).toMatchObject({
      plan: 'PERSONAL',
      next: { plan: 'PERSONAL', amountVnd: 297_000 },
      totalPaidVnd: 1_188_000 + 704_000 + 297_000,
    })
    expect(await quota(demo, next)).toMatchObject({ limit: 20, cycle: { limit: 150 } })
    expect(await usage(demo, next, '2026-12-15')).toMatchObject({ plan: 'PRO', paidVnd: 704_000 })
  })

  it('hủy: dùng tiếp tới hết kỳ, tới ngày thì về Miễn phí và không thu nữa', async () => {
    const quoted = await getQuote(demo, 'FREE')
    expect(quoted).toMatchObject({ amountVnd: 0, next: null, cycle: { to: '2026-12-28' } })
    expect(await data<Billing>(post('schedule', demo, { plan: 'FREE' }))).toMatchObject({
      plan: 'PERSONAL',
      status: 'ENDING',
      next: { plan: 'FREE', at: '2026-12-29', amountVnd: 0 },
    })
    expect((await quota(demo)).limit).toBe(20)
    expect(await billing(demo, renew)).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
      next: null,
      invoiceCount: 4,
    })
    expect(await quota(demo, renew)).toMatchObject({ limit: 5, cycle: { limit: 30 } })
    expect((await billing(demo, renew + 100 * DAY)).invoiceCount).toBe(4)
  })

  it('giữ gói bỏ lịch hẹn, tới ngày vẫn gia hạn gói cũ', async () => {
    scene('ending')
    const kept = await data<Billing>(call('DELETE', '/api/me/billing/schedule', demo))
    expect(kept).toMatchObject({ status: 'ACTIVE', next: { plan: 'PERSONAL', amountVnd: 297_000 } })
    expect(await billing(demo, renew)).toMatchObject({ plan: 'PERSONAL', invoiceCount: 5 })
  })

  it('đọc sau nhiều tháng: mỗi kỳ một lần thu', async () => {
    await billing(demo)
    const later = Date.parse('2027-03-30T00:00:00Z')
    expect(await billing(demo, later)).toMatchObject({
      cycle: { from: '2027-03-29', to: '2027-04-28' },
      invoiceCount: 8,
      totalPaidVnd: 8 * 297_000,
    })
    await expectTotals(demo, later)
  })
})

describe('thu tiền lỗi', () => {
  it('dùng hạn mức Miễn phí; trả ngay thì có lại hạn mức của kỳ, trừ số đã dùng', async () => {
    scene('late')
    expect((await quota(demo)).limit).toBe(5)
    const id = await sessionOf(post('retry', demo))
    expect(await sessionOf(post('retry', demo))).toBe(id)
    gateway(id, 'PAY')
    // Đang chờ xác nhận vẫn còn hạn mức Miễn phí.
    expect(await billing(demo)).toMatchObject({ status: 'PENDING', invoiceCount: 3 })
    expect((await quota(demo)).limit).toBe(5)
    const later = NOW + 2000
    expect(await billing(demo, later)).toMatchObject({
      plan: 'PERSONAL',
      status: 'ACTIVE',
      retries: [],
      invoiceCount: 4,
      totalPaidVnd: 1_188_000,
    })
    expect(await quota(demo, later)).toMatchObject({
      limit: 20,
      cycle: { limit: 150, used: 3 },
    })
    await expectTotals(demo, later)
  })

  it('trả lại bị từ chối thì vẫn nợ', async () => {
    scene('late')
    const id = await sessionOf(post('retry', demo))
    expect((await gateway(id, 'DECLINE').json()).data.returnUrl).toBe('/workspace/billing')
    expect(await billing(demo, NOW + MINUTE)).toMatchObject({
      status: 'PAST_DUE',
      lastPayment: { status: 'DECLINED' },
    })
  })

  it('thu lại sau 3 và 6 ngày không được, sau 7 ngày về Miễn phí, không cấp thêm lượt', async () => {
    scene('late')
    const used = (await quota(demo)).cycle!.used
    expect((await billing(demo)).next).toMatchObject({ at: '2026-12-18' })
    expect((await billing(demo, NOW + 4 * DAY)).next).toMatchObject({ at: '2026-12-21' })
    expect(await billing(demo, Date.parse('2026-12-21T23:00:00Z'))).toMatchObject({
      status: 'PAST_DUE',
      retries: ['2026-12-18', '2026-12-21'],
      next: { at: '2026-12-22' },
    })
    const dropped = Date.parse('2026-12-22T00:00:00Z')
    expect(await billing(demo, dropped)).toMatchObject({
      plan: 'FREE',
      status: 'ACTIVE',
      next: null,
      retries: [],
      cycle: { from: '2026-12-15' },
      invoiceCount: 3,
    })
    expect(await quota(demo, dropped)).toMatchObject({ limit: 5, cycle: { limit: 30, used } })
    await expectTotals(demo, dropped)
  })
})

describe('bản ghi cũ', () => {
  it('bản ghi từ trước khi lưu gói được dựng lại phần gói, giữ sổ và cài đặt', async () => {
    const rows = await entries(demo)
    call('PUT', '/api/me/billing/settings', demo, NOW, {
      notifyNear: false,
      notifyOut: true,
      notifyBefore: true,
      selfLimit: 4,
    })
    const store = JSON.parse(localStorage.getItem('bfn.mock.workspace.2')!)
    delete store[demo.email].billing.sub
    localStorage.setItem('bfn.mock.workspace.2', JSON.stringify(store))
    expect(await billing(demo)).toMatchObject({ plan: 'PERSONAL', invoiceCount: 4 })
    expect(await entries(demo)).toEqual(rows)
    expect((await quota(demo)).selfLimit).toBe(4)
  })
})

describe('ngân sách của quản trị', () => {
  const at = Date.parse('2026-12-25T07:32:00Z')
  const base = () => readBudget().config!

  it('hạn mức ngày của gói Miễn phí theo số đã lưu, ở mọi nơi dùng bảng gói', async () => {
    saveBudget({ ...base(), userAnalysesPerDay: 2 })
    expect((await quota(fresh, at)).limit).toBe(2)
    const list = await data<{ items: Plan[] }>(call('GET', '/api/plans', null, at))
    expect(list.items.map((plan) => plan.perDay)).toEqual([2, 20, 50])
    expect(submit(fresh, '1', at).status).toBe(202)
    expect(submit(fresh, '2', at).status).toBe(202)
    expect(submit(fresh, '3', at).status).toBe(429)
    // Tài khoản đang nợ cũng dùng số này; gói trả phí không đổi.
    expect((await quota(demo, at)).limit).toBe(20)
    scene('late')
    expect((await quota(demo, at)).limit).toBe(2)
  })

  it('đặt 0 thì gói Miễn phí không gửi được, không phải "hết lượt hôm nay"', async () => {
    saveBudget({ ...base(), userAnalysesPerDay: 0 })
    expect(quotaState(await quota(fresh, at))).toMatchObject({ left: 0, reason: 'CLOSED' })
    expect(submit(fresh, '1', at).status).toBe(429)
    expect(await entries(fresh, at)).toEqual([])
    scene('paid')
    expect(submit(demo, '1', at).status).toBe(202)
  })

  it('chạm trần ngày thì không ai gửi được; không trừ lượt, không ghi sổ', async () => {
    await quota(demo, at)
    await quota(fresh, at)
    const before = await entries(demo, at)
    saveBudget({ ...base(), dailyUsd: 0.29 })
    for (const user of [demo, fresh]) {
      const res = submit(user, 'moi', at)
      expect(res.status).toBe(503)
      const error = (await res.json()).error
      expect(error).toMatchObject({ code: 'SERVICE_PAUSED' })
      expect(error).not.toHaveProperty('details')
    }
    expect(await entries(demo, at)).toEqual(before)
  })

  it('chạm mức ngừng nhận bài: chỉ chặn người đang dùng hạn mức Miễn phí', async () => {
    saveBudget({ ...base(), monthlyUsd: 10 })
    expect(submit(fresh, 'a', at).status).toBe(503)
    expect((await quota(fresh, at)).used).toBe(0)
    expect(submit(demo, 'a', at).status).toBe(202)
    // Đang nợ thì dùng hạn mức Miễn phí, nên cũng bị chặn.
    scene('late')
    expect(submit(demo, 'b', at).status).toBe(503)
  })

  it('đang bị chặn vẫn mở lại được báo cáo cũ, không trừ', async () => {
    expect(submit(fresh, 'cu', at).status).toBe(202)
    const done = at + MOCK_PROCESSING_MS
    await quota(fresh, done)
    saveBudget({ ...base(), dailyUsd: 0.29 })
    expect(submit(fresh, 'cu', done).status).toBe(200)
  })
})
