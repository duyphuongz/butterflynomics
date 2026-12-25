import { NavLink, useLocation } from 'react-router-dom'
import { useCallback, useState, type ReactNode } from 'react'
import { useUsageContent } from './usage/content'
import { Title } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { getQuota } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import { useBillingContent } from '../content'
import {
  getBilling,
  getBillingSettings,
  getPlans,
  getUsage,
  getUsageEntries,
} from '../services/billingApi'
import { Banner } from './Banner'
import { PlanSummary } from './PlanSummary'
import { RecentUsage } from './RecentUsage'
import { Reminders } from './Reminders'
import { UsageLevels } from './UsageLevels'
import { Upcoming } from './Upcoming'
import { PlansPage } from './plans/PlansPage'
import { usePlansContent } from './plans/content'
import { usePaymentPolling } from './plans/usePaymentPolling'
import { useLanguage } from '@/hooks/useLanguage'
import { Link } from 'react-router-dom'

/**
 * Các mục của trang. Phiên 17 (Lịch sử dùng), 18 (Các gói), 19 (Hóa đơn và thanh toán) thêm
 * một dòng ở đây kèm route. Có từ hai mục trở lên thì thanh chuyển mục mới hiện.
 */
function useSections() {
  const t = useBillingContent()
  const plans = usePlansContent()
  const usage = useUsageContent()
  const language = useLanguage()
  return [
    { path: ROUTES.billing, label: t.overview },
    { path: ROUTES.billingUsage, label: usage.tab },
    { path: ROUTES.billingPlans, label: plans.tab },
    {
      path: ROUTES.billingInvoices,
      label: language === 'vi' ? 'Hóa đơn và thanh toán' : 'Invoices and payment',
    },
  ]
}

function Sections() {
  const t = useBillingContent()
  const sections = useSections()
  const { pathname } = useLocation()
  if (sections.length < 2) return null
  return (
    <nav aria-label={t.title} className="flex flex-wrap gap-1 border-b pb-2">
      {sections.map((section) => (
        <Button
          key={section.path}
          asChild
          size="sm"
          variant={
            pathname === section.path ||
            (section.path === ROUTES.billingInvoices && pathname.startsWith(section.path + '/'))
              ? 'secondary'
              : 'ghost'
          }
        >
          <NavLink to={section.path} end>
            {section.label}
          </NavLink>
        </Button>
      ))}
    </nav>
  )
}

function Overview() {
  const billing = useResource(getBilling)
  const plans = useResource(getPlans)
  const quotaData = useResource(getQuota)
  const usageData = useResource(() => getUsage())
  const entriesData = useResource(() => getUsageEntries({ limit: 5 }))
  const settings = useResource(getBillingSettings)
  const reloadQuota = quotaData.reload
  const reloadUsage = usageData.reload
  const reloadEntries = entriesData.reload
  const [notice, setNotice] = useState('')
  // Gói vừa đổi thì số lượt đang giữ là của kỳ cũ: hiện trạng thái tải tới khi có đủ số của kỳ mới.
  const [settled, setSettled] = useState(false)
  const switching =
    settled && (quotaData.refreshing || usageData.refreshing || entriesData.refreshing)
  const hold = <T extends object>(resource: T): T =>
    switching ? { ...resource, status: 'loading', data: undefined, error: undefined } : resource
  const quota = hold(quotaData)
  const usage = hold(usageData)
  const entries = hold(entriesData)
  const t = usePlansContent()
  const common = useBillingContent()
  const onSettled = useCallback(() => {
    const payment = billing.data?.lastPayment
    if (payment)
      setNotice(
        payment.status === 'DECLINED' ? t.declined : t.paid(common.plans[billing.data!.plan]),
      )
    setSettled(true)
    reloadQuota()
    reloadUsage()
    reloadEntries()
  }, [billing.data, t, common, reloadQuota, reloadUsage, reloadEntries])
  usePaymentPolling(billing.data, billing.reload, onSettled)
  return (
    <>
      {notice && (
        <p role="status">
          {notice}{' '}
          <Link className="underline" to={ROUTES.billingInvoices}>
            {common.invoices(billing.data?.invoiceCount ?? 0)}
          </Link>
        </p>
      )}
      <Banner billing={billing.data} quota={quota.data} onBillingChange={billing.replace} />
      <PlanSummary billing={billing} quota={quota} />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <UsageLevels billing={billing} quota={quota} usage={usage} />
        <Upcoming billing={billing} plans={plans} quota={quota} />
        <RecentUsage entries={entries} />
        <Reminders settings={settings} quota={quota} />
      </div>
    </>
  )
}

export function BillingPage({
  title,
  plans = false,
  children,
}: {
  title?: string
  plans?: boolean
  children?: ReactNode
}) {
  const t = useBillingContent()
  const { SAMPLE_LABEL } = useSiteContent()
  return (
    <>
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Title title={title ?? t.title} note={t.priceNote} />
      <Sections />
      {children ?? (plans ? <PlansPage /> : <Overview />)}
    </>
  )
}
