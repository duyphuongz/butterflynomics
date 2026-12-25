import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { LIMIT_STATEMENT } from '@/config/siteContent'
import { bootstrapSession, signOut } from '@/features/auth'
import { hero } from '@/features/landing/content'
import { changePassword, workspace } from '@/features/workspace/content'
import { initializeLanguage } from '@/hooks/useLanguage'
import { handleWorkspaceRequest } from '@/mocks/workspaceMock'
import { router as appRouter, routes } from '@/routes/AppRoutes'

const EMAIL = 'nguoi-dung@vidu.com'
const TOKENS = {
  accessToken: 'a',
  tokenType: 'Bearer',
  expiresIn: 1800,
  refreshToken: 'r',
  refreshExpiresIn: 1_209_600,
}
const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, statusCode: 200, data, error: null }))
const fail = (status: number, code: string) =>
  new Response(
    JSON.stringify({
      success: false,
      statusCode: status,
      data: null,
      error: { code, message: code, details: [] },
    }),
    { status },
  )

// Các trang workspace tải lười: nạp trước một lần để test không phụ thuộc tốc độ biên dịch
// module lần đầu (recharts khá nặng, có thể quá thời gian chờ mặc định của findBy).
beforeAll(async () => {
  await Promise.all([
    import('@/pages/Workspace'),
    import('@/pages/WorkspaceOverview'),
    import('@/pages/WorkspaceAccount'),
    import('@/pages/WorkspaceSettings'),
  ])
})

/** Backend giả: đăng nhập im lặng được; đổi mật khẩu trả `changeResponse`. */
let changeResponse: () => Response
beforeEach(async () => {
  changeResponse = () => ok(null)
  localStorage.setItem('bfn.refreshToken', 'r0')
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url === '/api/auth/refresh') return Promise.resolve(ok(TOKENS))
      if (url === '/api/me')
        return Promise.resolve(new Response(JSON.stringify({ userId: 'u1', email: EMAIL })))
      if (url === '/api/auth/change-password') return Promise.resolve(changeResponse())
      const target = new URL(url, 'http://mock.local')
      const response = handleWorkspaceRequest(
        'GET',
        target.pathname,
        target.searchParams,
        {},
        {
          userId: 'u1',
          email: EMAIL,
        },
      )
      if (response) return Promise.resolve(response)
      return Promise.reject(new Error(`unexpected ${url}`))
    }),
  )
  await bootstrapSession()
})

afterEach(() => {
  vi.unstubAllGlobals()
  signOut()
})

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

async function fillChangePassword(oldPassword: string) {
  await userEvent.type(screen.getByLabelText(changePassword.oldPassword), oldPassword)
  await userEvent.type(screen.getByLabelText(changePassword.newPassword), 'Moi!2345')
  await userEvent.type(screen.getByLabelText(changePassword.confirm), 'Moi!2345')
  await userEvent.click(screen.getByRole('button', { name: changePassword.submit }))
}

describe('Workspace: khung và Tổng quan', () => {
  it('giữ màu đã chọn khi về trang chủ và chỉ đổi bằng phím D trong workspace', async () => {
    localStorage.setItem('theme', 'dark')
    await appRouter.navigate('/workspace/account')
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    try {
      await screen.findByLabelText(changePassword.oldPassword)
      expect(document.documentElement).toHaveClass('dark')
      await user.type(screen.getByLabelText(changePassword.oldPassword), 'd')
      expect(document.documentElement).toHaveClass('dark')
      await user.click(screen.getByRole('heading', { level: 1 }))
      await user.keyboard('d')
      expect(document.documentElement).toHaveClass('light')
      expect(localStorage.getItem('theme')).toBe('light')
      await act(() => appRouter.navigate('/'))
      await screen.findByRole('heading', { level: 1, name: hero.title })
      await user.keyboard('d')
      expect(document.documentElement).toHaveClass('light')
    } finally {
      unmount()
      document.documentElement.classList.remove('light', 'dark')
    }
  })

  it('trang Tổng quan có đúng một h1, tuyên bố giới hạn và menu thanh bên', async () => {
    renderAt('/workspace')
    // Trang workspace tải lười (lazy): chờ trang hiện ra rồi mới kiểm tra.
    expect(
      await screen.findByRole('heading', { level: 1, name: workspace.overview.title }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText(LIMIT_STATEMENT)).toBeInTheDocument()
    expect(await screen.findByText(workspace.overview.welcome)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: workspace.nav.account })).toHaveAttribute(
      'href',
      '/workspace/account',
    )
  })

  it('đặt nút đóng mở trong thanh bên và giữ tiêu điểm khi thu gọn', async () => {
    const user = userEvent.setup()
    renderAt('/workspace')
    const toggle = await screen.findByRole('button', { name: workspace.nav.closeSidebar })
    expect(toggle.closest('[data-sidebar="header"]')).not.toBeNull()
    // Không còn logo hay đường quay về trang chủ trong thanh bên.
    expect(screen.queryByRole('link', { name: /Butterflynomics/ })).toBeNull()
    expect(document.querySelector('[data-sidebar="sidebar"] a[href="/"]')).toBeNull()
    await user.click(toggle)
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAccessibleName(workspace.nav.openSidebar)
    await user.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveAccessibleName(workspace.nav.closeSidebar)
  })

  it('menu thanh bên chuyển sang trang Tài khoản', async () => {
    renderAt('/workspace')
    await userEvent.click(await screen.findByRole('link', { name: workspace.nav.account }))
    expect(
      await screen.findByRole('heading', { level: 1, name: workspace.account.title }),
    ).toBeInTheDocument()
  })

  it('trang Cài đặt đổi độ sáng và ngôn ngữ', async () => {
    localStorage.setItem('theme', 'dark')
    await appRouter.navigate('/workspace')
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    try {
      await user.click(await screen.findByRole('link', { name: workspace.nav.settings }))
      expect(
        await screen.findByRole('heading', { level: 1, name: workspace.settings.title }),
      ).toBeInTheDocument()
      const theme = screen.getByRole('group', { name: workspace.settings.themeLabel })
      expect(within(theme).getByRole('button', { name: workspace.settings.dark })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await user.click(within(theme).getByRole('button', { name: workspace.settings.light }))
      expect(document.documentElement).toHaveClass('light')
      expect(localStorage.getItem('theme')).toBe('light')

      const language = screen.getByRole('group', { name: workspace.settings.languageLabel })
      await user.click(within(language).getByRole('button', { name: workspace.settings.en }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
      expect(document.documentElement).toHaveAttribute('lang', 'en')
    } finally {
      unmount()
      localStorage.clear()
      initializeLanguage()
      document.documentElement.classList.remove('light', 'dark')
    }
  })

  it('menu người dùng hiện email và đăng xuất về trang chủ', async () => {
    const router = renderAt('/workspace')
    await userEvent.click(await screen.findByRole('button', { name: workspace.userMenu.label }))
    const menu = await screen.findByRole('menu')
    expect(within(menu).getByText(EMAIL)).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('menuitem', { name: workspace.userMenu.logout }))

    expect(await screen.findByRole('heading', { level: 1, name: hero.title })).toBeInTheDocument()
    expect(localStorage.getItem('bfn.refreshToken')).toBeNull()

    await router.navigate('/workspace')
    expect(await screen.findByRole('heading', { level: 1, name: 'Đăng nhập' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?next=%2Fworkspace')
  })
})

describe('Workspace: trang Tài khoản', () => {
  it('hiện email và nút đổi mật khẩu', async () => {
    renderAt('/workspace/account')
    expect(await screen.findByText(EMAIL)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: changePassword.submit })).toBeInTheDocument()
  })

  it('sai mật khẩu cũ: lỗi hiện dưới ô mật khẩu hiện tại', async () => {
    changeResponse = () => fail(400, 'CURRENT_PASSWORD_INCORRECT')
    renderAt('/workspace/account')
    await screen.findByLabelText(changePassword.oldPassword)
    await fillChangePassword('Sai!2345')
    const oldInput = screen.getByLabelText(changePassword.oldPassword)
    expect(await screen.findByText(changePassword.errors.oldIncorrect)).toBeInTheDocument()
    expect(oldInput).toHaveAccessibleDescription(changePassword.errors.oldIncorrect)
    expect(oldInput).toHaveFocus()
  })

  it('đổi mật khẩu thành công: thông báo và xóa trắng form', async () => {
    renderAt('/workspace/account')
    await screen.findByLabelText(changePassword.oldPassword)
    await fillChangePassword('Cu!23456')
    expect(
      (await screen.findByText(changePassword.successTitle)).closest('[role=status]'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(changePassword.oldPassword)).toHaveValue('')
  })
})
