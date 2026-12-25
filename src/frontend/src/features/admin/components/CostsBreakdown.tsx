import { useState } from 'react'
import { ShareBars } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminCosts } from '@/types/admin.types'
import { groupedNumber } from '@/utils/groupedNumber'
import { AdminLink } from './AdminLink'
import type { CostsCopy } from './CostsTypes'

export function CostsBreakdown({ data, t }: { data: AdminCosts; t: CostsCopy }) {
  const language = useLanguage()
  const [split, setSplit] = useState<keyof AdminCosts['splits']>('TASK')
  const label = (key: string) => {
    if (split === 'TASK' && key in t.tasks) return t.tasks[key as keyof typeof t.tasks]
    if (split === 'MODEL' && key in t.models) return t.models[key as keyof typeof t.models]
    if (split === 'ORIGIN') return key === 'SYSTEM' ? t.system : t.submitted
    return (
      (
        {
          gemini: 'Gemini',
          tinyfish: 'TinyFish',
          sec: 'SEC EDGAR',
          price: t.priceProvider,
        } as Record<string, string>
      )[key] ?? key
    )
  }
  return (
    <Panel title={t.breakdown} note={t.choose}>
      <div role="group" aria-label={t.group} className="flex flex-wrap gap-1 px-4 pt-3">
        {(['TASK', 'MODEL', 'ORIGIN', 'PROVIDER'] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={split === s ? 'secondary' : 'ghost'}
            aria-pressed={split === s}
            onClick={() => setSplit(s)}
          >
            {t[s]}
          </Button>
        ))}
      </div>
      <div className="min-h-48">
        <ShareBars
          label={t.group}
          rows={data.splits[split].map((r) => ({
            key: r.key,
            label:
              split === 'PROVIDER' ? (
                <AdminLink page="adminProvider" id={r.key}>
                  {label(r.key)}
                </AdminLink>
              ) : (
                label(r.key)
              ),
            value: (r.costUsd / data.spentUsd) * 100,
            text: usd(r.costUsd),
            note:
              r.count === null
                ? undefined
                : `${groupedNumber(r.count, language)} ${split === 'TASK' ? (r.key === 'NEWS_SUMMARY' ? t.stories : t.items) : t.count}`,
          }))}
        />
      </div>
      {split === 'PROVIDER' && (
        <p className="border-t px-4 py-3">
          <AdminLink page="adminApi">{t.apiLink}</AdminLink>
        </p>
      )}
    </Panel>
  )
}
