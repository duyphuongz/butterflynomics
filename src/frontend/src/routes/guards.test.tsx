import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { notFound } from '@/config/siteContent'
import { sessionContent, useSession, type Session } from '@/features/auth'
import { GuestOnly, RequireAdmin, RequireUser } from './guards'

// Điều khiển trạng thái phiên trực tiếp, không cần backend giả.
vi.mock('@/features/auth/session/useSession', () => ({ useSession: vi.fn() }))
const setSession = (s: Session) => vi.mocked(useSession).mockReturnValue(s)
const USER: Session = {
  status: 'authenticated',
  user: { role: 'USER', userId: 'u1', email: 'a@b.c' },
}
const ADMIN: Session = {
  status: 'authenticated',
  user: { role: 'ADMIN', userId: 'u2', email: 'ad@b.c' },
}

function Here() {
  const { pathname, search } = useLocation()
  return <p data-testid="here">{pathname + search}</p>
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: <RequireUser />,
        children: [{ path: '/workspace/*', element: <p>Trang riêng</p> }],
      },
      {
        element: <RequireAdmin />,
        children: [{ path: '/admin/*', element: <p>Trang quản trị</p> }],
      },
      {
        element: <GuestOnly />,
        children: [{ path: '/login', element: <p>Form đăng nhập</p> }],
      },
      { path: '*', element: <Here /> },
    ],
    { initialEntries: [path] },
  )
  return render(<RouterProvider router={router} />)
}

afterEach(() => vi.mocked(useSession).mockReset())

describe('RequireUser, RequireAdmin', () => {
  it('unknown: hiện khung chờ, không chuyển trang', () => {
    setSession({ status: 'unknown' })
    renderAt('/workspace')
    expect(screen.getByText(sessionContent.pending)).toBeInTheDocument()
  })

  it('chờ xác định phiên trên cả các đường dẫn con quản trị', () => {
    setSession({ status: 'unknown' })
    renderAt('/admin/analyses/x')
    expect(screen.getByText(sessionContent.pending)).toBeInTheDocument()
    expect(screen.queryByText('Trang quản trị')).toBeNull()
  })

  it('mỗi vai trò chỉ vào được khu của mình', () => {
    setSession(ADMIN)
    const admin = renderAt('/workspace/analyses/x')
    expect(screen.getByText('Trang quản trị')).toBeInTheDocument()
    admin.unmount()
    setSession(USER)
    renderAt('/admin/costs')
    expect(screen.queryByText('Trang quản trị')).toBeNull()
    expect(screen.getByRole('heading', { name: notFound.title })).toBeInTheDocument()
  })

  it('anonymous: chuyển sang đăng nhập kèm next', () => {
    setSession({ status: 'anonymous' })
    renderAt('/workspace')
    expect(screen.getByText('Form đăng nhập')).toBeInTheDocument()
  })

  it('authenticated: hiện trang', () => {
    setSession(USER)
    renderAt('/workspace')
    expect(screen.getByText('Trang riêng')).toBeInTheDocument()
  })
})

describe('GuestOnly', () => {
  it('đã đăng nhập, next hợp lệ: đi tới next', () => {
    setSession(USER)
    renderAt('/login?next=%2Fbao-cao%2F1')
    expect(screen.getByTestId('here')).toHaveTextContent('/bao-cao/1')
  })

  it('đã đăng nhập, next trỏ ra site khác: bỏ next, về workspace', () => {
    setSession(USER)
    renderAt('/login?next=%2F%2Ftrang-la.com')
    expect(screen.getByText('Trang riêng')).toBeInTheDocument()
  })

  it('quản trị viên đăng nhập xong vào khu quản trị, kể cả khi next trỏ tới workspace', () => {
    setSession(ADMIN)
    const plain = renderAt('/login')
    expect(screen.getByText('Trang quản trị')).toBeInTheDocument()
    plain.unmount()
    renderAt('/login?next=%2Fworkspace%2Fbilling')
    expect(screen.getByText('Trang quản trị')).toBeInTheDocument()
  })

  it('chưa đăng nhập: hiện form', () => {
    setSession({ status: 'anonymous' })
    renderAt('/login')
    expect(screen.getByText('Form đăng nhập')).toBeInTheDocument()
  })
})
