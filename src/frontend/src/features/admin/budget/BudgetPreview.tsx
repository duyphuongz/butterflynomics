import type { ReactNode } from 'react'
import { Bad, None } from '@/components/common/Feedback'
import { ShareBars } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { costForecast } from '@/features/admin/forecast'
import { usd } from '@/features/admin/format'
import type { BudgetConfig } from '@/types/admin.types'
import { limitOf } from './config'
import { useBudgetCopy } from './content'
import type { Usage } from './present'

function Numbers({ config, usage }: { config: BudgetConfig; usage: Usage }) {
  const { t, costs } = useBudgetCopy()
  const limit = limitOf(config)
  const forecast = costForecast(usage.days, usage.asOf).total
  const share = (amount: number) => (amount / limit) * 100
  const each = usage.perAnalysisUsd
  const monthly = (count: number) =>
    each === null ? costs.insufficient : t.monthly(usd(count * each * 30))
  const lines: [string, ReactNode][] = [
    [
      t.versus,
      forecast === null ? (
        costs.insufficient
      ) : forecast > limit ? (
        <Bad>{t.over(usd(forecast - limit))}</Bad>
      ) : (
        t.left(usd(limit - forecast))
      ),
    ],
    [t.autoLine(config.autoAnalysesPerDay), monthly(config.autoAnalysesPerDay)],
    [t.userLine(config.userAnalysesPerDay), monthly(config.userAnalysesPerDay)],
  ]
  return (
    <>
      <ShareBars
        label={t.compare}
        rows={[
          { label: costs.spent, value: share(usage.spentUsd), text: usd(usage.spentUsd) },
          {
            label: costs.forecast,
            value: forecast === null ? 0 : share(forecast),
            text: forecast === null ? '—' : usd(forecast),
          },
          { label: costs.budget, value: 100, text: usd(limit) },
        ]}
      />
      <dl className="grid gap-3 border-t p-4">
        {lines.map(([name, value]) => (
          <div key={name}>
            <dt className="text-xs text-ink-muted">{name}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export function BudgetPreview({
  config,
  invalid,
  usage,
}: {
  config: BudgetConfig | null
  /** Đang có ô báo lỗi; false mà config vẫn null nghĩa là chưa nhập đủ. */
  invalid: boolean
  usage: Usage
}) {
  const { t } = useBudgetCopy()
  return (
    <Panel title={t.preview} note={t.previewNote}>
      {config ? (
        <Numbers config={config} usage={usage} />
      ) : (
        <None>{invalid ? t.previewFix : t.previewFill}</None>
      )}
    </Panel>
  )
}
