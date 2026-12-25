import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { handleAdminRequest } from '@/mocks/adminMock'
import { pricesData } from '@/mocks/admin/prices'
import { AdminCostsPage } from '@/features/admin/components/AdminCosts'
import { BudgetPage } from '@/features/admin/budget/BudgetPage'
import { PricesPage } from './PricesPage'

vi.mock('@/features/admin/services/adminApi', () => ({
  getAdminCosts: () => call('GET', ''),
  getBudget: () => call('GET', '/budget'),
  saveBudgetConfig: vi.fn(),
  setAutoAnalysis: vi.fn(),
}))
vi.mock('./api', () => ({
  getPrices: () => call('GET', '/prices'),
  savePrice: vi.fn(),
  saveInvoice: vi.fn(),
}))
const admin = { userId: 'a', email: 'a@example.test', role: 'ADMIN' as const }
async function call(method: string, path: string, body: Record<string, unknown> = {}) {
  const response = handleAdminRequest(
    method,
    new URL('http://localhost/api/admin/costs' + path),
    admin,
    body,
  )
  return (await response.json()).data
}
afterEach(() => {
  cleanup()
  localStorage.clear()
})

it('cảnh báo biến mất trên cả ba màn sau khi lưu giá', async () => {
  const data = pricesData()
  data.prices[1].price = null
  localStorage.setItem(
    'bfn.mock.prices.v1',
    JSON.stringify({ schema: 1, prices: data.prices, invoices: data.invoices, history: [] }),
  )
  const pages = [<AdminCostsPage />, <BudgetPage />, <PricesPage />]
  for (const page of pages) {
    render(<RouterProvider router={createMemoryRouter([{ path: '/', element: page }])} />)
    expect(await screen.findByText(/Model chưa có giá/)).toBeInTheDocument()
    cleanup()
  }
  const response = handleAdminRequest(
    'PUT',
    new URL('http://localhost/api/admin/costs/prices/mid'),
    admin,
    {
      inputUsd: 1,
      outputUsd: 6,
      from: new Date().toISOString().slice(0, 10),
    },
  )
  expect(response.status).toBe(200)
  for (const [index, page] of pages.entries()) {
    render(<RouterProvider router={createMemoryRouter([{ path: '/', element: page }])} />)
    if (index === 0) await screen.findByRole('heading', { name: /Tháng 12/ })
    else if (index === 1) await screen.findByLabelText('Ngân sách mỗi tháng')
    else await screen.findByRole('button', { name: 'Sửa giá Model lớn (minh họa)' })
    expect(screen.queryByText(/Model chưa có giá/)).toBeNull()
    cleanup()
  }
})
