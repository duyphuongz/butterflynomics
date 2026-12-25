import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { login } from '@/features/auth'
import { signIn, signOut } from '@/features/auth/session/sessionStore'
import { ledgerContent } from '@/features/ledger/content'
import { workspaceContent } from '@/features/workspace/content'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { routes } from '@/routes/AppRoutes'
import { refreshOnce } from '@/services/api/client'

// Phiên, route và backend giả đều là bản thật; chỉ thay fetch.
const t = ledgerContent.vi
const menu = workspaceContent.vi.workspace.userMenu

beforeAll(async () => {
  await Promise.all([
    import('@/pages/Ledger'),
    import('@/pages/Validation/Validation'),
    import('@/pages/Workspace'),
    import('@/pages/WorkspaceAccount'),
  ])
})
const stubBackend = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => handleMockRequest(path, init)),
  )
afterEach(() => {
  signOut()
  vi.unstubAllGlobals()
})

function open(path: string) {
  stubBackend()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  const at = () => router.state.location.pathname + router.state.location.search
  return { router, at }
}
async function signedIn() {
  stubBackend()
  await signIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password, false)
}
const heading = (name: string = t.title) => screen.findByRole('heading', { level: 1, name })
const loginLink = () => screen.queryByRole('link', { name: t.login })
async function logout() {
  await userEvent.click(screen.getByRole('button', { name: menu.label }))
  await userEvent.click(await screen.findByRole('menuitem', { name: menu.logout }))
}

// Phải đứng đầu tệp: kho phiên chỉ ở 'unknown' trước lần đăng nhập hay đăng xuất đầu tiên.
it('chưa biết phiên thì chờ, không nháy khung khách', async () => {
  open('/ledger')
  expect(await screen.findByRole('main')).toHaveAttribute('aria-busy', 'true')
  expect(loginLink()).toBeNull()
  expect(screen.queryByRole('navigation')).toBeNull()
})

it('khung khách: logo một tên, link có aria-current, không bị đẩy sang đăng nhập', async () => {
  signOut()
  const { at } = open('/ledger')
  await heading()
  expect(at()).toBe('/ledger')
  expect(screen.getByRole('link', { name: 'Butterflynomics' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('img')).toBeNull()
  expect(screen.getByRole('link', { name: t.title })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Kiểm chứng' })).not.toHaveAttribute('aria-current')
  expect(screen.getByRole('navigation', { name: t.group })).toBeInTheDocument()
  expect(screen.getByRole('main')).toHaveClass('workspace-scroll')
})

it('khách vào /workspace vẫn bị đẩy sang đăng nhập', async () => {
  signOut()
  const { at } = open('/workspace')
  await screen.findByRole('button', { name: login.submit })
  expect(at()).toBe('/login?next=%2Fworkspace')
})

it('đăng nhập từ sổ có bộ lọc xong quay lại đúng địa chỉ, khung workspace', async () => {
  signOut()
  const { at } = open('/ledger?status=PENDING&family=TRADE')
  await heading()
  await userEvent.click(screen.getByRole('link', { name: t.login }))
  await userEvent.type(await screen.findByLabelText(login.email), DEMO_ACCOUNT.email)
  await userEvent.type(screen.getByLabelText(login.password), DEMO_ACCOUNT.password)
  await userEvent.click(screen.getByRole('button', { name: login.submit }))
  await heading()
  expect(at()).toBe('/ledger?status=PENDING&family=TRADE')
  expect(screen.getByRole('button', { name: menu.label })).toBeInTheDocument()
  expect(loginLink()).toBeNull()
})

it.each([
  ['/ledger?status=NOT_SCORED', 'Sổ dự đoán'],
  ['/validation', 'Kiểm chứng'],
])('đăng xuất ở %s: ở lại trang, chuyển sang khung khách', async (path, title) => {
  await signedIn()
  const { at } = open(path)
  await heading(title)
  await logout()
  await waitFor(() => expect(loginLink()).toBeInTheDocument())
  expect(at()).toBe(path)
  expect(screen.queryByRole('button', { name: menu.label })).toBeNull()
  expect(screen.getByRole('link', { name: t.login })).toHaveAttribute(
    'href',
    `/login?next=${encodeURIComponent(path)}`,
  )
})

it('đăng xuất ở trang trong workspace: về trang chủ như cũ', async () => {
  await signedIn()
  const { at } = open('/workspace/account')
  await heading(workspaceContent.vi.workspace.nav.account)
  await logout()
  await waitFor(() => expect(at()).toBe('/'))
})

it('hết phiên khi đang ở sổ: ở lại đúng địa chỉ, chuyển sang khung khách', async () => {
  await signedIn()
  const { at } = open('/ledger?family=TRADE')
  await heading()
  expect(screen.getByRole('button', { name: menu.label })).toBeInTheDocument()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) =>
      path === '/api/auth/refresh'
        ? new Response(null, { status: 401 })
        : handleMockRequest(path, init),
    ),
  )
  await act(() => refreshOnce().catch(() => {}))
  await waitFor(() => expect(loginLink()).toBeInTheDocument())
  expect(at()).toBe('/ledger?family=TRADE')
  expect(screen.queryByRole('button', { name: menu.label })).toBeNull()
})
