import { BillingPage } from '@/features/billing/components/BillingPage'
import { InvoicesPage } from '@/features/billing/components/invoices/InvoicesPage'

export function WorkspaceBillingInvoices() {
  return (
    <BillingPage>
      <InvoicesPage />
    </BillingPage>
  )
}
