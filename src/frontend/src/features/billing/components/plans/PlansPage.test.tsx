import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { browser } from './redirect'
import { PlansPage } from './PlansPage'

const fetchMock = vi.fn((url: string, init: RequestInit) => handleMockRequest(url, init))
async function show(scene: string) {
  localStorage.setItem('bfn.mock.billing', scene)
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', fetchMock)
  render(<PlansPage />)
  await screen.findByRole('button', { name: 'Gói của bạn' })
}
afterEach(() => {
  localStorage.clear()
  clearTokens()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockClear()
})

it.each(['paid', 'free', 'out', 'late', 'ending', 'pending', 'fresh'])(
  'các nút phù hợp tình huống %s',
  async (scene) => {
    await show(scene)
    const paid = ['paid', 'late', 'ending'].includes(scene)
    const locked = ['late', 'pending'].includes(scene)
    if (paid) {
      expect(screen.getByRole('button', { name: 'Gói của bạn' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Nâng lên Chuyên sâu' })).toHaveProperty(
        'disabled',
        locked,
      )
      if (scene === 'ending')
        expect(screen.getByRole('button', { name: /Đã hẹn từ/ })).toBeDisabled()
      else
        expect(screen.getByRole('button', { name: 'Hủy gói trả phí' })).toHaveProperty(
          'disabled',
          locked,
        )
    } else {
      expect(screen.getByRole('button', { name: 'Nâng lên Cá nhân' })).toHaveProperty(
        'disabled',
        locked,
      )
      expect(screen.getByRole('button', { name: 'Nâng lên Chuyên sâu' })).toHaveProperty(
        'disabled',
        locked,
      )
    }
    if (scene === 'late') expect(screen.getByText(/Trả tiền kỳ mới trước/)).toBeInTheDocument()
    if (scene === 'pending') expect(screen.getByText(/Đợi xác nhận tiền xong/)).toBeInTheDocument()
  },
)

it('nâng gói lấy báo giá và chỉ gửi checkout một lần', async () => {
  const go = vi.spyOn(browser, 'go').mockImplementation(() => {})
  await show('paid')
  fireEvent.click(screen.getByRole('button', { name: 'Nâng lên Chuyên sâu' }))
  const dialog = await screen.findByRole('dialog')
  const button = within(dialog).getByRole('button', { name: 'Tới trang thanh toán' })
  await waitFor(() => expect(button).toBeEnabled())
  expect(within(dialog).getByText('704.000đ')).toBeInTheDocument()
  fireEvent.click(button)
  fireEvent.click(button)
  await waitFor(() => expect(go).toHaveBeenCalledOnce())
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/checkout'))).toHaveLength(1)
})

it('hủy gói và báo ngày dùng tiếp', async () => {
  await show('paid')
  fireEvent.click(screen.getByRole('button', { name: 'Hủy gói trả phí' }))
  const dialog = await screen.findByRole('dialog')
  const button = within(dialog).getByRole('button', { name: 'Hủy gói' })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  expect(await screen.findByRole('status')).toHaveTextContent('Đã hủy gói')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Đã hẹn từ/ })).toBeDisabled()
})

it('báo giá hết hạn thì lấy lại và chờ xác nhận', async () => {
  let checkoutCount = 0
  fetchMock.mockImplementation((url, init) => {
    if (url.endsWith('/checkout')) {
      checkoutCount++
      return new Response(
        JSON.stringify({
          success: false,
          error: { code: 'QUOTE_EXPIRED', message: 'expired', details: [] },
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      )
    }
    return handleMockRequest(url, init)
  })
  await show('paid')
  fireEvent.click(screen.getByRole('button', { name: 'Nâng lên Chuyên sâu' }))
  const button = within(await screen.findByRole('dialog')).getByRole('button', {
    name: 'Tới trang thanh toán',
  })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  expect(await screen.findByText(/Báo giá đã quá hạn/)).toBeInTheDocument()
  await waitFor(() =>
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/quote'))).toHaveLength(2),
  )
  expect(checkoutCount).toBe(1)
})

it('lỗi lấy báo giá có nút thử lại trong hộp thoại', async () => {
  await show('paid')
  localStorage.setItem('bfn.mock.fail', 'billing-pay')
  fireEvent.click(screen.getByRole('button', { name: 'Nâng lên Chuyên sâu' }))
  const dialog = await screen.findByRole('dialog')
  const retry = await within(dialog).findByRole('button', { name: /Thử lại/ })
  localStorage.removeItem('bfn.mock.fail')
  fireEvent.click(retry)
  await waitFor(() =>
    expect(within(dialog).getByRole('button', { name: 'Tới trang thanh toán' })).toBeEnabled(),
  )
})

it('lỗi tải trang có thể thử lại', async () => {
  localStorage.setItem('bfn.mock.billing', 'paid')
  localStorage.setItem('bfn.mock.fail', 'billing')
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', fetchMock)
  render(<PlansPage />)
  const retries = await screen.findAllByRole('button', { name: /Thử lại/ })
  localStorage.removeItem('bfn.mock.fail')
  retries.forEach((button) => fireEvent.click(button))
  expect(await screen.findByRole('button', { name: 'Gói của bạn' })).toBeDisabled()
})

it('lỗi gửi thao tác giữ hộp xác nhận và báo lỗi tại chỗ', async () => {
  await show('paid')
  fireEvent.click(screen.getByRole('button', { name: 'Hủy gói trả phí' }))
  const dialog = await screen.findByRole('dialog')
  const button = within(dialog).getByRole('button', { name: 'Hủy gói' })
  await waitFor(() => expect(button).toBeEnabled())
  localStorage.setItem('bfn.mock.fail', 'billing-pay')
  fireEvent.click(button)
  expect(await within(dialog).findByRole('alert')).toBeInTheDocument()
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})
