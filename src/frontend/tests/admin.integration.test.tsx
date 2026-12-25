import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { notFound } from '@/config/siteContent'
import { adminContent } from '@/features/admin/content'
import { adminRequest } from '@/features/admin/services/adminApi'
import { signIn, signOut, getSession } from '@/features/auth/session/sessionStore'
import { currentPage } from '@/features/workspace/components/shell/app-shared'
import { ADMIN_ACCOUNT, DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { fail } from '@/mocks/responses'
import { routes } from '@/routes/AppRoutes'

beforeAll(async () => {
  await Promise.all([
    import('@/pages/Workspace'),
    import('@/pages/AdminOverview'),
    import('@/pages/AdminAi'),
    import('@/pages/AdminAnalysis'),
    import('@/pages/AdminGraph'),
    import('@/pages/AdminNode'),
    import('@/pages/AdminApi'),
    import('@/pages/AdminProvider'),
    import('@/pages/WorkspaceAccount'),
  ])
})
afterEach(() => {
  signOut()
  vi.unstubAllGlobals()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

async function login(account: typeof DEMO_ACCOUNT, unknownRole = false) {
  const fetch = vi.fn(async (path: string, init: RequestInit) => {
    if (path === '/api/me' && unknownRole)
      return Response.json({ userId: 'old', email: account.email, role: 'admin' })
    return handleMockRequest(path, init)
  })
  vi.stubGlobal('fetch', fetch)
  await signIn(account.email, account.password, false)
  fetch.mockClear()
  return fetch
}

it('ẩn nhóm với vai trò lạ dù email trùng quản trị viên', async () => {
  await login(ADMIN_ACCOUNT, true)
  expect(getSession()).toMatchObject({ user: { role: 'USER' } })
  open('/workspace/account')
  await screen.findByRole('heading', { level: 1 })
  expect(screen.queryByText(adminContent.vi.group)).toBeNull()
})

it.each(['', '/ai', '/analyses/x', '/graph', '/graph/x', '/api', '/api/gemini'])(
  'USER mở /admin%s thấy 404, không gọi API',
  async (suffix) => {
    const fetch = await login(DEMO_ACCOUNT)
    open('/workspace/admin' + suffix)
    await screen.findByRole('heading', { name: notFound.title })
    expect(fetch).not.toHaveBeenCalled()
    expect(screen.queryByText(adminContent.vi.group)).toBeNull()
  },
)

it('dịch vụ không gửi yêu cầu quản trị khi phiên không có quyền', async () => {
  const fetch = await login(DEMO_ACCOUNT)
  await expect(adminRequest('metrics')).rejects.toMatchObject({ status: 403 })
  expect(fetch).not.toHaveBeenCalled()
})

it('mở cấu hình từ lỗi, giữ kỳ, gửi kiểm tra không kèm khóa và mất quyền thì rời trang', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  const path = '/workspace/admin?range=30d'
  open(path)
  await userEvent.click(await screen.findByRole('button', { name: 'Xem lỗi' }))
  expect(screen.getByRole('link', { name: 'Mở cấu hình nguồn giá' })).toHaveAttribute(
    'href',
    '/workspace/admin/api/price',
  )
  await userEvent.click(screen.getByRole('button', { name: 'LLM_RATE_LIMIT' }))
  await userEvent.click(screen.getByRole('link', { name: 'Mở cấu hình Gemini' }))
  const title = await screen.findByRole('heading', { name: 'Gemini', level: 1 })
  await waitFor(() => expect(title).toHaveFocus())
  expect(
    within(screen.getByRole('main')).getByRole('link', { name: 'Tổng quan hệ thống' }),
  ).toHaveAttribute('href', path)
  expect(screen.getByRole('link', { name: 'Cấu hình API' })).toHaveAttribute('aria-current', 'page')
  expect(within(screen.getByRole('navigation')).getByText('Một API')).toBeInTheDocument()
  const test = screen.getByRole('button', { name: 'Kiểm tra kết nối' })
  await userEvent.click(test)
  await screen.findByText('63/500')
  expect(fetch).toHaveBeenCalledWith(
    '/api/admin/providers/gemini/test',
    expect.objectContaining({ method: 'POST', body: '{}' }),
  )
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(test)
  await screen.findByRole('heading', { name: notFound.title })
  expect(screen.queryByText('63/500')).toBeNull()
})

it('chưa đăng nhập cũng thấy 404 ở đường dẫn quản trị', async () => {
  signOut()
  open('/workspace/admin')
  await screen.findByRole('heading', { name: notFound.title })
})

it('ADMIN đi từ tài khoản đến tổng quan, mất quyền khi tải lại về 404', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  open('/workspace/account')
  const link = await screen.findByRole('link', { name: adminContent.vi.overview })
  expect(screen.getByText(adminContent.vi.group)).toBeInTheDocument()
  await userEvent.click(link)
  const title = await screen.findByRole('heading', { name: adminContent.vi.overview, level: 1 })
  await waitFor(() => expect(title).toHaveFocus())
  expect(link).toHaveAttribute('aria-current', 'page')
  expect(
    within(screen.getByRole('navigation')).getByText(adminContent.vi.overview),
  ).toBeInTheDocument()
  await screen.findByText('$3.96')
  expect(fetch.mock.calls.map(([path]) => path)).toContain('/api/admin/metrics?range=7d')
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  await screen.findByRole('heading', { name: notFound.title })
})

it('mở Hệ thống AI từ cảnh báo, giữ kỳ trên thanh bên và dừng hiển thị khi mất quyền', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  open('/workspace/admin?range=30d')
  const link = await screen.findByRole('link', { name: 'Xem các bài lỗi' })
  expect(link).toHaveAttribute('href', '/workspace/admin/ai?range=30d&filter=failed')
  expect(screen.getByRole('link', { name: 'Xem các bài thiếu' })).toHaveAttribute(
    'href',
    '/workspace/admin/ai?range=30d&filter=low',
  )
  expect(screen.getByRole('link', { name: 'Chi phí theo bước' })).toHaveAttribute(
    'href',
    '/workspace/admin/ai?range=30d#cost',
  )
  const aiCard = screen
    .getByRole('heading', { name: 'Hệ thống AI' })
    .closest<HTMLElement>('[data-slot=card]')!
  expect(within(aiCard).getByRole('link', { name: 'Xem chi tiết' })).toHaveAttribute(
    'href',
    '/workspace/admin/ai?range=30d',
  )
  await userEvent.click(link)
  await screen.findByText('an-7fd')
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Hệ thống AI', level: 1 })).toHaveFocus(),
  )
  expect(within(screen.getByRole('navigation')).getByText('Hệ thống AI')).toBeInTheDocument()
  expect(screen.getByText('Hệ thống AI', { selector: 'a span' }).closest('a')).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(screen.getByRole('link', { name: 'Tổng quan hệ thống' })).toHaveAttribute(
    'href',
    '/workspace/admin?range=30d',
  )
  expect(fetch.mock.calls.at(-1)?.[0]).toBe('/api/admin/ai?range=30d&filter=failed')
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  await screen.findByRole('heading', { name: notFound.title })
  expect(screen.queryByText('an-7fd')).toBeNull()
})

it('tách tiêu đề breadcrumb khỏi mục sáng trên các trang chi tiết', () => {
  const items = [
    {
      title: 'AI',
      path: '/workspace/admin/ai',
      details: [{ path: '/workspace/admin/analyses/:id', title: 'Analysis' }],
    },
    { title: 'API', path: '/workspace/admin/api', details: [{ path: '/workspace/admin/api/:id' }] },
  ]
  expect(currentPage(items, '/workspace/admin/analyses/x')).toMatchObject({
    title: 'Analysis',
    path: items[0].path,
  })
  expect(currentPage(items, '/workspace/admin/api/gemini')).toMatchObject({
    title: 'API',
    path: items[1].path,
  })
  expect(currentPage(items, '/workspace/admin/apis')).toBeUndefined()
})

it('từ danh sách tới bước lỗi và quay lại đúng kỳ, đúng bộ lọc', async () => {
  await login(ADMIN_ACCOUNT)
  const list = '/workspace/admin/ai?range=30d&filter=failed'
  open(list)
  await userEvent.click(await screen.findByRole('link', { name: 'an-7fd' }))
  await screen.findByRole('button', { name: /Viết báo cáo/, pressed: true })
  expect(screen.getByRole('alert')).toHaveTextContent(/LLM_RATE_LIMIT.*Đã thử 3 lần/)
  expect(within(screen.getByRole('navigation')).getByText('Phân tích')).toBeInTheDocument()
  expect(screen.getByText('Hệ thống AI', { selector: 'a span' }).closest('a')).toHaveAttribute(
    'aria-current',
    'page',
  )
  const back = screen
    .getAllByRole('link', { name: 'Hệ thống AI' })
    .find((a) => a.getAttribute('href') === list)
  expect(back).toBeDefined()
  await userEvent.click(back!)
  await screen.findByRole('link', { name: 'an-7f9' })
  expect(screen.queryByText('an-800')).toBeNull()
})

it('từ Lỗi gần đây quay lại Tổng quan, mất quyền giữa chừng trở về 404', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  const path = '/workspace/admin?range=30d'
  open(path)
  await userEvent.click(await screen.findByRole('button', { name: 'LLM_RATE_LIMIT' }))
  await userEvent.click(screen.getByRole('link', { name: 'Xem bài lỗi' }))
  await screen.findByRole('button', { name: /Viết báo cáo/, pressed: true })
  expect(
    within(screen.getByRole('main')).getByRole('link', { name: 'Tổng quan hệ thống' }),
  ).toHaveAttribute('href', path)
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(
    within(screen.getByRole('main')).getByRole('link', { name: 'Tổng quan hệ thống' }),
  )
  await screen.findByRole('heading', { name: notFound.title })
})

it('mở Đồ thị từ Tổng quan, bỏ kỳ, thấy mục sáng và breadcrumb, 403 thì về 404', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  open('/workspace/admin?range=30d')
  const warning = await screen.findByRole('link', { name: 'Xem trong đồ thị' })
  expect(warning).toHaveAttribute('href', '/workspace/admin/graph/cong-ty-c')
  const card = screen
    .getByRole('heading', { name: 'Đồ thị' })
    .closest<HTMLElement>('[data-slot=card]')!
  const detail = within(card).getByRole('link', { name: 'Xem chi tiết' })
  expect(detail).toHaveAttribute('href', '/workspace/admin/graph')
  await userEvent.click(detail)
  await screen.findByText('892 quan hệ')
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Đồ thị', level: 1 })).toHaveFocus(),
  )
  expect(screen.getByText('Đồ thị', { selector: 'a span' }).closest('a')).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(within(screen.getByRole('navigation')).getByText('Đồ thị')).toBeInTheDocument()
  expect(fetch.mock.calls.at(-1)?.[0]).toBe('/api/admin/graph')
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  await screen.findByRole('heading', { name: notFound.title })
  expect(screen.queryByText('892 quan hệ')).toBeNull()
})

it('đi từ bài sang đối tượng và quay lại đúng bước, đúng bộ lọc', async () => {
  await login(ADMIN_ACCOUNT)
  const list = '/workspace/admin/ai?range=30d&filter=failed'
  open(list)
  await userEvent.click(await screen.findByRole('link', { name: 'an-7fd' }))
  await userEvent.click(await screen.findByRole('button', { name: /Trích sự kiện/ }))
  await userEvent.click(await screen.findByRole('link', { name: 'Linh kiện điện tử' }))
  const title = await screen.findByRole('heading', { name: 'Linh kiện điện tử', level: 1 })
  await waitFor(() => expect(title).toHaveFocus())
  expect(within(screen.getByRole('navigation')).getByText('Đối tượng')).toBeInTheDocument()
  expect(screen.getByText('Đồ thị', { selector: 'a span' }).closest('a')).toHaveAttribute(
    'aria-current',
    'page',
  )
  await userEvent.click(screen.getByRole('link', { name: /Phân tích an-7fd/ }))
  await screen.findByRole('button', { name: /Trích sự kiện/, pressed: true })
  expect(
    within(screen.getByRole('main')).getByRole('link', { name: 'Hệ thống AI' }),
  ).toHaveAttribute('href', list)
})

it('cảnh báo đi thẳng tới công ty, sang đối tượng khác bị thu quyền thì xóa nội dung', async () => {
  const fetch = await login(ADMIN_ACCOUNT)
  open('/workspace/admin?range=30d')
  await userEvent.click(await screen.findByRole('link', { name: 'Xem trong đồ thị' }))
  await screen.findByRole('heading', { name: 'Công ty C' })
  expect(
    within(screen.getByRole('main')).getByRole('link', { name: 'Tổng quan hệ thống' }),
  ).toHaveAttribute('href', '/workspace/admin?range=30d')
  fetch.mockResolvedValueOnce(fail(403, 'FORBIDDEN', 'Access denied'))
  await userEvent.click(within(screen.getByRole('table')).getByRole('link', { name: 'Mỹ' }))
  await screen.findByRole('heading', { name: notFound.title })
  expect(screen.queryByRole('table')).toBeNull()
})
