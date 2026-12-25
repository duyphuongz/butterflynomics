import { useState } from 'react'
import { None } from '@/components/common/Feedback'
import { ShareBars } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import type { Usage, UsageSplit } from '@/types/billing.types'
import { useUsageContent } from './content'
import { useUsageNames } from './names'

const SPLITS: UsageSplit[] = ['ORIGIN', 'FAMILY', 'OUTCOME']

export function UsageSplits({ splits }: { splits: Usage['splits'] }) {
  const t = useUsageContent()
  const names = useUsageNames()
  const [split, setSplit] = useState<UsageSplit>('ORIGIN')
  const items = splits[split]
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return (
    <Panel title={t.split} note={split === 'OUTCOME' ? t.splitAll : t.splitCharged}>
      <div role="group" aria-label={t.split} className="flex flex-wrap gap-1 px-4 pt-3">
        {SPLITS.map((key) => (
          <Button
            key={key}
            size="sm"
            variant={split === key ? 'secondary' : 'ghost'}
            aria-pressed={split === key}
            onClick={() => setSplit(key)}
          >
            {t.splits[key]}
          </Button>
        ))}
      </div>
      {items.length === 0 ? (
        <None>{t.splitEmpty}</None>
      ) : (
        <ShareBars
          label={`${t.split}: ${t.splits[split]}`}
          rows={items.map(({ key, count }) => ({
            key,
            label: names(split, key),
            value: (count / total) * 100,
            text: String(count),
          }))}
        />
      )}
    </Panel>
  )
}
