import type { ReactNode } from 'react'
import {
  WaypointsIcon,
  GaugeIcon,
  KeyRoundIcon,
  BotIcon,
  CreditCardIcon,
  ActivityIcon,
  BarChart3Icon,
  LayoutGridIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
  ScaleIcon,
  Settings2Icon,
  UserIcon,
} from 'lucide-react'
import { matchPath } from 'react-router-dom'
import { adminContent } from '@/features/admin/content'
import { liveContent } from '@/features/admin/live/content'
import { pricesContent } from '@/features/admin/prices/content'
import { budgetTitle } from '@/features/admin/budget/title'
import { costsContent } from '@/features/admin/costsContent'
import { guideContent } from '@/features/admin/guide/content'
import { useSession } from '@/features/auth'
import { billingContent } from '@/features/billing/content'
import { usageContent } from '@/features/billing/components/usage/content'
import { plansContent } from '@/features/billing/components/plans/content'
import { ROUTES } from '@/config/appConfig'
import { workspaceContent } from '@/features/workspace/content'
import { mapContent } from '@/features/workspace/mapContent'
import { useLanguage, type Language } from '@/hooks/useLanguage'
import { ledgerContent } from '@/features/ledger/content'
import { validationContent } from '@/features/validation/content'

export type SidebarNavItem = {
  title: string
  path?: string
  icon?: ReactNode
  /** Màn chi tiết dùng chung mục này. Khai báo title nếu breadcrumb khác tên mục. */
  details?: { path: string; title?: string }[]
}

export type SidebarNavGroup = {
  label?: string
  items: SidebarNavItem[]
}

/**
 * Menu của thanh bên, chỉ đặt link tới trang đã có. Mỗi vai trò một menu riêng, không trộn.
 * Thêm trang mới: thêm route trong AppRoutes, rồi thêm một mục vào menu của vai trò đó.
 */
function userNavigation(language: Language): SidebarNavGroup[] {
  const { workspace } = workspaceContent[language]
  const map = mapContent[language]
  const ledger = ledgerContent[language]
  const invoices = language === 'vi' ? 'Hóa đơn và thanh toán' : 'Invoices and payment'
  return [
    {
      items: [
        {
          title: workspace.nav.overview,
          path: ROUTES.workspace,
          icon: <LayoutGridIcon />,
          details: [
            { path: ROUTES.workspaceAnalysis, title: workspace.analysis.page },
            { path: ROUTES.workspaceAnalysisMap, title: map.map },
            { path: ROUTES.workspaceAnalysisScenario, title: map.scenario },
          ],
        },
      ],
    },
    {
      label: ledger.group,
      items: [
        {
          title: ledger.title,
          path: ROUTES.ledger,
          icon: <ListChecksIcon />,
          details: [{ path: ROUTES.ledgerAnalysis }],
        },
        {
          title: validationContent[language].title,
          path: ROUTES.validation,
          icon: <ScaleIcon />,
        },
      ],
    },
    {
      label: workspace.nav.personalGroup,
      items: [
        { title: workspace.nav.account, path: ROUTES.workspaceAccount, icon: <UserIcon /> },
        { title: workspace.nav.settings, path: ROUTES.workspaceSettings, icon: <Settings2Icon /> },
        {
          title: billingContent[language].title,
          path: ROUTES.billing,
          icon: <CreditCardIcon />,
          details: [
            { path: ROUTES.billingUsage, title: usageContent[language].tab },
            { path: ROUTES.billingPlans, title: plansContent[language].tab },
            { path: ROUTES.billingInvoices, title: invoices },
            { path: ROUTES.billingInvoice, title: invoices },
          ],
        },
      ],
    },
  ]
}

function adminNavigation(language: Language): SidebarNavGroup[] {
  const { nav } = workspaceContent[language].workspace
  const admin = adminContent[language]
  return [
    {
      label: admin.menu.monitor,
      items: [
        { title: admin.overview, path: ROUTES.admin, icon: <GaugeIcon /> },
        { title: liveContent[language].title, path: ROUTES.adminLive, icon: <ActivityIcon /> },
        {
          title: admin.ai,
          path: ROUTES.adminAi,
          icon: <BotIcon />,
          details: [{ path: ROUTES.adminAnalysis, title: admin.jobTypes.ANALYZE }],
        },
        {
          title: admin.graph,
          path: ROUTES.adminGraph,
          icon: <WaypointsIcon />,
          details: [{ path: ROUTES.adminNode, title: admin.entity }],
        },
      ],
    },
    {
      label: admin.menu.configure,
      items: [
        {
          title: guideContent[language].title,
          path: ROUTES.adminGuide,
          icon: <MessageSquareTextIcon />,
          details: [{ path: ROUTES.adminGuideTask }],
        },
        {
          title: admin.api,
          path: ROUTES.adminApi,
          icon: <KeyRoundIcon />,
          details: [{ path: ROUTES.adminProvider, title: admin.provider }],
        },
      ],
    },
    {
      label: admin.menu.spending,
      items: [
        {
          title: costsContent[language].title,
          path: ROUTES.adminCosts,
          icon: <BarChart3Icon />,
          details: [
            { path: ROUTES.adminBudget, title: budgetTitle[language] },
            { path: ROUTES.adminPrices, title: pricesContent[language].title },
          ],
        },
      ],
    },
    {
      label: nav.personalGroup,
      items: [
        { title: nav.account, path: ROUTES.adminAccount, icon: <UserIcon /> },
        { title: nav.settings, path: ROUTES.adminSettings, icon: <Settings2Icon /> },
      ],
    },
  ]
}

export function currentPage(items: SidebarNavItem[], pathname: string) {
  const exact = items.find((item) => item.path?.startsWith('/') && matchPath(item.path, pathname))
  if (exact) return exact
  for (const item of items) {
    const detail = item.details?.find((route) => matchPath(route.path, pathname))
    if (detail) return { ...item, title: detail.title ?? item.title }
  }
}

export function useNavigation(pathname: string) {
  const language = useLanguage()
  const session = useSession()
  const admin = session.status === 'authenticated' && session.user.role === 'ADMIN'
  const navGroups = admin ? adminNavigation(language) : userNavigation(language)
  const items = navGroups.flatMap((group) => group.items)
  return { navGroups, page: currentPage(items, pathname) }
}
