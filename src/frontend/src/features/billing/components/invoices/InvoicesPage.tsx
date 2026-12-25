import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/appConfig'
import { useResource } from '@/hooks/useResource'
import { useBillingContent } from '../../content'
import { fullDate } from '../../format'
import { getBilling, getBuyer, getInvoices, retryPayment } from '../../services/billingApi'
import { BlockState } from '../BlockState'
import { leaveForGateway } from '../plans/redirect'
import { BuyerDialog } from './BuyerDialog'
import { CardDialog } from './CardDialog'
import { useInvoicesContent } from './content'
import { Facts } from './Facts'
import { InvoiceStatus } from './InvoiceStatus'

export function InvoicesPage() {
  const t = useInvoicesContent()
  const common = useBillingContent()
  const invoices = useResource(getInvoices)
  const billing = useResource(getBilling)
  const buyer = useResource(getBuyer)
  const [edit, setEdit] = useState(false)
  const [card, setCard] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [payFailed, setPayFailed] = useState(false)
  const sending = useRef(false)
  const editButton = useRef<HTMLButtonElement>(null)
  async function pay() {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setPayFailed(false)
    try {
      const result = await retryPayment()
      leaveForGateway(result.redirectUrl, billing.data?.lastPayment?.id)
    } catch {
      setPayFailed(true)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  return (
    <div className="flex flex-col gap-4">
      {notice && <p role="status">{notice}</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title={t.invoices} note={t.note}>
          <BlockState of={[invoices]} />
          {invoices.data &&
            (invoices.data.length === 0 ? (
              <None>{t.noInvoices}</None>
            ) : (
              <Grid
                caption={t.invoices}
                cols={[
                  { head: t.number },
                  { head: t.date, minor: true },
                  { head: t.description, minor: true },
                  { head: t.status },
                  { head: t.amount, end: true },
                ]}
                rows={invoices.data.map((invoice) => ({
                  key: invoice.id,
                  sub: `${fullDate(invoice.at)} · ${common.planTitle(common.plans[invoice.plan])}`,
                  cells: [
                    <Link
                      className="text-(--link) underline dark:text-chart-3"
                      to={`${ROUTES.billingInvoices}/${encodeURIComponent(invoice.id)}`}
                    >
                      {invoice.id}
                    </Link>,
                    fullDate(invoice.at),
                    common.planTitle(common.plans[invoice.plan]),
                    <InvoiceStatus status={invoice.status} />,
                    common.money(invoice.totalVnd),
                  ],
                }))}
              />
            ))}
        </Panel>
        <div className="grid gap-4">
          <Panel
            title={t.payment}
            action={
              billing.data?.card && (
                <Button variant="outline" size="sm" onClick={() => setCard(true)}>
                  {t.changeCard}
                </Button>
              )
            }
          >
            <BlockState of={[billing]} />
            {billing.data &&
              (billing.data.card ? (
                <div className="flex items-start gap-3 p-4">
                  <CreditCard aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
                  <div>
                    <p className="font-medium">
                      {t.card} •••• {billing.data.card.last4}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {t.expires} {billing.data.card.expires}.{' '}
                      {billing.data.next && billing.data.next.plan !== 'FREE' ? t.auto : t.noCharge}
                    </p>
                  </div>
                </div>
              ) : (
                <None>{t.noCard}</None>
              ))}
          </Panel>
          <Panel
            title={t.buyer}
            action={
              buyer.data && (
                <Button
                  ref={editButton}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNotice('')
                    setEdit(true)
                  }}
                >
                  {t.edit}
                </Button>
              )
            }
          >
            <BlockState of={[buyer]} />
            {buyer.data && (
              <Facts
                rows={[
                  [t.issuedTo, buyer.data.kind === 'COMPANY' ? t.company : t.person],
                  [t.name, buyer.data.name],
                  [t.emailShort, buyer.data.email],
                  ...(buyer.data.kind === 'COMPANY'
                    ? ([
                        [t.taxId, buyer.data.taxId],
                        [t.address, buyer.data.address],
                      ] as [string, string][])
                    : []),
                ]}
              />
            )}
          </Panel>
        </div>
      </div>
      {billing.data?.status === 'PAST_DUE' && (
        <div>
          <Button disabled={busy} onClick={() => void pay()}>
            {t.pay}
          </Button>
          {payFailed && (
            <p role="alert">
              <Bad>{t.actionError}</Bad>
            </p>
          )}
        </div>
      )}
      {edit && buyer.data && (
        <BuyerDialog
          buyer={buyer.data}
          onClose={() => setEdit(false)}
          onDone={(updated) => {
            buyer.replace(updated)
            setEdit(false)
            setNotice(t.saved)
            window.setTimeout(() => editButton.current?.focus(), 0)
          }}
        />
      )}
      {card && <CardDialog onClose={() => setCard(false)} />}
    </div>
  )
}
