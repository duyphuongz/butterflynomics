import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, it, expect, vi } from 'vitest'
import { getAdminGraph } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { graphFor } from '@/mocks/admin/graph'
import { AdminGraphPage } from './AdminGraphPage'

vi.mock('@/features/admin/services/adminApi', () => ({ getAdminGraph: vi.fn() }))
const request = vi.mocked(getAdminGraph)
const graph = graphFor(adminData('alerts'))
function open() {
  render(
    <MemoryRouter>
      <AdminGraphPage />
    </MemoryRouter>,
  )
}
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
})

it('hiện bảy khối, ô tìm và liên kết đối tượng ở cả hai đầu quan hệ', async () => {
  request.mockResolvedValue(graph)
  open()
  expect(screen.getByRole('status')).toBeInTheDocument()
  await screen.findByText('892 quan hệ')
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(7)
  expect(screen.getByText('Dữ liệu tính tới 25/12/2026')).toBeInTheDocument()
  expect(screen.getAllByText('Đạt')).toHaveLength(3)
  expect(screen.getByText('Cần xem lại').closest('li')).toHaveTextContent(
    /Doanh thu cộng quá 100%.*1.*Công ty C/,
  )
  expect(screen.getByText('Độ tin cậy của 379 quan hệ do LLM trích')).toBeInTheDocument()
  expect(screen.getByText('200 đối tượng')).toBeInTheDocument()
  const table = within(screen.getByRole('table', { name: 'Quan hệ có độ tin cậy thấp nhất' }))
  expect(table.getAllByRole('row')).toHaveLength(11)
  expect(table.getAllByRole('row')[1]).toHaveTextContent(/Công ty H.*Linh kiện điện tử.*0.52/)
  expect(table.getAllByRole('link')).toHaveLength(20)
  expect(table.getAllByRole('link')[0]).toHaveAttribute('href', '/workspace/admin/graph/cong-ty-h')
  expect(screen.getByText('Bấm tên để xem bằng chứng.')).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Tìm trong đồ thị' })).toBeInTheDocument()
})
it('thử lại khi lỗi đầu tiên, đồ thị trống không báo đạt hay hiện phần trăm', async () => {
  request.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(graphFor(adminData('empty')))
  open()
  fireEvent.click(await screen.findByText('Thử lại'))
  await screen.findByText('Chưa có dữ liệu')
  expect(screen.queryByRole('combobox')).toBeNull()
  expect(screen.queryByText(/Đạt|0%/)).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
})
it('không tải định kỳ, giữ số cũ và ngày dữ liệu khi tải lại lỗi, thử lại cập nhật kiểm tra', async () => {
  vi.useFakeTimers()
  request
    .mockResolvedValueOnce(graph)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(graphFor(adminData('healthy')))
  open()
  await act(() => vi.advanceTimersByTimeAsync(180000))
  expect(request).toHaveBeenCalledTimes(1)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  })
  expect(screen.getByText('Dữ liệu tính tới 25/12/2026')).toBeInTheDocument()
  expect(screen.getByText('892 quan hệ')).toBeInTheDocument()
  expect(screen.getByText('Cần xem lại')).toBeInTheDocument()
  await act(async () => {
    fireEvent.click(screen.getByText('Thử lại'))
  })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getAllByText('Đạt')).toHaveLength(4)
})
