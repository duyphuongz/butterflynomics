import { BillingPage } from '@/features/billing/components/BillingPage'
import { UsagePage } from '@/features/billing/components/usage/UsagePage'

export function WorkspaceBillingUsage() {
  return (
    <BillingPage>
      <UsagePage />
    </BillingPage>
  )
}
