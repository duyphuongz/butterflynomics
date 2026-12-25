import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, LoaderCircle } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Button } from '@/components/ui/button'
import type { Billing } from '@/types/billing.types'
import type { AnalysisQuota } from '@/types/workspace.types'
import { useBillingContent } from '../content'
import { dayAfter, fullDate, resetMoment } from '../format'
import { quotaState } from '../quota'
import { SELF_LIMIT_ID } from './ids'
import { usePlansContent } from './plans/content'
import { isOverdue } from './plans/redirect'
import { leaveForGateway } from './plans/redirect'
import { keepPlan, retryPayment } from '../services/billingApi'
import { ROUTES } from '@/config/appConfig'
import { useLanguage } from '@/hooks/useLanguage'

function Box({ title, text, action }: { title: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/20"
    >
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-medium">{title}</p>
        <p className="text-ink-muted">{text}</p>
      </div>
      {action}
    </div>
  )
}

const withIcon = 'inline-flex items-center gap-1.5'

/**
 * Một dải cho tình huống cần chú ý nhất: chờ xác nhận, thu lỗi, đã hẹn đổi hoặc hủy, rồi
 * hết lượt. Nút "Trả ngay", "Giữ gói" (phiên 18) và "Xem các gói" (phiên 18, ẩn ở gói cao
 * nhất) sẽ gắn vào `action` khi có trang.
 */
export function Banner({
  billing,
  quota,
  onBillingChange,
}: {
  billing?: Billing
  quota?: AnalysisQuota
  onBillingChange?: (billing: Billing) => void
}) {
  const t = useBillingContent()
  const p = usePlansContent()
  const language = useLanguage()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const sending = useRef(false)
  if (!billing) return null
  const { status, next, pendingPlan, cycle, plan } = billing
  async function action(kind: 'retry' | 'keep') {
    if (sending.current || !billing) return
    sending.current = true
    setBusy(true)
    setMessage('')
    try {
      if (kind === 'retry') {
        const result = await retryPayment()
        leaveForGateway(result.redirectUrl, billing.lastPayment?.id)
      } else {
        onBillingChange?.(await keepPlan())
        setMessage(p.kept(t.plans[plan]))
      }
    } catch {
      setMessage(p.actionFailed)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  const feedback = message && <p role="status">{message}</p>
  const plansLink = plan !== 'PRO' && (
    <Button asChild>
      <Link to={ROUTES.billingPlans}>{p.seePlans}</Link>
    </Button>
  )

  if (status === 'PENDING' && pendingPlan) {
    return (
      <Box
        title={
          <span className={withIcon}>
            <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
            {t.pendingTitle(t.plans[pendingPlan])}
          </span>
        }
        text={
          billing.lastPayment && isOverdue(billing.lastPayment.at)
            ? p.overdueText(billing.lastPayment.id, billing.lastPayment.at)
            : t.pendingText
        }
      />
    )
  }
  if (status === 'PAST_DUE' && next && billing.retries.length) {
    const [first, second = first] = billing.retries
    return (
      <Box
        title={<Bad>{t.lateTitle(t.money(next.amountVnd))}</Bad>}
        text={t.lateText(
          billing.card?.last4 ?? '',
          fullDate(first).slice(0, 5),
          fullDate(second).slice(0, 5),
          fullDate(dayAfter(second)),
        )}
        action={
          <div>
            <Link className="mr-3 underline" to={ROUTES.billingInvoices}>
              {language === 'vi' ? 'Xem hóa đơn' : 'View invoices'}
            </Link>
            <Button disabled={busy} onClick={() => void action('retry')}>
              {p.payNow}
            </Button>
            {feedback}
          </div>
        }
      />
    )
  }
  if (next && (status === 'ENDING' || next.plan !== plan)) {
    return (
      <Box
        title={
          <span className={withIcon}>
            <CalendarClock aria-hidden className="size-4" />
            {t.scheduledTitle(fullDate(next.at), t.plans[next.plan])}
          </span>
        }
        text={t.scheduledText(
          fullDate(cycle.to),
          t.plans[plan],
          next.amountVnd ? t.chargeOn(fullDate(next.at), t.money(next.amountVnd)) : t.noMoreCharge,
        )}
        action={
          <div>
            <Button variant="outline" disabled={busy} onClick={() => void action('keep')}>
              {p.keep(t.plans[plan])}
            </Button>
            {feedback}
          </div>
        }
      />
    )
  }

  if (!quota) return null
  const { reason, availableAt, dayLimit } = quotaState(quota)
  if (reason === 'CLOSED')
    return <Box title={p.closedTitle} text={p.closedText} action={plansLink} />
  if (reason === 'SELF') {
    return (
      <Box
        title={t.selfTitle}
        text={t.selfText(dayLimit)}
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const input = document.getElementById(SELF_LIMIT_ID)
              input?.scrollIntoView({ block: 'center' })
              input?.focus({ preventScroll: true })
            }}
          >
            {t.changeLimit}
          </Button>
        }
      />
    )
  }
  if (reason === 'DAY') {
    return (
      <Box
        title={<Bad>{t.dayTitle}</Bad>}
        text={t.dayText(resetMoment(availableAt, t))}
        action={plansLink}
      />
    )
  }
  if (reason === 'CYCLE') {
    return (
      <Box
        title={<Bad>{t.cycleTitle}</Bad>}
        text={t.cycleText(fullDate(availableAt))}
        action={plansLink}
      />
    )
  }
  if (message) return <p role="status">{message}</p>
  return null
}
