import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { signIn, signOut } from '@/features/auth/session/sessionStore'
import { ADMIN_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { routes } from '@/routes/AppRoutes'

beforeAll(async () => {
  await Promise.all([
    import('@/pages/Workspace'),
    import('@/pages/AdminOverview'),
    import('@/pages/AdminAi'),
    import('@/pages/AdminGraph'),
    import('@/pages/AdminApi'),
    import('@/pages/AdminCosts'),
    import('@/pages/AdminBudget'),
    import('@/pages/AdminPrices'),
    import('@/pages/AdminGuide'),
    import('@/pages/AdminLive'),
  ])
}, 30000)

afterEach(() => {
  cleanup()
  signOut()
  vi.unstubAllGlobals()
})

it.each([
  '/workspace/admin',
  '/workspace/admin/ai',
  '/workspace/admin/graph',
  '/workspace/admin/api',
  '/workspace/admin/costs',
  '/workspace/admin/costs/budget',
  '/workspace/admin/costs/prices',
  '/workspace/admin/guide',
  '/workspace/admin/live',
])('các liên kết nội bộ trên %s khớp route thật', async (path) => {
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => handleMockRequest(url, init))
  await signIn(ADMIN_ACCOUNT.email, ADMIN_ACCOUNT.password, false)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  await waitFor(() => expect(document.querySelector('main a[href]')).not.toBeNull())
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    if (link.origin !== window.location.origin) continue
    const matches = matchRoutes(routes, link.pathname)
    expect(matches, link.href).not.toBeNull()
    expect(matches?.at(-1)?.route.path, link.href).not.toBe('*')
  }
})
