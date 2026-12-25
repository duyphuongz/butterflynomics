import { useSearchParams } from 'react-router-dom'
import { RotateCw } from 'lucide-react'
import { None } from '@/components/common/Feedback'
import { UnpricedWarning } from '@/features/admin/prices/UnpricedWarning'
import { Go, Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { costsContent } from '@/features/admin/costsContent'
import { getAdminCosts } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import { localTime } from '@/utils/workspaceTime'
import { AdminLink } from './AdminLink'
import { AdminLoading } from './AdminLoading'
import { pricesContent } from '@/features/admin/prices/content'
import { CostsSummary } from './CostsSummary'
import { CostsChart } from './CostsChart'
import { CostsBreakdown } from './CostsBreakdown'
import { CostsPerUnit, CostsRungs, CostsTop } from './CostsDetails'

export function AdminCostsPage() {
  const language = useLanguage()
  const t = costsContent[language]
  const site = useSiteContent()
  const [params, setParams] = useSearchParams()
  const raw = params.get('month') ?? ''
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : undefined
  const { data, status, error, reload, refreshing } = useResource(() => getAdminCosts(month), {
    key: month ?? '',
    refreshEveryMs: 60000,
  })
  const missing = error instanceof ApiError && error.status === 404
  return (
    <>
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {site.SAMPLE_LABEL}
        </p>
      )}
      <Title
        title={t.title}
        note={t.note}
        side={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">
              <AdminLink more page="adminPrices">
                {pricesContent[language].title}
              </AdminLink>
            </span>
            {data && (
              <span className="text-xs text-ink-muted">{t.updatedAt(localTime(data.asOf))}</span>
            )}
            {data && !missing && (
              <Select value={data.month} onValueChange={(value) => setParams({ month: value })}>
                <SelectTrigger aria-label={t.month}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="end">
                  <SelectItem value={data.month}>
                    {t.month} {data.month.slice(5)}/{data.month.slice(0, 4)}
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t.reload}
              disabled={refreshing || status === 'loading'}
              onClick={reload}
            >
              <RotateCw aria-hidden className={refreshing ? 'motion-safe:animate-spin' : ''} />
            </Button>
          </div>
        }
      />
      {status === 'loading' && <AdminLoading spans={['col-span-full', '', '', '', '']} />}
      {missing ? (
        <Panel title={month ? t.missingMonth(month) : t.empty}>
          <None>
            <Go to={ROUTES.adminCosts}>{t.current}</Go>
          </None>
        </Panel>
      ) : (
        <>
          {error !== undefined && <ReadError error={error} reload={reload} />}
          {data && (
            <>
              <UnpricedWarning link models={data.unpricedModels} />
              {data.autoPaused && (
                <p
                  role="status"
                  className="rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10"
                >
                  {t.autoPaused}
                </p>
              )}
              {data.days.every((d) => d.costUsd === 0) ? (
                <Panel
                  title={t.empty}
                  action={
                    <AdminLink page="adminBudget" more>
                      {data.budget ? t.editBudget : t.setBudget}
                    </AdminLink>
                  }
                >
                  <None>{t.emptyNote}</None>
                </Panel>
              ) : (
                <>
                  <CostsSummary data={data} t={t} />
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                    <CostsChart data={data} t={t} />
                    <CostsBreakdown data={data} t={t} />
                    <CostsRungs data={data} t={t} />
                    <CostsPerUnit data={data} t={t} />
                    <CostsTop data={data} t={t} />
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
