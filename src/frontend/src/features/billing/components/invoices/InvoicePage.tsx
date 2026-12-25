import { useState } from 'react'
import { CircleAlert, Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Back } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/appConfig'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import type { Invoice } from '@/types/billing.types'
import { localTime } from '@/utils/workspaceTime'
import { useBillingContent } from '../../content'
import { dayMonth, fullDate } from '../../format'
import { getBilling, getInvoice, retryPayment } from '../../services/billingApi'
import { BlockState } from '../BlockState'
import { leaveForGateway } from '../plans/redirect'
import { useInvoicesContent } from './content'
import { Facts } from './Facts'
import { InvoiceStatus } from './InvoiceStatus'
import { useInvoiceContent } from './invoiceContent'

/** Bản in chỉ gồm hóa đơn, chữ đen nền trắng dù đang ở giao diện tối. */
const PRINT = `@media print {
  :root { color-scheme: light !important; }
  html, body { background: white !important; }
  body * { visibility: hidden !important; }
  .invoice-print, .invoice-print * {
    visibility: visible !important;
    color: black !important;
    background: white !important;
    border-color: silver !important;
  }
  .invoice-print { position: fixed; inset: 0; }
  .invoice-print .no-print, .invoice-print .no-print * { display: none !important; }
}`

const amount = (value: string) => <span className="whitespace-nowrap">{value}</span>

function Lines({ invoice }: { invoice: Invoice }) {
  const t = useInvoiceContent()
  const { money, plans } = useBillingContent()
  const { lines, cycle, totalVnd, refundedVnd, status } = invoice
  const unpaid = status === 'UNPAID'
  const strong = (text: string) => <span className="font-semibold">{text}</span>
  return (
    <Grid
      caption={t.details}
      cols={[{ head: t.line }, { head: t.amount, end: true }]}
      rows={[
        ...lines.map((line) => ({
          key: line.kind,
          cells: [
            line.kind === 'TAX' ? (
              t.tax
            ) : (
              <>
                {t.plan(plans[invoice.plan])}
                <span className="block text-xs text-ink-muted">
                  {t.cycle(dayMonth(cycle.from), fullDate(cycle.to))}
                </span>
              </>
            ),
            amount(money(line.amountVnd)),
          ],
        })),
        { key: 'total', cells: [strong(t.total), strong(money(totalVnd))] },
        ...(refundedVnd
          ? [{ key: 'refund', cells: [t.refund, amount('−' + money(refundedVnd))] }]
          : []),
        {
          key: 'paid',
          cells: [
            unpaid ? t.due : t.paid,
            amount(money(unpaid ? totalVnd : totalVnd - refundedVnd)),
          ],
        },
      ]}
    />
  )
}

function Timeline({ events }: { events: Invoice['events'] }) {
  const t = useInvoiceContent()
  return (
    <Panel title={t.timeline}>
      <ol className="divide-y">
        {events.map((event) => (
          <li key={event.kind + event.at} className="px-4 py-2.5">
            <p className="font-medium">{t.events[event.kind]}</p>
            {event.note && event.kind !== 'REFUNDED' && <p>{event.note}</p>}
            <time dateTime={event.at} className="block text-xs text-ink-muted tabular-nums">
              {fullDate(event.at)}, {localTime(event.at)}
            </time>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

export function InvoicePage() {
  const { id = '' } = useParams()
  const t = useInvoiceContent()
  const common = useInvoicesContent()
  const invoice = useResource(() => getInvoice(id), { key: id })
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const back = <Back to={ROUTES.billingInvoices}>{t.back}</Back>

  async function pay() {
    setBusy(true)
    setFailed(false)
    try {
      const { lastPayment } = await getBilling()
      const { redirectUrl } = await retryPayment()
      leaveForGateway(redirectUrl, lastPayment?.id)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  if (invoice.error instanceof ApiError && invoice.error.status === 404)
    return (
      <>
        {back}
        <Panel title={t.missingTitle}>
          <None>{t.missing}</None>
        </Panel>
      </>
    )
  const { data } = invoice
  if (!data)
    return (
      <>
        {back}
        <Panel title={t.details}>
          <BlockState of={[invoice]} />
        </Panel>
      </>
    )
  const refund = data.events.find((event) => event.kind === 'REFUNDED')
  const { buyer } = data
  return (
    <>
      <style>{PRINT}</style>
      {back}
      <article className="invoice-print grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <p className="hidden text-xl font-semibold print:block">Butterflynomics · {data.id}</p>
        <Panel
          title={<InvoiceStatus status={data.status} />}
          note={t.date(fullDate(data.at))}
          action={
            <div className="no-print flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer aria-hidden />
                {t.print}
              </Button>
              {data.status === 'UNPAID' && (
                <Button size="sm" disabled={busy} onClick={() => void pay()}>
                  {t.pay}
                </Button>
              )}
            </div>
          }
        >
          {failed && (
            <p role="alert" className="px-4 py-3">
              <Bad>{t.failed}</Bad>
            </p>
          )}
          <Lines invoice={data} />
          {refund?.note && <p className="border-t px-4 py-3">{refund.note}</p>}
        </Panel>
        <div className="grid gap-4">
          <Timeline events={data.events} />
          <Panel title={t.buyer}>
            <Facts
              rows={[
                [common.name, buyer.name],
                [common.emailShort, buyer.email],
                ...(buyer.kind === 'COMPANY'
                  ? ([
                      [common.taxId, buyer.taxId],
                      [common.address, buyer.address],
                    ] as [string, string][])
                  : []),
              ]}
            />
          </Panel>
          <p className="no-print flex gap-2 text-sm text-ink-muted">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t.help}
          </p>
        </div>
      </article>
    </>
  )
}
