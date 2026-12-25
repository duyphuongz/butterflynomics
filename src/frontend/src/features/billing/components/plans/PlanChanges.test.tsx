import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { readBudget, saveBudget } from '@/mocks/admin/budgetStore'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { BillingPage } from '../BillingPage'
import { getBilling, getQuote, checkout } from '../../services/billingApi'
import { browser } from './redirect'
import { PlansPage } from './PlansPage'

const fetchMock = vi.fn((url: string, init: RequestInit) => handleMockRequest(url, init))
async function login(scene: string) {
  localStorage.setItem('bfn.mock.billing', scene)
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', fetchMock)
}
function show(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/workspace/billing', element: <BillingPage /> },
      { path: '/workspace/billing/plans', element: <PlansPage /> },
    ],
    { initialEntries: [path] },
  )
  render(
    <TooltipProvider>
      <RouterProvider router={router} />
    </TooltipProvider>,
  )
  return router
}
afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockClear()
})

it('hạ gói có hỏi lại, ghi lịch và rút lại', async () => {
  await login('paid')
  const quote = await getQuote('PRO')
  const gateway = await checkout(quote.quoteId)
  await fetch(`/api/mock-gateway/${gateway.redirectUrl.split('/').pop()}`, {
    method: 'POST',
    body: JSON.stringify({ outcome: 'PAY' }),
  })
  const now = Date.now()
  vi.spyOn(Date, 'now').mockReturnValue(now + 3000)
  const router = show('/workspace/billing/plans')
  fireEvent.click(await screen.findByRole('button', { name: 'Chuyển về Cá nhân' }))
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText(/Hôm nay không có gì thay đổi/)).toBeInTheDocument()
  const confirm = within(dialog).getByRole('button', { name: 'Hẹn đổi gói' })
  await waitFor(() => expect(confirm).toBeEnabled())
  fireEvent.click(confirm)
  expect(await screen.findByRole('button', { name: /Đã hẹn từ/ })).toBeDisabled()
  await act(async () => {
    await router.navigate('/workspace/billing')
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Giữ gói Chuyên sâu' }))
  await waitFor(async () => expect((await getBilling()).next?.plan).toBe('PRO'))
  await act(async () => {
    await router.navigate('/workspace/billing/plans')
  })
  expect(await screen.findByRole('button', { name: 'Chuyển về Cá nhân' })).toBeEnabled()
})

it('quá 15 phút chờ xác nhận hiện hướng dẫn', async () => {
  await login('pending')
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const now = Date.now()
  show('/workspace/billing')
  await screen.findByText(/Đừng trả thêm lần nữa/)
  await act(async () => {
    vi.setSystemTime(now + 16 * 60_000)
    await vi.advanceTimersByTimeAsync(5000)
  })
  expect(await screen.findByText(/Đã hơn 15 phút chưa có xác nhận/)).toBeInTheDocument()
})

it('trả ngay mở cổng, đổi gói dẫn tới Các gói', async () => {
  await login('late')
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  const router = show('/workspace/billing')
  fireEvent.click(await screen.findByRole('button', { name: 'Trả ngay' }))
  await waitFor(() => expect(go).toHaveBeenCalledWith(expect.stringContaining('/mock-checkout/')))
  fireEvent.click(screen.getByRole('link', { name: 'Đổi gói' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/workspace/billing/plans'))
})

it('hạn mức miễn phí bằng 0 có lời giải thích riêng', async () => {
  await login('free')
  saveBudget({ ...readBudget().config!, userAnalysesPerDay: 0 })
  show('/workspace/billing')
  expect(await screen.findByText('Gói Miễn phí đang không nhận bài')).toBeInTheDocument()
  expect(screen.getByText('Gói không có lượt mỗi ngày')).toBeInTheDocument()
  expect(screen.queryByText(/có lượt mới lúc 07:00/i)).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Xem các gói' })).toHaveAttribute(
    'href',
    '/workspace/billing/plans',
  )
})
import { OverviewPage } from '@/features/workspace/components/OverviewPage'
import { getBillingSettings, saveBillingSettings } from '../../services/billingApi'

it.each(['out', 'pro'])('Tổng quan hết lượt: liên kết Các gói theo gói %s', async (scene) => {
  await login(scene === 'pro' ? 'paid' : scene)
  if (scene === 'pro') {
    const quote = await getQuote('PRO')
    const gateway = await checkout(quote.quoteId)
    await fetch(`/api/mock-gateway/${gateway.redirectUrl.split('/').pop()}`, {
      method: 'POST',
      body: JSON.stringify({ outcome: 'PAY' }),
    })
    const now = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(now + 3000)
    const settings = await getBillingSettings()
    await saveBillingSettings({ ...settings, selfLimit: 1 })
  }
  const router = createMemoryRouter([{ path: '/workspace', element: <OverviewPage /> }], {
    initialEntries: ['/workspace'],
  })
  render(
    <TooltipProvider>
      <RouterProvider router={router} />
    </TooltipProvider>,
  )
  if (scene === 'out')
    expect(await screen.findByRole('link', { name: 'Xem các gói' })).toHaveAttribute(
      'href',
      '/workspace/billing/plans',
    )
  else {
    await screen.findByText(/Đã chạm giới hạn tự đặt/)
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => url === '/api/me/billing')).toBe(true),
    )
    expect(screen.queryByRole('link', { name: 'Xem các gói' })).not.toBeInTheDocument()
  }
})
