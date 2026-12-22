import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { ROUTES } from '@/config/appConfig'
import { Home } from '@/pages/Home'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { Signup } from '@/pages/Signup'
import { GuestOnly, RequireAuth } from './guards'
import { RouteLoading } from './RouteLoading'

export const routes: RouteObject[] = [
  { path: ROUTES.home, element: <Home /> },
  // Route không có path chỉ để bọc: guard quyết định có render <Outlet /> (trang con) hay không.
  {
    element: <GuestOnly />,
    children: [
      { path: ROUTES.login, element: <Login /> },
      { path: ROUTES.signup, element: <Signup /> },
    ],
  },
  {
    element: <RequireAuth />,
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
  { path: '*', element: <NotFound /> },
]

export const router = createBrowserRouter(routes)
