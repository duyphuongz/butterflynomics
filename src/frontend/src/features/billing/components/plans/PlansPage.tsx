import { useState } from 'react'
import { Check, CircleCheck } from 'lucide-react'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { useResource } from '@/hooks/useResource'
import { useBillingContent } from '@/features/billing/content'
import { dayMonth } from '@/features/billing/format'
import { BlockState } from '@/features/billing/components/BlockState'
import { getBilling, getPlans } from '@/features/billing/services/billingApi'
import type { PlanId } from '@/types/billing.types'
import { usePlansContent } from './content'
import { PlanDialog } from './PlanDialog'
import { fullDate } from '@/features/billing/format'
import { useCallback } from 'react'
import { usePaymentPolling } from './usePaymentPolling'
import { Banner } from '../Banner'

export function PlansPage() {
  const plans = useResource(getPlans)
  const billing = useResource(getBilling)
  const [picked, setPicked] = useState<PlanId>()
  const [notice, setNotice] = useState('')
  const t = usePlansContent()
  const common = useBillingContent()
  const current = billing.data
  const onSettled = useCallback(() => {
    const payment = billing.data?.lastPayment
    if (payment)
      setNotice(
        payment.status === 'DECLINED' ? t.declined : t.paid(common.plans[billing.data!.plan]),
      )
  }, [billing.data, t, common])
  usePaymentPolling(current, billing.reload, onSettled)
  const order: PlanId[] = ['FREE', 'PERSONAL', 'PRO']
  return (
    <div className="flex flex-col gap-4" data-picked={picked}>
      {notice && <p role="status">{notice}</p>}
      {current?.status === 'PENDING' && <Banner billing={current} />}
      {(!plans.data || !current) && <BlockState of={[plans, billing]} />}
      {plans.data && current && (
        <>
          <ul className="grid gap-4 lg:grid-cols-3">
            {plans.data.map((plan) => {
              const mine = plan.id === current.plan
              const up = order.indexOf(plan.id) > order.indexOf(current.plan)
              const scheduled = current.next?.plan === plan.id && !mine
              const locked = current.status === 'PENDING' || current.status === 'PAST_DUE'
              const benefits = [
                t.perCycle(plan.perCycle),
                t.perDay(plan.perDay),
                plan.netVnd
                  ? t.perTurn(common.money(Math.round((plan.netVnd + plan.taxVnd) / plan.perCycle)))
                  : t.noAutoPaid,
              ]
              return (
                <li
                  key={plan.id}
                  className={`flex flex-col gap-4 rounded-xl bg-card p-4 text-sm ring-1 ${mine ? 'ring-2 ring-primary' : 'ring-foreground/10'}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-heading text-base font-medium">
                        {common.plans[plan.id]}
                      </h2>
                      {mine && (
                        <span className="inline-flex items-center gap-1 text-xs">
                          <CircleCheck aria-hidden className="size-3.5 dark:text-positive" />
                          {t.inUse}
                        </span>
                      )}
                    </div>
                    <p className="text-ink-muted">{t.about[plan.id]}</p>
                  </div>
                  <p>
                    <span className="text-2xl font-semibold tabular-nums">
                      {common.money(plan.netVnd + plan.taxVnd)}
                    </span>
                    {plan.netVnd > 0 && <span className="text-ink-muted"> {t.perMonth}</span>}
                    <span className="block text-xs text-ink-muted">
                      {plan.netVnd ? t.includesTax(common.money(plan.taxVnd)) : t.noCard}
                    </span>
                  </p>
                  <ul className="space-y-1.5">
                    {benefits.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Check
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-primary dark:text-positive"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {plan.perDay === 0 && <p>{t.closedPlan}</p>}
                  <Button
                    className="mt-auto"
                    variant={mine || !up ? 'outline' : 'default'}
                    disabled={mine || locked || scheduled}
                    onClick={() => setPicked(plan.id)}
                  >
                    {mine
                      ? t.yours
                      : scheduled
                        ? t.scheduledFrom(dayMonth(current.next!.at))
                        : plan.id === 'FREE'
                          ? t.cancelPaid
                          : up
                            ? t.upTo(common.plans[plan.id])
                            : t.downTo(common.plans[plan.id])}
                  </Button>
                </li>
              )
            })}
          </ul>
          {(current.status === 'PENDING' || current.status === 'PAST_DUE') && (
            <p className="text-sm text-ink-muted">
              {current.status === 'PAST_DUE' ? t.lockedLate : t.lockedPending}
            </p>
          )}
        </>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel title={t.everyTitle} note={t.everyNote}>
          <ul className="space-y-2 p-4">
            {t.every.map((item) => (
              <li key={item} className="flex gap-2">
                <Check
                  aria-hidden
                  className="mt-0.5 size-4 shrink-0 text-primary dark:text-positive"
                />
                {item}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t.rulesTitle}>
          <dl className="divide-y">
            {t.rules.map(([name, detail]) => (
              <div key={name} className="flex justify-between gap-4 p-4 text-sm">
                <dt>{name}</dt>
                <dd className="text-right text-ink-muted">{detail}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      {picked && current && plans.data && (
        <PlanDialog
          billing={current}
          current={plans.data.find((p) => p.id === current.plan)!}
          target={plans.data.find((p) => p.id === picked)!}
          onClose={() => setPicked(undefined)}
          onDone={(updated) => {
            const date = updated.next?.at ?? updated.cycle.to
            setNotice(
              picked === 'FREE'
                ? t.cancelled(fullDate(updated.cycle.to))
                : t.scheduled(common.plans[picked], fullDate(date)),
            )
            billing.replace(updated)
            setPicked(undefined)
            window.setTimeout(() => document.querySelector<HTMLElement>('h1')?.focus(), 0)
          }}
        />
      )}
    </div>
  )
}
