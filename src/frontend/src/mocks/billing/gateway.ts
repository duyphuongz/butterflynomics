/**
 * Đóng vai cổng thanh toán và đường nó báo về backend. Chỉ trang giả lập gọi các endpoint
 * `/api/mock-gateway/:id`; backend thật nhận xác nhận có chữ ký từ cổng.
 * Một xác nhận gửi nhiều lần chỉ xử lý một lần.
 */
import { ROUTES } from '@/config/appConfig'
import { fail, ok } from '@/mocks/responses'
import type { PlanId } from '@/types/billing.types'
import type { BillingRecord } from './ledger'
import { settle, type Payment, type Subscription } from './subscription'

export type GatewayOutcome = 'PAY' | 'DECLINE' | 'CANCEL' | 'SLOW' | 'STUCK'

export type GatewaySession = {
  kind: Payment['kind']
  plan: PlanId
  amountVnd: number
  status: Payment['status']
}

/** Xác nhận tới sau bấy nhiêu mili giây. */
export const CONFIRM_MS = { PAY: 1500, SLOW: 30_000, STUCK: 60_000 }
/** "Đã chờ quá lâu": coi như cổng nhận tiền từ 16 phút trước. */
export const STUCK_AGE_MS = 16 * 60_000

const view = ({ kind, plan, amountVnd, status }: Payment): GatewaySession => ({
  kind,
  plan,
  amountVnd,
  status,
})

const closed = () => fail(409, 'SESSION_CLOSED', 'Payment session is closed')

/** Trang đích sau khi rời cổng: trả xong về Tổng quan, không trả được về Các gói. */
function returnUrl(payment: Payment) {
  const failed = payment.status === 'DECLINED' || payment.status === 'CANCELLED'
  return failed && payment.kind === 'UPGRADE' ? ROUTES.billingPlans : ROUTES.billing
}

function record(sub: Subscription, payment: Payment, outcome: GatewayOutcome, now: number) {
  if (outcome === 'CANCEL') {
    payment.status = 'CANCELLED'
    return
  }
  payment.at = new Date(outcome === 'STUCK' ? now - STUCK_AGE_MS : now).toISOString()
  if (outcome === 'DECLINE') {
    payment.status = 'DECLINED'
    if (payment.kind === 'RETRY') {
      const invoice = sub.invoices.find((item) => item.id === sub.pastDue?.invoiceId)
      invoice?.events.push({ at: payment.at, kind: 'DECLINED', note: 'Ngân hàng từ chối thẻ' })
    }
    return
  }
  payment.status = 'PENDING'
  payment.confirmAt = now + CONFIRM_MS[outcome]
}

export function gatewayResponse(
  method: string,
  sessionId: string,
  body: Record<string, unknown>,
  records: BillingRecord[],
  now: number,
): Response | null {
  if (method !== 'GET' && method !== 'POST') return null
  const cardOwner = records.find((item) =>
    item.sub?.cardSessions?.some((session) => session.id === sessionId),
  )
  if (cardOwner) {
    const session = cardOwner.sub.cardSessions!.find((item) => item.id === sessionId)!
    if (method === 'GET') return session.closed ? closed() : ok({ kind: 'CARD' })
    if (session.closed) return closed()
    if (body.outcome !== 'PAY' && body.outcome !== 'CANCEL')
      return fail(400, 'VALIDATION_FAILED', 'Invalid outcome')
    session.closed = true
    if (body.outcome === 'PAY')
      cardOwner.sub.card = { last4: '1234', expires: `08/${new Date(now).getUTCFullYear() + 2}` }
    return ok({ returnUrl: '/workspace/billing/invoices' })
  }
  const found = records.find((item) => item.sub?.payments.some((p) => p.id === sessionId))
  if (!found) return fail(404, 'NOT_FOUND', 'Payment session not found')
  const { sub } = found
  settle(sub, now)
  const payment = sub.payments.find((item) => item.id === sessionId)!
  if (method === 'GET') return ok(view(payment))

  const outcome = body.outcome as GatewayOutcome
  if (!['PAY', 'DECLINE', 'CANCEL', 'SLOW', 'STUCK'].includes(outcome))
    return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
      { field: 'outcome', message: 'unknown outcome' },
    ])
  if (payment.status === 'CANCELLED') return closed()
  // Đã xử lý rồi (bấm lại, cổng gửi lại): giữ nguyên.
  if (payment.status === 'OPEN') {
    if (payment.kind === 'RETRY' && !sub.pastDue) return closed()
    record(sub, payment, outcome, now)
    settle(sub, now)
  }
  return ok({ ...view(payment), returnUrl: returnUrl(payment) })
}
