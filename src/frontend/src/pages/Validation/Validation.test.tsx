import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config/appConfig'
import { routes } from '@/routes/AppRoutes'
import { useSession } from '@/features/auth'

vi.mock('@/features/auth', async (original) => ({
  ...(await original<typeof import('@/features/auth')>()),
  useSession: vi.fn(),
}))
vi.mock('@/features/validation/services/validationApi', () => ({
  getValidation: vi.fn().mockResolvedValue(null),
}))
const session = vi.mocked(useSession)
beforeAll(() => import('@/pages/Validation/Validation'))
afterEach(() => session.mockReset())

function open() {
  const router = createMemoryRouter(routes, { initialEntries: [ROUTES.validation] })
  render(<RouterProvider router={router} />)
  return router
}

it('khách mở được /validation trong khung công khai, không bị đẩy sang đăng nhập', async () => {
  session.mockReturnValue({ status: 'anonymous' })
  const router = open()
  expect(await screen.findByRole('heading', { level: 1, name: 'Kiểm chứng' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/validation')
  expect(screen.getByRole('link', { name: 'Kiểm chứng' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Sổ dự đoán' })).toHaveAttribute('href', '/ledger')
  expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
    'href',
    '/login?next=%2Fvalidation',
  )
})

it('đã đăng nhập: khung workspace, thanh bên có nhóm Độ tin cậy', async () => {
  session.mockReturnValue({
    status: 'authenticated',
    user: { userId: 'u', email: 'u@example.com', role: 'USER' },
  })
  open()
  expect(await screen.findByRole('heading', { level: 1, name: 'Kiểm chứng' })).toBeInTheDocument()
  expect(screen.getByText('Độ tin cậy')).toBeInTheDocument()
  // Breadcrumb cũng mang vai link, nên lấy đúng thẻ <a> của thanh bên.
  const hrefs = screen
    .getAllByRole('link', { name: 'Kiểm chứng' })
    .map((a) => a.getAttribute('href'))
  expect(hrefs).toContain('/validation')
  expect(screen.getByRole('link', { name: 'Sổ dự đoán' })).toHaveAttribute('href', '/ledger')
})
