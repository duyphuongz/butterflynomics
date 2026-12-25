import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { UsagePage } from './UsagePage'

async function show(url = '/usage') {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => handleMockRequest(path, init)),
  )
  const router = createMemoryRouter([{ path: '/usage', element: <UsagePage /> }], {
    initialEntries: [url],
  })
  render(<RouterProvider router={router} />)
  return router
}
const ledger = () => screen.findByRole('table', { name: 'Từng lượt' })

afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.unstubAllGlobals()
})

it('bộ lọc, ngày và tìm kiếm ghi vào URL, gõ không mất con trỏ', async () => {
  const user = userEvent.setup()
  const router = await show()
  await user.click(await screen.findByRole('button', { name: 'Xem dạng bảng' }))
  await user.click(screen.getAllByRole('button', { name: /^Chỉ xem ngày/ })[0])
  expect(router.state.location.search).toContain('day=')
  await user.click(screen.getByRole('button', { name: /bỏ lọc/ }))
  expect(router.state.location.search).not.toContain('day=')
  await user.click(screen.getByRole('button', { name: 'Được hoàn' }))
  expect(router.state.location.search).toContain('filter=refunded')
  const box = screen.getByRole('textbox', { name: 'Tìm theo tên bài' })
  await user.type(box, 'không có bài này')
  await waitFor(() => expect(router.state.location.search).toContain('q='))
  expect(box).toHaveFocus()
  expect(await screen.findByText('Không có bài nào khớp.')).toBeInTheDocument()
})

it('mở một dòng thì biết vì sao bị trừ hay được hoàn', async () => {
  const user = userEvent.setup()
  await show('/usage?filter=refunded')
  const rows = within(await ledger())
  const row = rows.getAllByRole('button')[0]
  await user.click(row)
  expect(row).toHaveAttribute('aria-expanded', 'true')
  expect(rows.getByText(/Lượt đã được hoàn/)).toBeInTheDocument()
  expect(rows.getByText(/trừ 1 lúc .* hoàn 1 lúc/)).toBeInTheDocument()
})

it('chia theo kết quả tính trên mọi bài đã gửi', async () => {
  const user = userEvent.setup()
  await show()
  await user.click(await screen.findByRole('button', { name: 'Kết quả' }))
  expect(screen.getByText('Tính trên mọi bài đã gửi.')).toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'Chia theo: Kết quả' })).toHaveTextContent('Có báo cáo')
})

it('xem thêm giữ các dòng đang có và nối tiếp', async () => {
  const user = userEvent.setup()
  await show()
  const count = async () => within(await ledger()).getAllByRole('button').length
  expect(await count()).toBe(20)
  await user.click(await screen.findByRole('button', { name: 'Xem thêm' }))
  await waitFor(async () => expect(await count()).toBeGreaterThan(20))
})

it('kỳ chưa dùng lượt nào thì nói rõ và vẫn có quy tắc', async () => {
  localStorage.setItem('bfn.mock.billing', 'fresh')
  await show()
  expect(await screen.findByRole('heading', { name: 'Chưa dùng lượt nào' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Quy tắc trừ lượt' })).toBeInTheDocument()
})

it('lỗi từng khối không làm mất khối còn lại', async () => {
  localStorage.setItem('bfn.mock.fail', 'usage-entries')
  await show()
  expect(await screen.findByRole('heading', { name: 'Lượt bị trừ mỗi ngày' })).toBeInTheDocument()
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Quy tắc trừ lượt' })).toBeInTheDocument()
})
