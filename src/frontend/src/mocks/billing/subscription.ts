/**
 * Trạng thái gói của một người dùng: các kỳ, gói đã hẹn, lần thu lỗi, giao dịch và hóa đơn.
 * Bảy tình huống của `bfn.mock.billing` chỉ là điểm xuất phát; từ đó mọi thay đổi ghi vào đây.
 *
 * `settle` áp dụng theo đúng thứ tự thời gian mọi việc đã tới hạn (cổng xác nhận, hết kỳ, thu
 * lại, hạ về Miễn phí), nên đọc muộn mấy tháng vẫn ra cùng kết quả như đọc đúng lúc.
 */
import type { Billing, Buyer, Invoice, PlanId, Quote } from '@/types/billing.types'
import { addDays, addMonths, isoDate, startOfDay } from './dates'
import { PLANS, priceOfId } from './plans'
import { SETUPS, type Scene } from './sample'

export type StoredCycle = {
  /** Mốc bắt đầu (tính cả) và kết thúc (không tính). Nâng gói cắt kỳ ở giữa ngày. */
  startAt: string
  endAt: string
  /** Ngày thu tiền lăn theo `anchor` cộng `index` tháng, nên cuối tháng không bị trôi ngày. */
  anchor: string
  index: number
  /** Gói, lượt và tiền chụp lại, không đổi khi đổi gói sau này. */
  plan: PlanId
  perCycle: number
  paidVnd: number
  /** Cộng lượt còn lại của kỳ liền trước (nâng gói trả phí). */
  carries: boolean
}

export type Payment = {
  id: string
  kind: 'UPGRADE' | 'RETRY'
  plan: PlanId
  amountVnd: number
  quoteId: string | null
  createdAt: string
  /** OPEN: đang ở trang của cổng. PENDING: cổng đã nhận tiền, chưa có xác nhận. */
  status: 'OPEN' | 'PENDING' | 'PAID' | 'DECLINED' | 'CANCELLED'
  /** Lúc cổng nhận tiền hoặc từ chối. */
  at: string | null
  /** Giả lập: lúc xác nhận tới. null: không tự tới. */
  confirmAt: number | null
}

export type StoredQuote = Quote & { basis: string }

export type Subscription = {
  /** Gói đã hẹn từ kỳ sau (hạ gói hoặc hủy). */
  scheduled: PlanId | null
  /** Thu kỳ hiện tại bị lỗi: hóa đơn đang nợ và số lần thu lại đã chạy. */
  pastDue: { invoiceId: string; retried: number } | null
  /** Cũ trước, kỳ cuối là kỳ hiện tại. */
  cycles: StoredCycle[]
  card: Billing['card']
  quotes: StoredQuote[]
  payments: Payment[]
  invoices: Invoice[]
  buyer: Buyer
  cardSessions?: { id: string; closed: boolean }[]
}

export const currentCycle = (sub: Subscription) => sub.cycles[sub.cycles.length - 1]

/** `from` và `to` đều tính cả ngày đó. */
export const cycleDates = ({ startAt, endAt }: StoredCycle) => ({
  from: startAt.slice(0, 10),
  to: isoDate(Date.parse(endAt) - 1),
})

/** Gói quyết định hạn mức lúc này. Chưa thu được tiền kỳ mới thì tạm dùng gói Miễn phí. */
export const limitPlanId = (sub: Subscription): PlanId =>
  sub.pastDue ? 'FREE' : currentCycle(sub).plan

/** Thu lại sau 3 và 6 ngày; sau 7 ngày thì về Miễn phí. */
export function retryDates(cycle: StoredCycle) {
  const { from } = cycleDates(cycle)
  return [addDays(from, 3), addDays(from, 6)]
}
export const graceEnd = (cycle: StoredCycle) => addDays(cycleDates(cycle).from, 7)

export const pendingPayment = (sub: Subscription) =>
  sub.payments.find((payment) => payment.status === 'PENDING')

const midnight = (date: string) => date + 'T00:00:00.000Z'

function monthlyCycle(plan: PlanId, anchor: string, index: number): StoredCycle {
  return {
    startAt: midnight(addMonths(anchor, index)),
    endAt: midnight(addMonths(anchor, index + 1)),
    anchor,
    index,
    plan,
    perCycle: PLANS[plan].perCycle,
    paidVnd: priceOfId(plan),
    carries: false,
  }
}

const event = (
  at: string,
  kind: Invoice['events'][number]['kind'],
  note: string | null = null,
) => ({ at, kind, note })

function addInvoice(
  sub: Subscription,
  cycle: StoredCycle,
  at: string,
  status: Invoice['status'],
  events: Invoice['events'],
): Invoice {
  const { netVnd, taxVnd } = PLANS[cycle.plan]
  const invoice: Invoice = {
    id: `BFN-${at.slice(0, 4)}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    at,
    plan: cycle.plan,
    cycle: cycleDates(cycle),
    lines: [
      { kind: 'PLAN', amountVnd: netVnd },
      { kind: 'TAX', amountVnd: taxVnd },
    ],
    totalVnd: netVnd + taxVnd,
    refundedVnd: status === 'REFUNDED' ? netVnd + taxVnd : 0,
    status,
    buyer: { ...sub.buyer },
    events,
  }
  sub.invoices.push(invoice)
  return invoice
}

/** Một lần thu thành công lúc bắt đầu kỳ. */
const paidInvoice = (sub: Subscription, cycle: StoredCycle, at: string) =>
  addInvoice(sub, cycle, at, 'PAID', [event(at, 'CREATED'), event(at, 'PAID')])

const cardOf = (at: number) => ({
  last4: '4242',
  expires: `08/${new Date(at).getUTCFullYear() + 2}`,
})

/** Lịch sử gói và hóa đơn mẫu của một tình huống, tính lùi từ lúc tạo. */
export function seedSubscription(scene: Scene, seededAt: number, buyer: Buyer): Subscription {
  const { plan, cycleAge } = SETUPS[scene]
  const anchor = addDays(isoDate(seededAt), -cycleAge)
  const sub: Subscription = {
    scheduled: scene === 'ending' ? 'FREE' : null,
    pastDue: null,
    cycles: [],
    card: priceOfId(plan) ? cardOf(seededAt) : null,
    quotes: [],
    payments: [],
    invoices: [],
    buyer,
  }
  // Ba kỳ trước, để lịch sử mẫu kéo dài hơn một kỳ có chỗ nằm.
  for (const index of scene === 'fresh' ? [0] : [-3, -2, -1, 0]) {
    const cycle = monthlyCycle(plan, anchor, index)
    sub.cycles.push(cycle)
    if (!cycle.paidVnd) continue
    const at = cycle.startAt
    if (scene === 'late' && index === 0) {
      cycle.paidVnd = 0
      const invoice = addInvoice(sub, cycle, at, 'UNPAID', [
        event(at, 'CREATED'),
        event(at, 'DECLINED', 'Ngân hàng từ chối thẻ'),
      ])
      sub.pastDue = { invoiceId: invoice.id, retried: 0 }
      continue
    }
    paidInvoice(sub, cycle, at)
    // Một lần thu trùng đã hoàn, để có đủ trạng thái hóa đơn.
    if (index === -2) {
      const back = midnight(addDays(cycleDates(cycle).from, 1))
      addInvoice(sub, cycle, at, 'REFUNDED', [
        event(at, 'CREATED'),
        event(at, 'PAID'),
        event(back, 'REFUNDED', 'Cổng thanh toán thu trùng hai lần. Đã hoàn đủ lần thứ hai.'),
      ])
    }
  }
  if (scene === 'pending') {
    const at = new Date(seededAt).toISOString()
    sub.payments.push({
      id: 'pay-seed',
      kind: 'UPGRADE',
      plan: 'PERSONAL',
      amountVnd: priceOfId('PERSONAL'),
      quoteId: null,
      createdAt: at,
      status: 'PENDING',
      at,
      confirmAt: null,
    })
  }
  return sub
}

/** Cổng xác nhận đã nhận tiền. Gói chỉ đổi ở đây. */
function confirm(sub: Subscription, payment: Payment, time: number) {
  payment.status = 'PAID'
  const at = new Date(time).toISOString()
  const prev = currentCycle(sub)
  if (payment.kind === 'RETRY') {
    const invoice = sub.invoices.find((item) => item.id === sub.pastDue?.invoiceId)
    if (!invoice) return
    invoice.status = 'PAID'
    invoice.events.push(event(at, 'PAID'))
    prev.paidVnd = payment.amountVnd
    sub.pastDue = null
    return
  }
  // Kỳ mới bắt đầu lúc này; kỳ cũ dừng lại, giữ nguyên gói và giá của nó.
  const cycle = {
    ...monthlyCycle(payment.plan, at.slice(0, 10), 0),
    startAt: at,
    paidVnd: payment.amountVnd,
    carries: prev.paidVnd > 0,
  }
  prev.endAt = at
  sub.cycles.push(cycle)
  sub.scheduled = null
  sub.card ??= cardOf(time)
  addInvoice(sub, cycle, at, 'PAID', [event(payment.createdAt, 'CREATED'), event(at, 'PAID')])
}

/** Hết kỳ: áp dụng gói đã hẹn rồi thu tiền kỳ mới. */
function renew(sub: Subscription) {
  const prev = currentCycle(sub)
  const cycle = monthlyCycle(sub.scheduled ?? prev.plan, prev.anchor, prev.index + 1)
  sub.scheduled = null
  sub.cycles.push(cycle)
  if (cycle.paidVnd) paidInvoice(sub, cycle, cycle.startAt)
}

/** Sau 7 ngày không thu được: kỳ đang chạy thành kỳ Miễn phí, không cấp thêm lượt. */
function dropToFree(sub: Subscription) {
  Object.assign(currentCycle(sub), {
    plan: 'FREE',
    perCycle: PLANS.FREE.perCycle,
    paidVnd: 0,
  })
  sub.pastDue = null
}

export function settle(sub: Subscription, now: number) {
  for (;;) {
    const cycle = currentCycle(sub)
    let due = { at: Date.parse(cycle.endAt), run: () => renew(sub) }
    const consider = (at: number, run: () => void) => {
      if (at < due.at) due = { at, run }
    }
    const pending = pendingPayment(sub)
    if (pending && pending.confirmAt !== null) {
      const at = pending.confirmAt
      consider(at, () => confirm(sub, pending, at))
    }
    const late = sub.pastDue
    if (late) {
      const retry = retryDates(cycle)[late.retried]
      if (retry) {
        consider(startOfDay(retry), () => {
          const invoice = sub.invoices.find((item) => item.id === late.invoiceId)
          invoice?.events.push(event(midnight(retry), 'DECLINED', 'Ngân hàng từ chối thẻ'))
          late.retried++
        })
      }
      // Đang chờ xác nhận lần "Trả ngay" thì chưa hạ gói.
      if (pending?.kind !== 'RETRY') consider(startOfDay(graceEnd(cycle)), () => dropToFree(sub))
    }
    if (due.at > now) return
    due.run()
  }
}
