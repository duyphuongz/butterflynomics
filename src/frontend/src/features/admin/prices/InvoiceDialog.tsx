import { useState } from 'react'
import { Bad } from '@/components/common/Feedback'
import { Field } from '@/components/common/Field'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { Invoice, PricesData } from '@/types/price.types'
import { saveInvoice } from './api'
import { pricesContent } from './content'
import { monthText, parseMoney } from './format'
import { useSave } from './useSave'

type Props = {
  invoice: Invoice
  onClose: () => void
  onDone: (data: PricesData, text: string) => void
}

export function InvoiceDialog({ invoice, onClose, onDone }: Props) {
  const t = pricesContent[useLanguage()]
  const month = monthText(invoice.month)
  const [amount, setAmount] = useState(invoice.actualUsd === null ? '' : `${invoice.actualUsd}`)
  const { busy, failed, save } = useSave((data) => onDone(data, t.savedInvoice(month)))
  const value = parseMoney(amount)
  const same = value === invoice.actualUsd

  return (
    <Modal
      title={t.editInvoice(month)}
      about={t.invoiceAbout(usd(invoice.computedUsd))}
      onClose={onClose}
      busy={busy}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (value !== null && !same) void save(() => saveInvoice(invoice.month, value))
        }}
      >
        <Field
          label={t.amount}
          help={t.invoiceHelp}
          error={amount && value === null ? t.invalid : undefined}
        >
          {(props) => (
            <Input
              {...props}
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          )}
        </Field>
        {failed && (
          <p role="alert">
            <Bad>{t.saveError}</Bad>
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={busy || value === null || same}>
            {t.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
