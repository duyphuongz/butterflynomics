import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { ROUTES } from '@/config/appConfig'
import { Home } from '@/pages/Home'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { Signup } from '@/pages/Signup'
import { GuestOnly, RequireAdmin, RequireUser } from './guards'
import { RouteLoading } from './RouteLoading'

export const routes: RouteObject[] = [
  ...(__MOCK_API__
    ? [
        {
          path: ROUTES.mockCheckout,
          lazy: async () => ({ Component: (await import('@/pages/MockCheckout')).MockCheckout }),
        },
      ]
    : []),
  { path: ROUTES.home, element: <Home /> },
  {
    path: ROUTES.ledger,
    HydrateFallback: RouteLoading,
    lazy: async () => ({ Component: (await import('@/pages/Ledger')).Ledger }),
  },
  {
    path: ROUTES.ledgerAnalysis,
    HydrateFallback: RouteLoading,
    lazy: async () => ({ Component: (await import('@/pages/LedgerAnalysis')).LedgerAnalysis }),
  },
  {
    path: ROUTES.validation,
    HydrateFallback: RouteLoading,
    lazy: async () => ({ Component: (await import('@/pages/Validation/Validation')).Validation }),
  },
  // Route không có path chỉ để bọc: guard quyết định có render <Outlet /> (trang con) hay không.
  {
    element: <GuestOnly />,
    children: [
      { path: ROUTES.login, element: <Login /> },
      { path: ROUTES.signup, element: <Signup /> },
    ],
  },
  {
    element: <RequireUser />,
    children: [
      {
        // Layout route: khung workspace bọc các trang con.
        // lazy: mã workspace (sidebar, biểu đồ recharts…) nằm ở chunk riêng, chỉ tải khi vào
        // /workspace. Người chỉ xem landing không phải tải phần này.
        path: ROUTES.workspace,
        HydrateFallback: RouteLoading,
        lazy: async () => ({ Component: (await import('@/pages/Workspace')).Workspace }),
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceOverview')).WorkspaceOverview,
            }),
          },
          {
            path: ROUTES.workspaceAnalysisMap,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceAnalysisMap')).WorkspaceAnalysisMap,
            }),
          },
          {
            path: ROUTES.workspaceAnalysisScenario,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceAnalysisScenario'))
                .WorkspaceAnalysisScenario,
            }),
          },
          {
            path: ROUTES.workspaceAnalysis,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceAnalysis')).WorkspaceAnalysis,
            }),
          },
          {
            path: ROUTES.billing,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceBilling')).WorkspaceBilling,
            }),
          },
          {
            path: ROUTES.billingUsage,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceBillingUsage')).WorkspaceBillingUsage,
            }),
          },
          {
            path: ROUTES.billingPlans,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceBillingPlans')).WorkspaceBillingPlans,
            }),
          },
          {
            path: ROUTES.billingInvoices,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceBillingInvoices'))
                .WorkspaceBillingInvoices,
            }),
          },
          {
            path: ROUTES.billingInvoice,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceBillingInvoice')).WorkspaceBillingInvoice,
            }),
          },
          {
            path: ROUTES.workspaceAccount,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceAccount')).WorkspaceAccount,
            }),
          },
          {
            path: ROUTES.workspaceSettings,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceSettings')).WorkspaceSettings,
            }),
          },
        ],
      },
    ],
  },
  {
    element: <RequireAdmin />,
    children: [
      {
        // Khu quản trị dùng chung khung với workspace, menu riêng theo vai trò (app-shared.tsx).
        path: ROUTES.admin,
        HydrateFallback: RouteLoading,
        lazy: async () => ({ Component: (await import('@/pages/Workspace')).Workspace }),
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/pages/AdminOverview')).AdminOverview,
            }),
          },
          {
            path: ROUTES.adminAi,
            lazy: async () => ({ Component: (await import('@/pages/AdminAi')).AdminAi }),
          },
          {
            path: ROUTES.adminLive,
            lazy: async () => ({ Component: (await import('@/pages/AdminLive')).AdminLive }),
          },
          {
            path: ROUTES.adminGuide,
            lazy: async () => ({ Component: (await import('@/pages/AdminGuide')).AdminGuide }),
          },
          {
            path: ROUTES.adminGuideTask,
            lazy: async () => ({
              Component: (await import('@/pages/AdminGuideTask')).AdminGuideTask,
            }),
          },
          {
            path: ROUTES.adminGraph,
            lazy: async () => ({ Component: (await import('@/pages/AdminGraph')).AdminGraphPage }),
          },
          {
            path: ROUTES.adminApi,
            lazy: async () => ({ Component: (await import('@/pages/AdminApi')).AdminApi }),
          },
          {
            path: ROUTES.adminCosts,
            lazy: async () => ({ Component: (await import('@/pages/AdminCosts')).AdminCostsPage }),
          },
          {
            path: ROUTES.adminPrices,
            lazy: async () => ({ Component: (await import('@/pages/AdminPrices')).AdminPrices }),
          },
          {
            path: ROUTES.adminBudget,
            lazy: async () => ({ Component: (await import('@/pages/AdminBudget')).AdminBudget }),
          },
          {
            path: ROUTES.adminProvider,
            lazy: async () => ({
              Component: (await import('@/pages/AdminProvider')).AdminProvider,
            }),
          },
          {
            path: ROUTES.adminNode,
            lazy: async () => ({ Component: (await import('@/pages/AdminNode')).AdminNode }),
          },
          {
            path: ROUTES.adminAnalysis,
            lazy: async () => ({
              Component: (await import('@/pages/AdminAnalysis')).AdminAnalysis,
            }),
          },
          {
            path: ROUTES.adminAccount,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceAccount')).WorkspaceAccount,
            }),
          },
          {
            path: ROUTES.adminSettings,
            lazy: async () => ({
              Component: (await import('@/pages/WorkspaceSettings')).WorkspaceSettings,
            }),
          },
        ],
      },
      { path: ROUTES.admin + '/*', element: <NotFound /> },
    ],
  },
  { path: '*', element: <NotFound /> },
]

export const router = createBrowserRouter(routes)
