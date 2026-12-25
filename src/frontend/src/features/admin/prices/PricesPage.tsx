import { useState } from 'react'
import { CalendarClock, CircleCheck } from 'lucide-react'
import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Back, Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { AdminLink } from '@/features/admin/components/AdminLink'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { costsContent } from '@/features/admin/costsContent'
import { adminDate, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import type { Invoice, ModelPrice, PriceRow, PricesData } from '@/types/price.types'
import { localTime } from '@/utils/workspaceTime'
import { getPrices } from './api'
import { modelNames, pricesContent } from './content'
import { gapPercent, monthText, price, weekCost } from './format'
import { InvoiceDialog } from './InvoiceDialog'
import { PriceDialog } from './PriceDialog'
import { UnpricedWarning } from './UnpricedWarning'

const NONE = '—'
const MAX_GAP = 5

function useNames() {
  const language = useLanguage()
  return {
    t: pricesContent[language],
    date: (iso: string) => adminDate(iso, language, true),
    name: (model: string) => modelNames[language][model] ?? model,
  }
}

function ModelPrices({ rows, onEdit }: { rows: PriceRow[]; onEdit: (row: PriceRow) => void }) {
  const { t, date, name } = useNames()
  const cells = (row: PriceRow) => {
    const now = row.price
    return [
      name(row.model),
      now ? price(now.inputUsd) : NONE,
      now ? price(now.outputUsd) : NONE,
      now ? date(now.from) : NONE,
      now ? usd(weekCost(row, now)) : <Bad>{t.missing}</Bad>,
      <Button
        variant="outline"
        size="sm"
        aria-label={t.editPrice(name(row.model))}
        onClick={() => onEdit(row)}
      >
        {now ? t.edit : t.enter}
      </Button>,
    ]
  }
  return (
    <Panel title={t.prices} note={t.pricesNote}>
      {rows.length ? (
        <Grid
          caption={t.pricesCaption}
          cols={[
            { head: t.model },
            { head: t.input, end: true, minor: true },
            { head: t.output, end: true, minor: true },
            { head: t.from, end: true, minor: true },
            { head: t.week, end: true },
            { head: t.edit, end: true },
          ]}
          rows={rows.map((row) => ({
            key: row.model,
            cells: cells(row),
            detail: row.next && (
              <span className="flex items-center gap-1.5 text-ink-muted">
                <CalendarClock aria-hidden className="size-4 shrink-0" />
                {t.nextPrice(
                  date(row.next.from),
                  price(row.next.inputUsd),
                  price(row.next.outputUsd),
                )}
              </span>
            ),
          }))}
        />
      ) : (
        <None>{t.empty}</None>
      )}
    </Panel>
  )
}

function Gap({ invoice }: { invoice: Invoice }) {
  const { t } = useNames()
  const gap = gapPercent(invoice.computedUsd, invoice.actualUsd)
  if (gap === null) return NONE
  const text = `${gap > 0 ? '+' : ''}${gap.toFixed(1)}%`
  if (Math.abs(gap) > MAX_GAP)
    return (
      <Bad>
        <span className="sr-only">{t.highGap}: </span>
        {text}
      </Bad>
    )
  return (
    <span className="inline-flex items-center gap-1 align-bottom">
      <CircleCheck aria-hidden className="size-3.5 text-primary dark:text-positive" />
      {text}
    </span>
  )
}

function Invoices({ rows, onEdit }: { rows: Invoice[]; onEdit: (row: Invoice) => void }) {
  const { t } = useNames()
  return (
    <Panel title={t.invoices} note={t.invoicesNote}>
      {rows.length ? (
        <Grid
          caption={t.invoicesCaption}
          cols={[
            { head: t.month },
            { head: t.computed, end: true, minor: true },
            { head: t.actual, end: true, minor: true },
            { head: t.gap, end: true },
            { head: t.enter, end: true },
          ]}
          rows={rows.map((row) => ({
            key: row.month,
            cells: [
              monthText(row.month),
              usd(row.computedUsd),
              row.actualUsd === null ? t.missing : usd(row.actualUsd),
              <Gap key="gap" invoice={row} />,
              <Button
                key="edit"
                variant="outline"
                size="sm"
                aria-label={t.enterInvoice(monthText(row.month))}
                onClick={() => onEdit(row)}
              >
                {row.actualUsd === null ? t.enter : t.edit}
              </Button>,
            ],
          }))}
        />
      ) : (
        <None>{t.empty}</None>
      )}
    </Panel>
  )
}

function OtherApis({ rows }: { rows: PricesData['otherApis'] }) {
  const { t } = useNames()
  const known: Record<string, [string, string]> = {
    tinyfish: ['TinyFish', t.tinyfish],
    sec: ['SEC EDGAR', t.sec],
    price: [t.priceSource, t.price],
  }
  return (
    <Panel title={t.other}>
      {rows.length ? (
        <Grid
          caption={t.otherCaption}
          cols={[{ head: t.api }, { head: t.method }]}
          rows={rows.map(({ id, description }) => {
            const [title, method] = known[id] ?? [id, description]
            return {
              key: id,
              cells: [
                <AdminLink key="api" page="adminProvider" id={id}>
                  {title}
                </AdminLink>,
                method,
              ],
            }
          })}
        />
      ) : (
        <None>{t.empty}</None>
      )}
    </Panel>
  )
}

function History({ rows }: { rows: PricesData['history'] }) {
  const { t, date, name } = useNames()
  const change = (before: ModelPrice | null, after: ModelPrice, key: 'inputUsd' | 'outputUsd') =>
    `${before ? price(before[key]) : NONE} → ${price(after[key])}`
  return (
    <Panel title={t.history}>
      {rows.length ? (
        <ol className="divide-y">
          {rows.map((row, index) => (
            <li key={`${row.at}-${index}`} className="px-4 py-3">
              <p className="font-medium">{t.changed(name(row.model), date(row.price.from))}</p>
              <p className="text-xs text-ink-muted">
                {localTime(row.at)}, {date(row.at)}
              </p>
              <p className="mt-1 tabular-nums">
                {t.input}: {change(row.before, row.price, 'inputUsd')} · {t.output}:{' '}
                {change(row.before, row.price, 'outputUsd')}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <None>{t.noHistory}</None>
      )}
    </Panel>
  )
}

export function PricesPage() {
  const { t } = useNames()
  const { SAMPLE_LABEL } = useSiteContent()
  const back = costsContent[useLanguage()].title
  const { data, status, error, reload, replace } = useResource(getPrices)
  const [row, setRow] = useState<PriceRow | null>(null)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [notice, setNotice] = useState('')

  function close() {
    setRow(null)
    setInvoice(null)
  }
  function done(next: PricesData, text: string) {
    replace(next)
    setNotice(text)
    close()
  }

  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Back to={ROUTES.adminCosts}>{back}</Back>
      <Title title={t.title} note={t.note} />
      <p
        role="status"
        className="rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10 empty:hidden"
      >
        {notice}
      </p>
      {status === 'loading' && <AdminLoading spans={['', '']} />}
      {error !== undefined && <ReadError error={error} reload={reload} />}
      {data && (
        <>
          <UnpricedWarning models={data.unpricedModels} />
          <ModelPrices rows={data.prices} onEdit={setRow} />
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Invoices rows={data.invoices} onEdit={setInvoice} />
            <OtherApis rows={data.otherApis} />
          </div>
          <History rows={data.history} />
        </>
      )}
      {row && <PriceDialog row={row} onClose={close} onDone={done} />}
      {invoice && <InvoiceDialog invoice={invoice} onClose={close} onDone={done} />}
    </div>
  )
}
