import { useRef, useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { BlockState } from '@/features/billing/components/BlockState'
import { useBillingContent } from '@/features/billing/content'
import { dayAfter, fullDate } from '@/features/billing/format'
import { checkout, getQuote, schedulePlan } from '@/features/billing/services/billingApi'
import { useResource } from '@/hooks/useResource'
import { errorCode } from '@/services/api/errors'
import type { Billing, Plan } from '@/types/billing.types'
import { usePlansContent } from './content'
import { leaveForGateway } from './redirect'

export function PlanDialog({
  billing,
  current,
  target,
  onClose,
  onDone,
}: {
  billing: Billing
  current: Plan
  target: Plan
  onClose: () => void
  onDone: (billing: Billing) => void
}) {
  const t = usePlansContent()
  const c = useBillingContent()
  const quote = useResource(() => getQuote(target.id))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const sending = useRef(false)
  const up = target.netVnd > current.netVnd
  const cancel = target.id === 'FREE'
  async function submit() {
    if (sending.current || !quote.data || quote.refreshing) return
    sending.current = true
    setBusy(true)
    setMessage('')
    try {
      if (up) {
        const result = await checkout(quote.data.quoteId)
        leaveForGateway(result.redirectUrl, billing.lastPayment?.id)
      } else onDone(await schedulePlan(target.id))
    } catch (error) {
      if (errorCode(error) === 'QUOTE_EXPIRED') {
        setMessage(t.quoteExpired)
        quote.reload()
      } else setMessage(errorCode(error) === 'PLAN_CHANGE_LOCKED' ? t.planLocked : t.actionFailed)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  const q = quote.data
  const next = q?.next
  const rows = q
    ? up
      ? [
          [t.payToday, c.money(q.amountVnd)],
          [t.newCycle, `${fullDate(q.cycle.from)} – ${fullDate(q.cycle.to)}`],
          [t.turnsNewCycle, t.carrySum(target.perCycle, q.carried)],
          [t.perDayRow, t.dayChange(current.perDay, target.perDay)],
          [t.nextCharge, next ? t.chargeAt(c.money(next.amountVnd), fullDate(next.at)) : t.none],
        ]
      : [
          [t.payToday, c.money(q.amountVnd)],
          [t.useUntil(c.plans[current.id]), fullDate(q.cycle.to)],
          [
            t.perCycleRow,
            t.cycleChange(current.perCycle, target.perCycle, fullDate(dayAfter(q.cycle.to))),
          ],
          [t.perDayRow, t.dayChange(current.perDay, target.perDay)],
          [t.nextCharge, next ? t.chargeAt(c.money(next.amountVnd), fullDate(next.at)) : t.none],
        ]
    : []
  return (
    <Modal
      title={
        cancel
          ? t.cancelTitle(c.plans[current.id])
          : up
            ? t.upTitle(c.plans[target.id])
            : t.downTitle(c.plans[target.id])
      }
      about={up ? t.upAbout : t.laterAbout}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {cancel ? t.keepIt : t.back}
          </Button>
          <Button disabled={busy || !q || quote.refreshing || !!quote.error} onClick={submit}>
            {up ? t.toCheckout : cancel ? t.doCancel : t.doSchedule}
          </Button>
        </>
      }
    >
      {(!q || quote.error !== undefined) && <BlockState of={[quote]} />}
      {q && !quote.error && (
        <>
          <dl className="rounded-lg border">
            {rows.map(([name, value]) => (
              <div key={name} className="flex justify-between gap-4 border-b p-3 last:border-0">
                <dt>{name}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-ink-muted">
            {up && next ? t.upNote(fullDate(next.at)) : cancel ? t.cancelNote : t.downNote}
          </p>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </Modal>
  )
}
