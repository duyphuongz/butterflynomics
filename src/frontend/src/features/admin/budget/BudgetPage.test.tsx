import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as api from '@/features/admin/services/adminApi'
import { handleAdminRequest } from '@/mocks/adminMock'
import { readBudget, writeBudget } from '@/mocks/admin/budgetStore'
import { ApiError } from '@/services/api/errors'
import type { BudgetConfig } from '@/types/admin.types'
import { BudgetPage } from './BudgetPage'

vi.mock('@/features/admin/services/adminApi', () => ({
  getBudget: vi.fn(),
  saveBudgetConfig: vi.fn(),
  setAutoAnalysis: vi.fn(),
  getAdminCosts: vi.fn(),
}))

const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
// Đi qua backend giả thật, để test trang và mock cùng một hợp đồng.
async function call<T>(method: string, path: string, body?: Record<string, unknown>) {
  const url = new URL('http://localhost/api/admin/' + path)
  const response = handleAdminRequest(method, url, admin, body)
  const json = await response.json()
  if (!json.success)
    throw new ApiError(response.status, json.error.code, json.error.message, json.error.details)
  return json.data as T
}

beforeEach(() => {
  vi.mocked(api.getBudget).mockImplementation(() => call('GET', 'costs/budget'))
  vi.mocked(api.getAdminCosts).mockImplementation(() => call('GET', 'costs'))
  vi.mocked(api.saveBudgetConfig).mockImplementation((version: number, config: BudgetConfig) =>
    call('PUT', 'costs/budget', { version, config }),
  )
  vi.mocked(api.setAutoAnalysis).mockImplementation((enabled: boolean) =>
    call('POST', 'costs/auto-analysis', { enabled }),
  )
})
afterEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
})

async function open() {
  const router = createMemoryRouter(
    [
      { path: '/workspace/admin/costs/budget', element: <BudgetPage /> },
      { path: '/workspace/admin/costs', element: <p>Trang chi phí</p> },
    ],
    { initialEntries: ['/workspace/admin/costs/budget'] },
  )
  render(<RouterProvider router={router} />)
  await screen.findByLabelText('Ngân sách mỗi tháng')
  return userEvent.setup()
}
const field = (label: string) => screen.getByLabelText(label)
async function type(user: ReturnType<typeof userEvent.setup>, label: string, value: string) {
  await user.clear(field(label))
  if (value) await user.type(field(label), value)
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const dialog = () => screen.getByRole('dialog')

it('nhận dấu phẩy, nói rõ hệ thống sẽ dừng gì, lưu và ghi lịch sử', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '10,5')
  await type(user, 'Trần mỗi ngày', '0.2')
  await user.click(button('Xem lại và lưu'))
  expect(dialog()).toHaveTextContent('chạm mức "Ngừng nhận bài mới của gói Miễn phí" mới là $10.50')
  expect(dialog()).toHaveTextContent('người trả tiền vẫn gửi được')
  expect(dialog()).toHaveTextContent('Hôm nay đã tốn $0.29, chạm trần $0.20')
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Đã lưu phiên bản 5.')).toBeInTheDocument()
  expect(readBudget().config).toMatchObject({ monthlyUsd: 10.5, dailyUsd: 0.2 })
  expect(screen.getByText('Phiên bản 5')).toBeInTheDocument()
})

it('nêu mức được gỡ, trần thấp hơn ngày tốn nhất và đã tắt mức chặn cuối', async () => {
  writeBudget({ ...readBudget(), config: { ...readBudget().config!, monthlyUsd: 10 } })
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '30')
  await type(user, 'Trần mỗi ngày', '0,5')
  await user.click(screen.getByRole('checkbox', { name: '3. Ngừng nhận bài mới của gói Miễn phí' }))
  await user.click(button('Xem lại và lưu'))
  expect(dialog()).toHaveTextContent(
    'Tắt mức "Ngừng nhận bài mới của gói Miễn phí" thì hệ thống gỡ nó',
  )
  expect(dialog()).toHaveTextContent('lên $24.00, cao hơn số đã tốn $12.40')
  expect(dialog()).toHaveTextContent('thấp hơn ngày tốn nhất tháng ($0.83, ngày 23/12)')
  expect(dialog()).toHaveTextContent('Không còn mức nào chặn chi phí cả tháng')
})

it('báo lỗi tại ô, khóa lưu; tắt mức thì không kẹt lỗi', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '0')
  await type(user, 'Ngừng tự phân tích: phần trăm ngân sách', '70')
  expect(screen.getByText('Nhập số từ 1 đến 1000.')).toBeInTheDocument()
  expect(screen.getByText('Phải từ 80% trở lên, vì mức trước ở 80%.')).toBeInTheDocument()
  expect(button('Xem lại và lưu')).toBeDisabled()
  await user.click(button('Bỏ thay đổi'))
  await type(user, 'Ngừng nhận bài mới của gói Miễn phí: phần trăm ngân sách', 'x')
  await user.click(screen.getByRole('checkbox', { name: '3. Ngừng nhận bài mới của gói Miễn phí' }))
  expect(field('Ngừng nhận bài mới của gói Miễn phí: phần trăm ngân sách')).toHaveValue('100')
  expect(button('Xem lại và lưu')).toBeEnabled()
})

it('viết lại cùng một số thì không tính là thay đổi', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '30,00')
  expect(screen.queryByRole('button', { name: 'Xem lại và lưu' })).toBeNull()
})

it('khôi phục điền lại giá trị cũ, hỏi trước khi ghi đè, không lưu ngay', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '31')
  await user.click(button('Khôi phục cấu hình trước Phiên bản 4'))
  await user.click(within(dialog()).getByRole('button', { name: 'Khôi phục' }))
  expect(field('Trần mỗi ngày')).toHaveValue('1')
  expect(field('Ngân sách mỗi tháng')).toHaveValue('30')
  expect(readBudget().version).toBe(4)
})

it('409 giữ ô đang sửa, tải bản mới rồi lưu được; lỗi lưu cũng không mất', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '45')
  // Tab khác vừa lưu.
  writeBudget({
    ...readBudget(),
    version: 9,
    config: { ...readBudget().config!, dailyUsd: 3 },
  })
  await user.click(button('Xem lại và lưu'))
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Ngân sách vừa được đổi ở nơi khác')).toBeInTheDocument()
  await user.click(button('Tải bản mới'))
  await waitFor(() => expect(screen.queryByText('Ngân sách vừa được đổi ở nơi khác')).toBeNull())
  expect(field('Ngân sách mỗi tháng')).toHaveValue('45')
  expect(field('Trần mỗi ngày')).toHaveValue('3')

  vi.mocked(api.saveBudgetConfig).mockRejectedValueOnce(new ApiError(503, 'X', 'x'))
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Không lưu được thay đổi. Thử lại.')).toBeInTheDocument()
  expect(field('Ngân sách mỗi tháng')).toHaveValue('45')
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Đã lưu phiên bản 10.')).toBeInTheDocument()
})

it('422 đưa lỗi về đúng ô', async () => {
  const user = await open()
  vi.mocked(api.saveBudgetConfig).mockRejectedValueOnce(
    new ApiError(422, 'VALIDATION_FAILED', 'x', [{ field: 'config.dailyUsd', message: 'x' }]),
  )
  await type(user, 'Trần mỗi ngày', '3')
  await user.click(button('Xem lại và lưu'))
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Nhập số từ 0.1 đến 100.')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).toBeNull()
  await waitFor(() => expect(field('Trần mỗi ngày')).toHaveFocus())
})

it('rời trang khi đang sửa thì hỏi', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '50')
  await user.click(screen.getByRole('link', { name: 'Chi phí API' }))
  expect(dialog()).toHaveTextContent('Rời trang khi chưa lưu?')
  await user.click(within(dialog()).getByRole('button', { name: 'Ở lại' }))
  expect(field('Ngân sách mỗi tháng')).toHaveValue('50')
  await user.click(screen.getByRole('link', { name: 'Chi phí API' }))
  await user.click(within(dialog()).getByRole('button', { name: 'Bỏ thay đổi' }))
  expect(await screen.findByText('Trang chi phí')).toBeInTheDocument()
})

it('ngừng tự phân tích phải xác nhận, giữ ô đang sửa, bật lại được', async () => {
  const user = await open()
  await type(user, 'Ngân sách mỗi tháng', '33')
  await user.click(button('Ngừng tự phân tích ngay'))
  expect(api.setAutoAnalysis).not.toHaveBeenCalled()
  await user.click(within(dialog()).getByRole('button', { name: 'Ngừng ngay' }))
  expect(await screen.findByText(/^Đang ngừng tự phân tích/)).toBeInTheDocument()
  expect(field('Ngân sách mỗi tháng')).toHaveValue('33')
  expect(readBudget().autoPaused).toBe(true)
  await user.click(button('Bật lại tự phân tích'))
  expect(await screen.findByText(/^Đã bật lại/)).toBeInTheDocument()
  expect(readBudget().autoPaused).toBe(false)
  expect(screen.queryByText(/^Đang ngừng tự phân tích/)).toBeNull()
})

it('đặt ngân sách lần đầu: chưa chạm thì không báo lỗi, lưu xong có phiên bản 1', async () => {
  localStorage.setItem('bfn.mock.admin', 'no-budget')
  const user = await open()
  expect(field('Ngân sách mỗi tháng')).toHaveValue('')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Xem lại và lưu' })).toBeNull()
  expect(screen.getByText('Nhập đủ các ô để xem.')).toBeInTheDocument()
  await type(user, 'Ngân sách mỗi tháng', '25')
  expect(button('Xem lại và lưu')).toBeDisabled()
  await type(user, 'Trần mỗi ngày', '1,5')
  await user.click(button('Xem lại và lưu'))
  await user.click(within(dialog()).getByRole('button', { name: 'Lưu thay đổi' }))
  expect(await screen.findByText('Đã lưu phiên bản 1.')).toBeInTheDocument()
  expect(readBudget(true).config).toMatchObject({ monthlyUsd: 25, dailyUsd: 1.5 })
  expect(screen.queryByRole('button', { name: /^Khôi phục/ })).toBeNull()
})
