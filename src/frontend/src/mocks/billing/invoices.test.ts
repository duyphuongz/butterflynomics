import { beforeEach, describe, expect, it } from 'vitest'
import { handleMockRequest } from '@/mocks/mockApi'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import type { Billing, Invoice } from '@/types/billing.types'

const json = async <T>(r: Response): Promise<T> => (await r.json()).data
let token = ''
const call = (path: string, method = 'GET', body?: object) =>
  handleMockRequest('/api' + path, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
const list = async () => (await json<{ items: Invoice[] }>(call('/me/invoices'))).items
beforeEach(async () => {
  localStorage.clear()
  token = (
    await json<{ accessToken: string }>(
      handleMockRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(DEMO_ACCOUNT) }),
    )
  ).accessToken
})
describe('hóa đơn mock', () => {
  it.each(['paid', 'free', 'out', 'late', 'ending', 'pending', 'fresh'])(
    'khớp tổng ở cảnh %s',
    async (scene) => {
      localStorage.setItem('bfn.mock.billing', scene)
      const invoices = await list()
      const billing = await json<Billing>(call('/me/billing'))
      const paid = invoices.filter((i) => ['PAID', 'PARTLY_REFUNDED'].includes(i.status))
      expect(billing.invoiceCount).toBe(paid.length)
      expect(billing.totalPaidVnd).toBe(paid.reduce((s, i) => s + i.totalVnd - i.refundedVnd, 0))
      expect(invoices.map((i) => i.at)).toEqual(
        invoices
          .map((i) => i.at)
          .toSorted()
          .reverse(),
      )
    },
  )
  it('chi tiết, ảnh chụp và kiểm tra người mua', async () => {
    const first = (await list())[0]
    expect(await json(call('/me/invoices/' + first.id))).toEqual(first)
    expect(call('/me/invoices/unknown').status).toBe(404)
    expect(
      call('/me/billing/buyer', 'PUT', {
        kind: 'COMPANY',
        name: '',
        email: 'x',
        taxId: 'x',
        address: '',
      }).status,
    ).toBe(400)
    expect(
      call('/me/billing/buyer', 'PUT', { kind: 'PERSON', name: 'Mới', email: 'a@b.vn' }).status,
    ).toBe(200)
    expect((await json<Invoice>(call('/me/invoices/' + first.id))).buyer).toEqual(first.buyer)
  })
  it('đổi thẻ không thu tiền và các cờ lỗi', async () => {
    const before = await json<Billing>(call('/me/billing'))
    const invoices = await list()
    const { redirectUrl } = await json<{ redirectUrl: string }>(call('/me/billing/card', 'POST'))
    const gateway = '/mock-gateway/' + redirectUrl.split('/').pop()
    expect((await json<{ kind: string }>(call(gateway))).kind).toBe('CARD')
    expect(call(gateway, 'POST', { outcome: 'PAY' }).status).toBe(200)
    expect((await json<Billing>(call('/me/billing'))).totalPaidVnd).toBe(before.totalPaidVnd)
    expect(await list()).toEqual(invoices)
    for (const flag of ['invoices', 'buyer', 'card']) {
      localStorage.setItem('bfn.mock.fail', flag)
      expect(
        call(
          flag === 'invoices' ? '/me/invoices' : '/me/billing/' + flag,
          flag === 'card' ? 'POST' : 'GET',
        ).status,
      ).toBe(503)
    }
  })
  it('khóa hóa đơn theo tài khoản và từ chối đổi thẻ khi chưa có', async () => {
    const id = (await list())[0].id
    const registered = handleMockRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'other@example.com',
        password: 'Pass@1234',
        confirmPassword: 'Pass@1234',
      }),
    })
    token = (await json<{ accessToken: string }>(registered)).accessToken
    expect(call('/me/invoices/' + id).status).toBe(404)
    expect(call('/me/billing/card', 'POST').status).toBe(409)
  })
  it('trả nợ cập nhật hóa đơn và giữ ảnh chụp', async () => {
    localStorage.setItem('bfn.mock.billing', 'late')
    const unpaid = (await list()).find((i) => i.status === 'UNPAID')!
    expect(unpaid.events.some((e) => e.kind === 'DECLINED')).toBe(true)
    const session = await json<{ redirectUrl: string }>(call('/me/billing/retry', 'POST'))
    call('/mock-gateway/' + session.redirectUrl.split('/').pop(), 'POST', { outcome: 'PAY' })
    await new Promise((resolve) => setTimeout(resolve, 1600))
    expect((await json<Invoice>(call('/me/invoices/' + unpaid.id))).status).toBe('PAID')
  })
})
