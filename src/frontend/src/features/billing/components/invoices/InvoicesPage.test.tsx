import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { browser } from '../plans/redirect'
import { InvoicesPage } from './InvoicesPage'
import { InvoiceStatus } from './InvoiceStatus'

const fetchMock = vi.fn((url: string, init: RequestInit) => handleMockRequest(url, init))
async function show(scene = 'paid') {
  localStorage.setItem('bfn.mock.billing', scene)
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', fetchMock)
  render(
    <MemoryRouter>
      <InvoicesPage />
    </MemoryRouter>,
  )
  await screen.findByRole('button', { name: 'Sửa' })
}
afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
  fetchMock.mockImplementation((url, init) => handleMockRequest(url, init))
})

it('hiển thị danh sách, trạng thái và liên kết hóa đơn', async () => {
  await show()
  const table = await screen.findByRole('table')
  expect(within(table).getAllByText('Đã trả').length).toBeGreaterThan(0)
  expect(within(table).getAllByRole('link')[0]).toHaveAttribute(
    'href',
    expect.stringContaining('/workspace/billing/invoices/'),
  )
})

it.each([
  ['PAID', 'Đã trả'],
  ['UNPAID', 'Chưa trả'],
  ['REFUNDED', 'Đã hoàn tiền'],
  ['PARTLY_REFUNDED', 'Hoàn một phần'],
] as const)('hiển thị biểu tượng và chữ cho trạng thái %s', (status, label) => {
  const { container } = render(<InvoiceStatus status={status} />)
  expect(screen.getByText(label)).toBeInTheDocument()
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
})

it('gắn lỗi 400 từ máy chủ vào ô tương ứng', async () => {
  const user = userEvent.setup()
  fetchMock.mockImplementation((url, init) => {
    if (url.endsWith('/me/billing/buyer') && init.method === 'PUT') {
      return new Response(
        JSON.stringify({
          success: false,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Invalid data',
            details: [{ field: 'email', message: 'invalid' }],
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      )
    }
    return handleMockRequest(url, init)
  })
  await show()
  await user.click(screen.getByRole('button', { name: 'Sửa' }))
  const dialog = screen.getByRole('dialog')
  const name = within(dialog).getByLabelText('Họ tên')
  await user.clear(name)
  await user.type(name, 'Tên mới')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(await within(dialog).findByText('Email chưa đúng.')).toBeInTheDocument()
  await waitFor(() => expect(within(dialog).getByLabelText('Email nhận hóa đơn')).toHaveFocus())
  expect(name).toHaveValue('Tên mới')
})
it('cho trả hóa đơn đang nợ', async () => {
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  await show('late')
  fireEvent.click(await screen.findByRole('button', { name: 'Trả hóa đơn đang nợ' }))
  await waitFor(() => expect(go).toHaveBeenCalledOnce())
})
it('hiển thị trạng thái trống của gói miễn phí', async () => {
  await show('free')
  expect(await screen.findByText('Gói Miễn phí không có hóa đơn.')).toBeInTheDocument()
  expect(screen.getByText('Chưa có thẻ. Bạn thêm thẻ khi nâng gói.')).toBeInTheDocument()
})
it('kiểm tra từng ô công ty, lưu và trả focus về nút sửa', async () => {
  const user = userEvent.setup()
  await show()
  await user.click(screen.getByRole('button', { name: 'Sửa' }))
  const dialog = screen.getByRole('dialog')
  await user.click(within(dialog).getByRole('combobox', { name: 'Xuất cho' }))
  await user.click(screen.getByRole('option', { name: 'Công ty' }))
  await user.clear(within(dialog).getByLabelText('Tên công ty'))
  await user.clear(within(dialog).getByLabelText('Email nhận hóa đơn'))
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(within(dialog).getAllByRole('alert')).toHaveLength(4)
  await waitFor(() => expect(within(dialog).getByLabelText('Tên công ty')).toHaveFocus())
  await user.type(within(dialog).getByLabelText('Tên công ty'), 'Công ty thử')
  await user.type(within(dialog).getByLabelText('Email nhận hóa đơn'), 'test@example.com')
  await user.type(within(dialog).getByLabelText('Mã số thuế'), '0123456789')
  await user.type(within(dialog).getByLabelText('Địa chỉ'), 'Hà Nội')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu thông tin trên hóa đơn.')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Sửa' })).toHaveFocus())
})
it('lỗi lưu giữ nội dung đã nhập', async () => {
  const user = userEvent.setup()
  await show()
  await user.click(screen.getByRole('button', { name: 'Sửa' }))
  const dialog = screen.getByRole('dialog')
  const name = within(dialog).getByLabelText('Họ tên')
  await user.clear(name)
  await user.type(name, 'Tên mới')
  localStorage.setItem('bfn.mock.fail', 'buyer')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Không lưu được')
  expect(name).toHaveValue('Tên mới')
})
it('đổi thẻ gọi API và mở cổng thanh toán', async () => {
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  await show()
  fireEvent.click(await screen.findByRole('button', { name: 'Đổi thẻ' }))
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Tới trang thanh toán' }),
  )
  await waitFor(() => expect(go).toHaveBeenCalledOnce())
  expect(
    fetchMock.mock.calls.some(
      ([url, init]) => url.endsWith('/me/billing/card') && init.method === 'POST',
    ),
  ).toBe(true)
})
it('lỗi hóa đơn không làm mất thông tin người mua và thẻ', async () => {
  localStorage.setItem('bfn.mock.fail', 'invoices')
  await show()
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'Đổi thẻ' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sửa' })).toBeInTheDocument()
})
