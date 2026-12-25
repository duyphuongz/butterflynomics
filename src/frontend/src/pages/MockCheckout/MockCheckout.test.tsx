import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { MockCheckout } from './index'

const mockFetch = vi.fn((url: string, init: RequestInit) => handleMockRequest(url, init))
async function setup() {
  localStorage.setItem('bfn.mock.billing', 'paid')
  const login = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await login.json()).data, false)
  vi.stubGlobal('fetch', mockFetch)
  const { getQuote, checkout } = await import('@/features/billing/services/billingApi')
  const quote = await getQuote('PRO')
  const { redirectUrl } = await checkout(quote.quoteId)
  const router = createMemoryRouter(
    [
      { path: '/mock-checkout/:sessionId', element: <MockCheckout /> },
      { path: '/workspace/billing', element: <p>Tổng quan gói</p> },
      { path: '/workspace/billing/plans', element: <p>Các gói</p> },
    ],
    { initialEntries: [redirectUrl] },
  )
  render(<RouterProvider router={router} />)
  return router
}
afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.unstubAllGlobals()
  mockFetch.mockClear()
})

it.each([
  ['Giả lập trả thành công', '/workspace/billing', 'PENDING'],
  ['Giả lập bị từ chối', '/workspace/billing/plans', 'DECLINED'],
  ['Đóng trang không trả', '/workspace/billing/plans', null],
  ['Xác nhận về chậm', '/workspace/billing', 'PENDING'],
])('%s quay lại đúng trang và trạng thái', async (label, path, status) => {
  const router = await setup()
  fireEvent.click(await screen.findByRole('button', { name: label }))
  await waitFor(() => expect(router.state.location.pathname).toBe(path))
  const { getBilling } = await import('@/features/billing/services/billingApi')
  const billing = await getBilling()
  expect(billing.plan).toBe('PERSONAL')
  expect(billing.lastPayment?.status ?? null).toBe(status)
})

it('tự sửa URL thành công không đổi gói khi chưa trả', async () => {
  const router = await setup()
  await screen.findByRole('button', { name: 'Giả lập trả thành công' })
  await router.navigate('/workspace/billing?status=success')
  const { getBilling } = await import('@/features/billing/services/billingApi')
  expect((await getBilling()).plan).toBe('PERSONAL')
})
