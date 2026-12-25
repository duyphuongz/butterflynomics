import { useState } from 'react'
import { Back, Title } from '@/components/common/PageHeader'
import { ReadError } from '@/components/common/ReadError'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { UnpricedWarning } from '@/features/admin/prices/UnpricedWarning'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { usd } from '@/features/admin/format'
import { getAdminCosts, getBudget } from '@/features/admin/services/adminApi'
import { useResource } from '@/hooks/useResource'
import type { BudgetState } from '@/types/budget.types'
import { AutoAnalysis } from './AutoAnalysis'
import { BudgetEditor } from './BudgetEditor'
import { rungHit } from './config'
import { useBudgetCopy } from './content'

const NOTICE = 'rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10'

export function BudgetPage() {
  const { t, costs } = useBudgetCopy()
  const { SAMPLE_LABEL } = useSiteContent()
  const [notice, setNotice] = useState<string>()
  // Cấu hình lấy ở endpoint ngân sách, số đã tốn lấy ở endpoint chi phí của tháng này.
  const { data, status, error, reload, replace } = useResource(async () => {
    const [budget, spending] = await Promise.all([getBudget(), getAdminCosts()])
    return { budget, spending }
  })
  const month = data ? Number(data.spending.month.slice(5)) : 0

  function toggled(next: BudgetState) {
    if (!data) return
    // Chỉ lấy cờ và lịch sử: giữ phiên bản đang sửa để lần lưu vẫn phát hiện được 409.
    replace({
      ...data,
      budget: { ...data.budget, autoPaused: next.autoPaused, history: next.history },
    })
    if (next.autoPaused) return setNotice(undefined)
    const blocked = (['STOP_AUTO', 'STOP_ALL'] as const).find(
      (kind) => next.config && rungHit(next.config, kind, data.spending.spentUsd),
    )
    setNotice(blocked ? t.resumedBlocked(costs[blocked]) : t.resumed)
  }

  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Back to={ROUTES.adminCosts}>{costs.title}</Back>
      <Title
        title={t.title}
        note={
          data &&
          t.summary(
            month,
            usd(data.spending.spentUsd),
            data.spending.forecastUsd === null ? null : usd(data.spending.forecastUsd),
          )
        }
        side={data && <AutoAnalysis paused={data.budget.autoPaused} onDone={toggled} />}
      />
      {status === 'loading' && <AdminLoading spans={['', '']} />}
      {error !== undefined && <ReadError error={error} reload={reload} />}
      {data && (
        <>
          <UnpricedWarning link models={data.spending.unpricedModels} />
          <div role="status" className="grid gap-2 empty:hidden">
            {data.budget.autoPaused && <p className={NOTICE}>{t.pausedNotice}</p>}
            {notice && <p className={NOTICE}>{notice}</p>}
          </div>
          <BudgetEditor
            budget={data.budget}
            usage={data.spending}
            month={month}
            replace={(budget) => replace({ ...data, budget })}
            notify={setNotice}
          />
        </>
      )}
    </div>
  )
}
