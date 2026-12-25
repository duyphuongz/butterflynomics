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
import { useLanguage } from '@/hooks/useLanguage'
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

function buildNavigation(
  { workspace }: typeof workspaceContent.vi,
  admin?: typeof adminContent.vi,
  costsTitle?: string,
  mapTitle?: string,
  guideTitle?: string,
  billingTitle?: string,
  budgetTitle?: string,
  scenarioTitle?: string,
  plansTitle?: string,
  pricesTitle?: string,
  liveTitle?: string,
  usageTitle?: string,
  invoicesTitle?: string,
) {
  /**
   * Menu của thanh bên, chỉ đặt link tới trang đã có.
   * Thêm trang mới: thêm route trong AppRoutes, rồi thêm một mục ở đây.
   */
  const navGroups: SidebarNavGroup[] = [
    {
      items: [
        {
          title: workspace.nav.overview,
          path: ROUTES.workspace,
          icon: <LayoutGridIcon />,
          details: [
            { path: ROUTES.workspaceAnalysis, title: workspace.analysis.page },
            { path: ROUTES.workspaceAnalysisMap, title: mapTitle },
            { path: ROUTES.workspaceAnalysisScenario, title: scenarioTitle },
          ],
        },
      ],
    },
    {
      label: workspace.nav.personalGroup,
      items: [
        { title: workspace.nav.account, path: ROUTES.workspaceAccount, icon: <UserIcon /> },
        { title: workspace.nav.settings, path: ROUTES.workspaceSettings, icon: <Settings2Icon /> },
        {
          title: billingTitle ?? '',
          path: ROUTES.billing,
          icon: <CreditCardIcon />,
          details: [
            { path: ROUTES.billingUsage, title: usageTitle },
            { path: ROUTES.billingPlans, title: plansTitle },
            { path: ROUTES.billingInvoices, title: invoicesTitle },
            { path: ROUTES.billingInvoice, title: invoicesTitle },
          ],
        },
      ],
    },
  ]

  if (admin)
    navGroups.push({
      label: admin.group,
      items: [
        { title: admin.overview, path: ROUTES.admin, icon: <GaugeIcon /> },
        { title: liveTitle ?? '', path: ROUTES.adminLive, icon: <ActivityIcon /> },
        {
          title: admin.ai,
          path: ROUTES.adminAi,
          icon: <BotIcon />,
          details: [{ path: ROUTES.adminAnalysis, title: admin.jobTypes.ANALYZE }],
        },
        {
          title: guideTitle ?? '',
          path: ROUTES.adminGuide,
          icon: <MessageSquareTextIcon />,
          details: [{ path: ROUTES.adminGuideTask }],
        },
        {
          title: admin.graph,
          path: ROUTES.adminGraph,
          icon: <WaypointsIcon />,
          details: [{ path: ROUTES.adminNode, title: admin.entity }],
        },
        {
          title: admin.api,
          path: ROUTES.adminApi,
          icon: <KeyRoundIcon />,
          details: [{ path: ROUTES.adminProvider, title: admin.provider }],
        },
        {
          title: costsTitle ?? '',
          path: ROUTES.adminCosts,
          icon: <BarChart3Icon />,
          details: [
            { path: ROUTES.adminBudget, title: budgetTitle },
            { path: ROUTES.adminPrices, title: pricesTitle },
          ],
        },
      ],
    })

  /** Danh sách phẳng mọi mục, để header tìm tiêu đề trang hiện tại cho breadcrumb. */
  const navLinks = navGroups.flatMap((group) => group.items)
  return { navGroups, navLinks }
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
  const nav = buildNavigation(
    workspaceContent[language],
    admin ? adminContent[language] : undefined,
    costsContent[language].title,
    mapContent[language].map,
    guideContent[language].title,
    billingContent[language].title,
    budgetTitle[language],
    mapContent[language].scenario,
    plansContent[language].tab,
    pricesContent[language].title,
    liveContent[language].title,
    usageContent[language].tab,
    language === 'vi' ? 'Hóa đơn và thanh toán' : 'Invoices and payment',
  )
  const ledger = ledgerContent[language]
  const ledgerItem = {
    title: ledger.title,
    path: ROUTES.ledger,
    icon: <ListChecksIcon />,
    details: [{ path: ROUTES.ledgerAnalysis }],
  }
  nav.navGroups.splice(1, 0, { label: ledger.group, items: [ledgerItem] })
  nav.navLinks.push(ledgerItem)
  const validationItem = {
    title: validationContent[language].title,
    path: ROUTES.validation,
    icon: <ScaleIcon />,
  }
  nav.navGroups[1].items.push(validationItem)
  nav.navLinks.push(validationItem)
  return { ...nav, page: currentPage(nav.navLinks, pathname) }
}
