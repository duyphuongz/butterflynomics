import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getAdminCosts } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { costsFor } from '@/mocks/admin/costs'
import { ApiError } from '@/services/api/errors'
import { AdminCostsPage } from './AdminCosts'

vi.mock('@/features/admin/services/adminApi', () => ({ getAdminCosts: vi.fn() }))
const request = vi.mocked(getAdminCosts)
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
})
function open(month = '2026-12') {
  render(
    <MemoryRouter initialEntries={[`/workspace/admin/costs?month=${month}`]}>
      <AdminCostsPage />
    </MemoryRouter>,
  )
}

it('hiện cảnh báo giá thiếu và nối từng API khi đổi cách chia', async () => {
  const data = costsFor(adminData('alerts'), '2026-12', false)
  data.unpricedModels = ['unpriced-model']
  request.mockResolvedValue(data)
  open()
  expect(await screen.findByRole('alert')).toHaveTextContent('unpriced-model')
  fireEvent.click(screen.getByRole('button', { name: 'API', pressed: false }))
  expect(screen.getByRole('link', { name: 'TinyFish' })).toHaveAttribute(
    'href',
    '/workspace/admin/api/tinyfish',
  )
  expect(screen.getByRole('button', { name: 'API', pressed: true })).toBeInTheDocument()
})

it('không có ngân sách thì không vẽ mức ngân sách', async () => {
  request.mockResolvedValue(costsFor(adminData('no-budget'), '2026-12', true))
  open()
  expect(await screen.findByText('Chưa đặt ngân sách')).toBeInTheDocument()
  expect(screen.queryByText('Khi gần hết ngân sách')).toBeNull()
  expect(screen.getByRole('link', { name: 'Đặt ngân sách' })).toHaveAttribute(
    'href',
    '/workspace/admin/costs/budget',
  )
})

it('dẫn sang trang Ngân sách và báo đang ngừng tự phân tích', async () => {
  const data = costsFor(adminData('alerts'), '2026-12', false)
  request.mockResolvedValue({ ...data, autoPaused: true })
  open()
  expect(await screen.findByText(/^Đang ngừng tự phân tích/)).toBeInTheDocument()
  for (const name of ['Chỉnh ngân sách', 'Chỉnh'])
    expect(screen.getByRole('link', { name })).toHaveAttribute(
      'href',
      '/workspace/admin/costs/budget',
    )
})

it('tháng chưa có chi tiết có đường về tháng hiện tại', async () => {
  request.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'missing'))
  open('2026-11')
  expect(await screen.findByText('Chưa có chi tiết tháng 11/2026')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Về tháng này' })).toHaveAttribute(
    'href',
    '/workspace/admin/costs',
  )
})

it.each(['/workspace/admin/costs', '/workspace/admin/costs?month=invalid'])(
  'tháng mặc định lấy từ API tại %s dù đồng hồ sang tháng sau',
  async (path) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-15T12:00:00Z'))
    request.mockResolvedValue(costsFor(adminData('alerts'), '2026-12', false))
    render(
      <MemoryRouter initialEntries={[path]}>
        <AdminCostsPage />
      </MemoryRouter>,
    )
    expect(request).toHaveBeenCalledWith(undefined)
    vi.useRealTimers()
    expect(await screen.findByText('$12.40')).toBeInTheDocument()
  },
)

it('tháng rỗng không ghi trung bình bằng không', async () => {
  request.mockResolvedValue(costsFor(adminData('empty'), '2026-12', false))
  open()
  expect(
    await screen.findByText('Tháng này chưa có lượt gọi API nào tốn tiền.'),
  ).toBeInTheDocument()
  expect(screen.queryByText('Một phân tích')).toBeNull()
})

it('tải lại lỗi giữ số cũ và cho thử lại', async () => {
  const data = costsFor(adminData('alerts'), '2026-12', false)
  request.mockResolvedValueOnce(data).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(data)
  open()
  expect(await screen.findByText('$12.40')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.getByText('$12.40')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
})
