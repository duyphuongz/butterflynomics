import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getAdminAi } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { aiFor } from '@/mocks/admin/ai'
import { AdminAi } from './AdminAi'

vi.mock('@/features/admin/services/adminApi', () => ({ getAdminAi: vi.fn() }))
const request = vi.mocked(getAdminAi)
const data = adminData('alerts')
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function open(suffix = '') {
  render(
    <MemoryRouter initialEntries={['/workspace/admin/ai' + suffix]}>
      <AdminAi />
    </MemoryRouter>,
  )
}
it('trở về kỳ tuần và tất cả khi URL lạ, hiện 8 rồi mở và thu gọn 20 bài', async () => {
  request.mockResolvedValue(aiFor(data, '7d', 'all'))
  open('?range=1y&filter=wrong')
  const list = within(await screen.findByRole('table', { name: 'Các phân tích mới nhất' }))
  expect(request).toHaveBeenCalledWith('7d', 'all')
  expect(list.getAllByRole('row')).toHaveLength(9)
  expect(list.getAllByRole('link')).toHaveLength(8)
  expect(list.getByRole('link', { name: 'an-800' })).toHaveAttribute(
    'href',
    '/workspace/admin/analyses/an-800',
  )
  expect(list.queryByText('$0.00')).toBeNull()
  expect(screen.getAllByText('Chưa đo')).toHaveLength(2)
  expect(screen.getByText('819 câu nhận định đi đâu')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Xem tất cả 20'))
  expect(list.getAllByRole('row')).toHaveLength(21)
  fireEvent.click(screen.getByText('Thu gọn'))
  expect(list.getAllByRole('row')).toHaveLength(9)
})
it('bảng giờ giữ cả mốc không có câu và phân biệt với không có bài khớp', async () => {
  request.mockResolvedValue(aiFor(adminData('healthy'), '24h', 'failed'))
  open('?range=24h&filter=failed')
  fireEvent.click(await screen.findByText('Xem dạng bảng'))
  expect(request).toHaveBeenCalledWith('24h', 'failed')
  const table = within(screen.getByRole('table', { name: 'Câu có trích dẫn theo giờ' }))
  expect(table.getAllByRole('row')).toHaveLength(25)
  expect(table.getAllByText('—').length).toBeGreaterThan(0)
  expect(table.queryByText(/^0\.0%/)).toBeNull()
  expect(screen.getByText('Không có phân tích nào khớp bộ lọc.')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Xem biểu đồ'))
  expect(screen.queryByRole('table', { name: 'Câu có trích dẫn theo giờ' })).toBeNull()
})
it('chưa có dữ liệu không suy diễn tỷ lệ hoặc chi phí', async () => {
  request.mockResolvedValue(aiFor(adminData('empty'), '7d', 'all'))
  open()
  await screen.findByText('Các phân tích')
  expect(screen.getAllByText('Chưa có dữ liệu')).toHaveLength(6)
  expect(screen.queryByText(/\$0\.00|0%/)).toBeNull()
})
it('đổi lọc tại chỗ giữ dạng bảng, báo lỗi ngay tại danh sách, đổi kỳ lỗi giữ nhãn kỳ cũ', async () => {
  const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
  request
    .mockResolvedValueOnce(aiFor(data, '7d', 'all'))
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(aiFor(data, '7d', 'failed'))
    .mockRejectedValueOnce(new Error())
  const router = createMemoryRouter([{ path: '/workspace/admin/ai', element: <AdminAi /> }], {
    initialEntries: ['/workspace/admin/ai'],
  })
  render(<RouterProvider router={router} />)
  fireEvent.click(await screen.findByText('Xem dạng bảng'))
  await act(() => router.navigate('?range=7d&filter=failed'))
  const runs = within(document.getElementById('runs')!)
  expect(runs.getByRole('alert')).toBeInTheDocument()
  expect(runs.getByText('Đang hiển thị dữ liệu của Tất cả')).toBeInTheDocument()
  fireEvent.click(runs.getByText('Thử lại'))
  await runs.findByText('an-7fd')
  await screen.findByText('Xem biểu đồ')
  expect(runs.getAllByRole('row')).toHaveLength(3)
  await act(() => router.navigate('?range=24h&filter=failed'))
  expect(screen.getByText('Đang hiển thị dữ liệu của 7 ngày')).toBeInTheDocument()
  expect(screen.getByRole('table', { name: 'Câu có trích dẫn theo ngày' })).toBeInTheDocument()
  expect(scroll).not.toHaveBeenCalled()
})
it('lỗi lần đầu, thử lại tới chi phí, tải nền sau 60 giây không cuộn lại', async () => {
  vi.useFakeTimers()
  const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
  request
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(aiFor(data, '30d', 'all'))
    .mockRejectedValueOnce(new Error())
  open('?range=30d#cost')
  expect(screen.getByRole('status')).toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(0))
  expect(screen.queryByText('Từng bước xử lý')).toBeNull()
  await act(async () => {
    fireEvent.click(screen.getByText('Thử lại'))
  })
  expect(scroll.mock.instances).toEqual([document.getElementById('cost')])
  await act(() => vi.advanceTimersByTimeAsync(59999))
  expect(request).toHaveBeenCalledTimes(2)
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(request).toHaveBeenCalledTimes(3)
  expect(screen.getByRole('alert')).toBeInTheDocument()
  expect(screen.getByText('Từng bước xử lý')).toBeInTheDocument()
  expect(scroll).toHaveBeenCalledTimes(1)
})
