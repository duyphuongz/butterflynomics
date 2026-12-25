import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getAdminNode } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { nodeFor } from '@/mocks/admin/node'
import { ApiError } from '@/services/api/errors'
import { AdminNodePage } from './AdminNodePage'

vi.mock('@/features/admin/services/adminApi', () => ({ getAdminNode: vi.fn() }))
const request = vi.mocked(getAdminNode)
function open() {
  render(
    <MemoryRouter>
      <AdminNodePage id="cong-ty-c" />
    </MemoryRouter>,
  )
}
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
})

it('lỗi tải cho thử lại, mã lạ có lối về Đồ thị', async () => {
  request
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(new ApiError(404, 'NOT_FOUND', ''))
  open()
  expect(screen.getByRole('status')).toBeInTheDocument()
  fireEvent.click(await screen.findByText('Thử lại'))
  await screen.findByText('Không tìm thấy đối tượng')
  expect(screen.getByRole('link')).toHaveAttribute('href', '/workspace/admin/graph')
  expect(screen.queryByRole('table')).toBeNull()
})

it('hiện cảnh báo, chỉ mở một bằng chứng, phân biệt nguồn có và không có URL, không tải định kỳ', async () => {
  vi.useFakeTimers()
  const node = nodeFor(adminData('alerts'), 'cong-ty-c')!
  const evidence = node.edges[0].evidence
  evidence.url = 'https://example.com/document'
  request.mockResolvedValue(node)
  open()
  await act(() => vi.advanceTimersByTimeAsync(180000))
  expect(request).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('alert')).toHaveTextContent('104%')
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  const table = within(screen.getByRole('table', { name: 'Quan hệ của Công ty C' }))
  expect(table.getAllByRole('columnheader')).toHaveLength(8)
  const buttons = table.getAllByRole('button')
  expect(buttons.at(-1)!.closest('tr')!.cells[2]).toHaveTextContent('—')
  fireEvent.click(buttons[0])
  expect(table.getByRole('link', { name: evidence.document })).toHaveAttribute('href', evidence.url)
  fireEvent.click(buttons[1])
  expect(table.queryByText(evidence.quote)).toBeNull()
  expect(table.getByText(/phụ thuộc linh kiện/)).toBeInTheDocument()
  expect(table.queryByRole('link', { name: /Báo cáo/ })).toBeNull()
  fireEvent.click(buttons[1])
  expect(table.queryByText(/phụ thuộc linh kiện/)).toBeNull()
})

it('vẽ 12 trọng số lớn nhất mỗi bên, bảng có 20 dòng đầu rồi mở hết và thu lại', async () => {
  const node = nodeFor(adminData('healthy'), 'cong-ty-c')!
  node.edges = Array.from({ length: 30 }, (_, i) => ({
    ...node.edges[3],
    id: String(i),
    direction: i % 2 ? 'IN' : 'OUT',
    weight: i / 100,
    other: { id: 'n' + i, name: 'N' + i },
  }))
  node.analyses = []
  node.revenueShare = null
  request.mockResolvedValue(node)
  open()
  await screen.findByText(/Bên trái đang vẽ 12\/15.*Bên phải đang vẽ 12\/15/)
  const panel = screen.getByText('Nối trực tiếp với').closest<HTMLElement>('[data-slot=card]')!
  expect(within(panel).getAllByRole('link')).toHaveLength(24)
  expect(within(panel).queryByText('N5')).toBeNull()
  expect(within(panel).getByText('N6')).toBeInTheDocument()
  const table = within(screen.getByRole('table'))
  expect(table.getAllByRole('button')).toHaveLength(20)
  expect(table.getAllByRole('link')[0]).toHaveTextContent('N29')
  fireEvent.click(screen.getByText('Xem tất cả 30'))
  expect(table.getAllByRole('button')).toHaveLength(30)
  fireEvent.click(screen.getByText('Thu gọn'))
  expect(table.getAllByRole('button')).toHaveLength(20)
  expect(screen.getByText('Chưa có bài hệ thống nào dùng đối tượng này.')).toBeInTheDocument()
})
