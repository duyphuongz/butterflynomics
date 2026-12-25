import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { handleAdminRequest } from '@/mocks/adminMock'
import { ApiError } from '@/services/api/errors'
import * as api from './api'
import { PricesPage } from './PricesPage'
vi.mock('./api', () => ({ getPrices: vi.fn(), savePrice: vi.fn(), saveInvoice: vi.fn() }))
const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
async function call(method: string, path: string, body: Record<string, unknown> = {}) {
  const response = handleAdminRequest(
    method,
    new URL('http://localhost/api/admin/costs' + path),
    admin,
    body,
  )
  const result = await response.json()
  if (!result.success) throw new ApiError(response.status, result.error.code, result.error.message)
  return result.data
}
beforeEach(() => {
  vi.mocked(api.getPrices).mockImplementation(() => call('GET', '/prices'))
  vi.mocked(api.savePrice).mockImplementation((model, inputUsd, outputUsd, from) =>
    call('PUT', '/prices/' + model, { inputUsd, outputUsd, from }),
  )
  vi.mocked(api.saveInvoice).mockImplementation((month, actualUsd) =>
    call('PUT', '/invoices/' + month, { actualUsd }),
  )
})
afterEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
})
async function open() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <PricesPage /> }])} />)
  await screen.findByRole('button', { name: 'Sửa giá Model lớn (minh họa)' })
  return userEvent.setup()
}
it('sửa giá với dấu phẩy và giữ ô khi lưu lỗi', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: 'Sửa giá Model lớn (minh họa)' }))
  const dialog = screen.getByRole('dialog')
  const input = within(dialog).getByLabelText('Token vào')
  await user.clear(input)
  await user.type(input, '3,5')
  vi.mocked(api.savePrice).mockRejectedValueOnce(new Error())
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(await within(dialog).findByText(/Không lưu được/)).toBeInTheDocument()
  expect(input).toHaveValue('3,5')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(
    await screen.findByText(/Đã lưu giá Model lớn \(minh họa\), áp dụng từ/),
  ).toBeInTheDocument()
})
it('nhập hóa đơn dưới và trên ngưỡng 5%', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: 'Nhập hóa đơn tháng 11/2026' }))
  let dialog = screen.getByRole('dialog')
  await user.type(within(dialog).getByLabelText('Số tiền trên hóa đơn, USD'), '10')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(
    await within(
      screen.getByRole('button', { name: 'Nhập hóa đơn tháng 11/2026' }).closest('tr')!,
    ).findByText('+2.0%'),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Nhập hóa đơn tháng 11/2026' }))
  dialog = screen.getByRole('dialog')
  const input = within(dialog).getByLabelText('Số tiền trên hóa đơn, USD')
  await user.clear(input)
  await user.type(input, '11')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(await screen.findByText('+12.2%')).toBeInTheDocument()
})
it('chưa đổi gì thì không lưu được; hẹn giá đầu tháng sau hiện dưới dòng của model', async () => {
  const user = await open()
  await user.click(screen.getByRole('button', { name: 'Sửa giá Model lớn (minh họa)' }))
  const dialog = screen.getByRole('dialog')
  expect(within(dialog).getByRole('button', { name: 'Lưu' })).toBeDisabled()
  const input = within(dialog).getByLabelText('Token vào')
  await user.clear(input)
  await user.type(input, 'abc')
  expect(within(dialog).getByText(/Nhập số không âm/)).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Lưu' })).toBeDisabled()
  await user.clear(input)
  await user.type(input, '0,075')
  within(dialog).getByRole('combobox').focus()
  await user.keyboard('{Enter}{ArrowDown}{Enter}')
  await user.click(within(dialog).getByRole('button', { name: 'Lưu' }))
  expect(
    await screen.findByText(/^Từ 01\/\d\d\/\d{4}: vào \$0.075, ra \$12.00\.$/),
  ).toBeInTheDocument()
})
