import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, it, expect, vi } from 'vitest'
import { getAdminRun } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { runFor } from '@/mocks/admin/run'
import { ApiError } from '@/services/api/errors'
import { AdminAnalysisPage } from './AdminAnalysisPage'

vi.mock('@/features/admin/services/adminApi', () => ({ getAdminRun: vi.fn() }))
const request = vi.mocked(getAdminRun)
const data = adminData('alerts')
const run = (id: string) => runFor(data, id)!
function open(id: string) {
  render(
    <MemoryRouter>
      <AdminAnalysisPage id={id} />
    </MemoryRouter>,
  )
}
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
})

it('chọn bước cuối, dùng bàn phím xem đối tượng và câu chưa dẫn, có link sang đồ thị', async () => {
  const user = userEvent.setup()
  request.mockResolvedValue(run('an-7fb'))
  open('an-7fb')
  await screen.findByRole('button', { name: /Kiểm tra trích dẫn/, pressed: true })
  expect(screen.getByText('Câu chưa có trích dẫn')).toBeInTheDocument()
  expect(screen.getByText('(Bị loại)')).toBeInTheDocument()
  expect(screen.getByText('(Suy đoán)')).toBeInTheDocument()
  const extract = screen.getByRole('button', { name: /Trích sự kiện/ })
  extract.focus()
  await user.keyboard('{Enter}')
  expect(extract).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('table', { name: /Nối đối tượng/ })).toBeInTheDocument()
  expect(screen.getByText('0.62')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Linh kiện điện tử' })).toHaveAttribute(
    'href',
    '/workspace/admin/graph/linh-kien',
  )
  await user.keyboard('{Tab} ')
  expect(screen.getByRole('link', { name: 'Công ty C' })).toHaveAttribute(
    'href',
    '/workspace/admin/graph/cong-ty-c',
  )
  expect(screen.getByRole('link', { name: 'Hệ thống AI' })).toHaveAttribute(
    'href',
    '/workspace/admin/ai',
  )
})

it('bài người dùng chỉ có số đo ở cả năm bước', async () => {
  request.mockResolvedValue(run('an-7ff'))
  open('an-7ff')
  await screen.findByText('Bài do người dùng gửi')
  for (const button of screen.getAllByRole('button')) {
    fireEvent.click(button)
    expect(screen.getByText(/Trang này chỉ hiện số đo/)).toBeInTheDocument()
    expect(
      screen.queryByText(/Công ty|Trung Quốc|Tin nóng|Câu chưa có trích dẫn|đơn hàng/),
    ).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  }
})

it('lỗi đọc không có họ hay chi phí, giải thích các bước bị bỏ qua', async () => {
  request.mockResolvedValue(run('an-7f9'))
  open('an-7f9')
  await screen.findByRole('button', { name: /Đọc bài/, pressed: true })
  expect(screen.queryByText(/\$|Lãi suất/)).toBeNull()
  expect(screen.getByRole('alert')).toHaveTextContent(/FETCH_FAILED.*Đã thử 1 lần/)
  expect(screen.getAllByText('Chưa chạy')).toHaveLength(4)
  fireEvent.click(screen.getByText('Viết báo cáo'))
  expect(screen.getByText(/bài đã dừng/)).toBeInTheDocument()
})

it('thử lại sau lỗi lần đầu, mã không có trả thông báo riêng và link về', async () => {
  request
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(new ApiError(404, 'NOT_FOUND', ''))
  open('absent')
  expect(screen.getByRole('status')).toBeInTheDocument()
  fireEvent.click(await screen.findByText('Thử lại'))
  await screen.findByText('Không tìm thấy phân tích')
  expect(screen.queryByText('Thử lại')).toBeNull()
  expect(screen.getByRole('link')).toHaveAttribute('href', '/workspace/admin/ai')
})

it.each(['an-7fe', 'an-7fd'])(
  'tải sau 3 giây, giữ bước đã chọn và dừng khi nhận kết quả %s',
  async (id) => {
    vi.useFakeTimers()
    request
      .mockResolvedValueOnce(run('an-800'))
      .mockRejectedValueOnce(new Error())
      .mockResolvedValue({ ...run(id), id: 'an-800' })
    open('an-800')
    const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
    await tick(0)
    expect(screen.getByRole('button', { name: /Viết báo cáo/, pressed: true })).toBeInTheDocument()
    fireEvent.click(screen.getByText('Kiểm tra trích dẫn'))
    expect(screen.getByText('Đang chờ bước trước xong.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Trích sự kiện'))
    await tick(2999)
    expect(request).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(screen.getByText('Thử lại')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText(/Cập nhật/)).toBeInTheDocument()
    await tick(3000)
    expect(screen.getByRole('button', { name: /Trích sự kiện/, pressed: true })).toBeInTheDocument()
    expect(screen.queryByText('Thử lại')).toBeNull()
    await tick(9000)
    expect(request).toHaveBeenCalledTimes(3)
  },
)
