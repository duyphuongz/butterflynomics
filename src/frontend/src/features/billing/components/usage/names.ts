import { useBillingContent } from '@/features/billing/content'
import { useOverviewContent } from '@/features/workspace/content'
import type { UsageOrigin, UsageOutcome, UsageSplit } from '@/types/billing.types'
import type { EventFamily } from '@/types/workspace.types'
import { useUsageContent } from './content'

/** Tên hiển thị của một nhóm trong "Chia theo" và trong sổ. */
export function useUsageNames() {
  const t = useUsageContent()
  const { outcomes } = useBillingContent()
  const { family } = useOverviewContent()
  return (split: UsageSplit, key: string): string =>
    split === 'ORIGIN'
      ? t.origins[key as UsageOrigin]
      : split === 'OUTCOME'
        ? outcomes[key as UsageOutcome]
        : (family[key as EventFamily] ?? t.unknownFamily)
}
