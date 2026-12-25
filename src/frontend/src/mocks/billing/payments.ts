/**
 * Đổi gói và trả tiền: báo giá, sang cổng, hẹn đổi gói, "Giữ gói", "Trả ngay".
 * Client chỉ gửi mã gói và `quoteId`; mọi số tiền tính ở đây. Cờ lỗi `bfn.mock.fail`:
 * billing-pay (mọi lệnh ở tệp này trả 503).
 */
import { ROUTES } from '@/config/appConfig'
import { failing } from '@/mocks/mockFlags'
import { fail, ok, unavailable } from '@/mocks/responses'
import type { PlanId } from '@/types/billing.types'
import { addDays, addMonths, isoDate } from './dates'
import { billingOfRecord, cycleLeft, type BillingRecord } from './ledger'
import { PLANS, priceOfId } from './plans'
import type { LedgerRow } from './sample'
import {
  currentCycle,
  cycleDates,
  pendingPayment,
  type Payment,
  type StoredQuote,
  type Subscription,
} from './subscription'

export const QUOTE_TTL_MS = 10 * 60_000

export const PAYMENT_PATHS = [
  '/api/me/billing/quote',
  '/api/me/billing/checkout',
  '/api/me/billing/schedule',
  '/api/me/billing/retry',
]

export const checkoutUrl = (paymentId: string) =>
  ROUTES.mockCheckout.replace(':sessionId', paymentId)

const invalid = (field: string, message: string) =>
  fail(400, 'VALIDATION_FAILED', 'Invalid data', [{ field, message }])
const expired = () => fail(409, 'QUOTE_EXPIRED', 'Quote expired')
/** Đang chờ xác nhận hoặc đang nợ thì chưa đổi gói được. */
const locked = () => fail(409, 'PLAN_CHANGE_LOCKED', 'Plan cannot change now')
const isLocked = (sub: Subscription) => !!pendingPayment(sub) || !!sub.pastDue

const planId = (value: unknown): PlanId | null =>
  typeof value === 'string' && Object.hasOwn(PLANS, value) ? (value as PlanId) : null

/** Báo giá chỉ đúng khi gói chưa đổi từ lúc báo. */
const basisOf = (sub: Subscription) => `${currentCycle(sub).startAt}|${currentCycle(sub).plan}`

function quote(record: BillingRecord, rows: LedgerRow[], plan: PlanId, now: number): StoredQuote {
  const { sub } = record
  const cycle = currentCycle(sub)
  const price = priceOfId(plan)
  const up = price > priceOfId(cycle.plan)
  const today = isoDate(now)
  const after = addMonths(today, 1)
  const renew = cycle.endAt.slice(0, 10)
  const made: StoredQuote = {
    quoteId: `q-${crypto.randomUUID()}`,
    plan,
    amountVnd: up ? price : 0,
    taxVnd: up ? PLANS[plan].taxVnd : 0,
    cycle: up ? { from: today, to: addDays(after, -1) } : cycleDates(cycle),
    carried: up && cycle.paidVnd > 0 ? cycleLeft(record, rows) : 0,
    next: up ? { at: after, amountVnd: price } : price ? { at: renew, amountVnd: price } : null,
    expiresAt: new Date(now + QUOTE_TTL_MS).toISOString(),
    basis: basisOf(sub),
  }
  sub.quotes = [...sub.quotes.filter((item) => Date.parse(item.expiresAt) > now), made].slice(-5)
  return made
}

/** Mỗi lúc chỉ một phiên trả tiền còn mở, để tab cũ ở cổng không trả thêm lần nữa. */
function openPayment(
  sub: Subscription,
  fields: Pick<Payment, 'kind' | 'plan' | 'amountVnd' | 'quoteId'>,
  now: number,
): Payment {
  for (const item of sub.payments) if (item.status === 'OPEN') item.status = 'CANCELLED'
  const payment: Payment = {
    ...fields,
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date(now).toISOString(),
    status: 'OPEN',
    at: null,
    confirmAt: null,
  }
  sub.payments.push(payment)
  return payment
}

const redirect = (payment: Payment) => ok({ redirectUrl: checkoutUrl(payment.id) })

function checkout(sub: Subscription, quoteId: unknown, now: number): Response {
  if (isLocked(sub)) return locked()
  const found = sub.quotes.find((item) => item.quoteId === quoteId)
  if (!found || Date.parse(found.expiresAt) <= now || found.basis !== basisOf(sub)) return expired()
  if (!found.amountVnd) return invalid('quoteId', 'nothing to pay')
  // Bấm hai lần: trả lại đúng phiên đã mở.
  const open = sub.payments.find((item) => item.status === 'OPEN' && item.quoteId === quoteId)
  return redirect(
    open ??
      openPayment(
        sub,
        { kind: 'UPGRADE', plan: found.plan, amountVnd: found.amountVnd, quoteId: found.quoteId },
        now,
      ),
  )
}

function retry(sub: Subscription, now: number): Response {
  if (pendingPayment(sub)) return locked()
  if (!sub.pastDue) return fail(409, 'NOTHING_TO_PAY', 'No unpaid invoice')
  const { plan } = currentCycle(sub)
  const open = sub.payments.find((item) => item.status === 'OPEN' && item.kind === 'RETRY')
  return redirect(
    open ??
      openPayment(sub, { kind: 'RETRY', plan, amountVnd: priceOfId(plan), quoteId: null }, now),
  )
}

export function paymentResponse(
  method: string,
  path: string,
  body: Record<string, unknown>,
  record: BillingRecord,
  rows: LedgerRow[],
  now: number,
): Response | null {
  const { sub } = record
  const keep = path === '/api/me/billing/schedule' && method === 'DELETE'
  if (method !== 'POST' && !keep) return null
  if (failing('billing-pay')) return unavailable()
  if (path === '/api/me/billing/checkout') return checkout(sub, body.quoteId, now)
  if (path === '/api/me/billing/retry') return retry(sub, now)
  if (isLocked(sub)) return locked()
  if (keep) {
    sub.scheduled = null
    return ok(billingOfRecord(record, rows, now))
  }
  const plan = planId(body.plan)
  const current = currentCycle(sub).plan
  if (!plan || plan === current) return invalid('plan', 'must be another plan')
  if (path === '/api/me/billing/quote') {
    const { basis, ...made } = quote(record, rows, plan, now)
    void basis
    return ok(made)
  }
  if (priceOfId(plan) > priceOfId(current)) return invalid('plan', 'must be a lower plan')
  sub.scheduled = plan
  return ok(billingOfRecord(record, rows, now))
}
