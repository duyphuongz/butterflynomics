import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { InvoicePage } from './InvoicePage'
import { getInvoices } from '../../services/billingApi'
import { BillingPage } from '../BillingPage'
import { ROUTES } from '@/config/appConfig'
import { browser } from '../plans/redirect'
import { waitFor } from '@testing-library/react'

async function show(scene: string, missing = false, fail = false, refunded = false) {
  localStorage.setItem('bfn.mock.billing', scene)
  const login = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await login.json()).data, false)
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => handleMockRequest(url, init))
  const items = await getInvoices()
  const status = scene === 'late' ? 'UNPAID' : refunded ? 'REFUNDED' : 'PAID'
  const id = missing ? 'unknown' : items.find((item) => item.status === status)?.id
  if (!id) throw new Error(`Missing ${status} invoice`)
  if (fail) localStorage.setItem('bfn.mock.fail', 'invoices')
  const view = render(
    <MemoryRouter initialEntries={[`/invoices/${id}`]}>
      <Routes>
        <Route path="/invoices/:id" element={<InvoicePage />} />
      </Routes>
    </MemoryRouter>,
  )
  return { id, ...view }
}
afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('hiện hóa đơn đã trả và in', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  await show('paid')
  expect(await screen.findByText('Bạn đã trả')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'In hoặc lưu PDF' }))
  expect(print).toHaveBeenCalledOnce()
})
it('hiện hóa đơn không thuộc tài khoản', async () => {
  await show('paid', true)
  expect(
    await screen.findByText('Hóa đơn này không có trong tài khoản của bạn.'),
  ).toBeInTheDocument()
})
it('trả hóa đơn đang nợ và xem lại sau khi cổng xác nhận', async () => {
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  const { id, unmount } = await show('late')
  fireEvent.click(await screen.findByRole('button', { name: 'Trả ngay' }))
  expect(screen.getByText('Còn phải trả')).toBeInTheDocument()
  await waitFor(() => expect(go).toHaveBeenCalledOnce())
  const url = go.mock.calls[0][0]
  handleMockRequest('/api/mock-gateway/' + url.split('/').pop(), {
    method: 'POST',
    body: JSON.stringify({ outcome: 'PAY' }),
  })
  const now = Date.now()
  vi.spyOn(Date, 'now').mockReturnValue(now + 2000)
  unmount()
  render(
    <MemoryRouter initialEntries={[`/invoices/${id}`]}>
      <Routes>
        <Route path="/invoices/:id" element={<InvoicePage />} />
      </Routes>
    </MemoryRouter>,
  )
  expect(await screen.findByText('Bạn đã trả')).toBeInTheDocument()
})
it('hiện lý do hoàn tiền', async () => {
  await show('paid', false, false, true)
  expect(
    await screen.findByText('Cổng thanh toán thu trùng hai lần. Đã hoàn đủ lần thứ hai.'),
  ).toBeInTheDocument()
})
it('cho thử lại khi tải lỗi', async () => {
  await show('paid', false, true)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByText('Bạn đã trả')).toBeInTheDocument()
})
it('tab hóa đơn sáng tại trang chi tiết', () => {
  render(
    <MemoryRouter initialEntries={['/workspace/billing/invoices/example']}>
      <BillingPage>
        <div />
      </BillingPage>
    </MemoryRouter>,
  )
  expect(screen.getByRole('link', { name: 'Hóa đơn và thanh toán' })).toHaveClass('bg-secondary')
})
it('tổng quan liên kết số hóa đơn', async () => {
  localStorage.setItem('bfn.mock.billing', 'paid')
  const login = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await login.json()).data, false)
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => handleMockRequest(url, init))
  render(
    <MemoryRouter>
      <BillingPage />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('link', { name: /\d+ hóa đơn/ })).toHaveAttribute(
    'href',
    ROUTES.billingInvoices,
  )
})
