import { useParams } from 'react-router-dom'
import { BillingPage } from '@/features/billing/components/BillingPage'
import { useInvoiceContent } from '@/features/billing/components/invoices/invoiceContent'
import { InvoicePage } from '@/features/billing/components/invoices/InvoicePage'

export function WorkspaceBillingInvoice() {
  const { id = '' } = useParams()
  const t = useInvoiceContent()
  return (
    <BillingPage title={t.title(id)}>
      <InvoicePage />
    </BillingPage>
  )
}
