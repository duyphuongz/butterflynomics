import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { getMetrics } from '@/features/admin/services/adminApi'
import { adminData } from '@/mocks/admin/data'
import { metricsFor } from '@/mocks/admin/metrics'
import { AdminOverview } from './AdminOverview'
import { Attention } from './Attention'

vi.mock('@/features/admin/services/adminApi', () => ({ getMetrics: vi.fn() }))
const request = vi.mocked(getMetrics)
const data = adminData('alerts')
afterEach(() => {
  request.mockReset()
  vi.useRealTimers()
})

function open(path = '/workspace/admin') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AdminOverview />
    </MemoryRouter>,
  )
}

it('mở lỗi mới nhất đúng job, chuyển focus và đóng bằng bàn phím, không đưa link chưa có trang', async () => {
  const user = userEvent.setup()
  request.mockResolvedValue(metricsFor(data, '7d'))
  open()
  await user.click(await screen.findByRole('button', { name: 'Xem lỗi' }))
  const [latest, earlier] = screen.getAllByRole('button', { name: 'PRICE_TIMEOUT' })
  expect(latest).toHaveFocus()
  expect(latest).toHaveAttribute('aria-expanded', 'true')
  expect(earlier).toHaveAttribute('aria-expanded', 'false')
  await user.keyboard('{Enter}')
  expect(latest).toHaveAttribute('aria-expanded', 'false')
  await user.click(screen.getByRole('button', { name: 'LLM_RATE_LIMIT' }))
  expect(screen.getByRole('link', { name: 'Xem bài lỗi' })).toHaveAttribute(
    'href',
    '/workspace/admin/analyses/an-7fd',
  )
  expect(screen.getByRole('link', { name: 'Xem các bài lỗi' })).toHaveAttribute(
    'href',
    '/workspace/admin/ai?range=7d&filter=failed',
  )
})

it('nhiều công ty lệch thì mở Đồ thị thay vì chọn công ty đầu', async () => {
  const metrics = metricsFor(adminData('alerts'), '7d')
  const check = metrics.graph!.checks.find((c) => c.kind === 'REVENUE_OVER_100')!
  check.count++
  check.nodes.push({ id: 'cong-ty-h', name: 'Công ty H' })
  request.mockResolvedValue(metrics)
  open()
  expect(await screen.findByRole('link', { name: 'Xem trong đồ thị' })).toHaveAttribute(
    'href',
    '/workspace/admin/graph',
  )
})

it('lấy kỳ từ URL, bảng có cả 24 giờ và giữ chi phí tháng', async () => {
  request.mockResolvedValue(metricsFor(data, '24h'))
  open('/workspace/admin?range=24h')
  fireEvent.click(await screen.findByText('Xem dạng bảng'))
  expect(request).toHaveBeenCalledWith('24h')
  const table = within(screen.getByRole('table', { name: 'Chi phí LLM tính bằng USD' }))
  expect(table.getAllByRole('row')).toHaveLength(25)
  expect(table.getByRole('columnheader', { name: 'Giờ' })).toHaveAttribute('scope', 'col')
  expect(screen.getByText('$12.40')).toBeInTheDocument()
})

it('sau 60 giây tải lỗi vẫn giữ số cũ, thử lại thay số và bỏ cảnh báo', async () => {
  vi.useFakeTimers()
  request
    .mockResolvedValueOnce(metricsFor(data, '7d'))
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(metricsFor(adminData('healthy'), '7d'))
  open()
  expect(screen.getByRole('status')).toBeInTheDocument()
  await act(() => vi.advanceTimersByTimeAsync(59999))
  expect(request).toHaveBeenCalledTimes(1)
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(request).toHaveBeenCalledTimes(2)
  expect(screen.getByText('93.8%')).toBeInTheDocument()
  await act(async () => {
    fireEvent.click(screen.getByText('Thử lại'))
  })
  expect(screen.getByText('96.2%')).toBeInTheDocument()
  expect(screen.getByText('Không có gì cần chú ý.')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('cảnh báo chi phí ngay tại 80% nhưng không cảnh báo trích dẫn đúng 95%', () => {
  const metrics = metricsFor(adminData('healthy'), '7d')
  metrics.budget.spentUsd = 24
  metrics.quality.citations = { cited: 19, speculative: 1, dropped: 0 }
  render(
    <MemoryRouter>
      <Attention data={metrics} range="7d" onError={vi.fn()} />
    </MemoryRouter>,
  )
  expect(screen.getByText('Chi phí cao')).toBeInTheDocument()
  expect(screen.queryByText('Trích dẫn dưới mốc 95%')).toBeNull()
})
