import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { signIn, signOut } from '@/features/auth/session/sessionStore'
import { ADMIN_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { LivePage } from './LivePage'

const fetchMock = vi.fn(async (url: string, init: RequestInit) => handleMockRequest(url, init))
beforeEach(async () => {
  localStorage.clear()
  vi.stubGlobal('fetch', fetchMock)
  await signIn(ADMIN_ACCOUNT.email, ADMIN_ACCOUNT.password, false)
  fetchMock.mockClear()
})
afterEach(() => {
  signOut()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
  localStorage.clear()
})
async function open(search = '') {
  const result = render(
    <MemoryRouter initialEntries={['/' + search]}>
      <LivePage />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { name: 'Lúc này' })
  // Bài đang xem chỉ được chọn sau khi có danh sách; mã lạ thì không có bài nào.
  if (!search) await screen.findByRole('heading', { name: /^Nhật ký live-/ })
  return result
}
const panel = (title: string | RegExp) =>
  screen.getByRole('heading', { name: title }).closest('[data-slot=card]') as HTMLElement

it('giữ và mở hàng chờ, chạy trước và bỏ bài', async () => {
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Giữ hàng chờ' }))
  await screen.findByRole('button', { name: 'Cho chạy tiếp' })
  expect(screen.getByText(/đứng yên tới khi bạn cho chạy tiếp/)).toBeInTheDocument()
  const queue = panel(/^Đang chờ \(3\)/)
  const first = within(queue)
    .getAllByRole('button', { name: /^Chạy .* trước$/ })
    .at(-1)!
  const id = /live-\d+/.exec(first.getAttribute('aria-label')!)![0]
  fireEvent.click(first)
  await waitFor(() => expect(within(queue).getAllByRole('listitem')[0]).toHaveTextContent(id))
  fireEvent.click(within(queue).getAllByRole('button', { name: /^Bỏ / })[0])
  expect(screen.getByRole('dialog')).toHaveTextContent('chưa tốn tiền')
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bỏ bài' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  fireEvent.click(screen.getByRole('button', { name: 'Cho chạy tiếp' }))
  await screen.findByRole('button', { name: 'Giữ hàng chờ' })
})

it('đổi model dự phòng và dừng bài sau xác nhận', async () => {
  await open()
  fireEvent.click(screen.getAllByRole('button', { name: 'Dùng model dự phòng' })[0])
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([url]) => url.includes('use-backup'))).toBe(true),
  )
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Dừng bài' })[0]).toBeEnabled())
  fireEvent.click(screen.getAllByRole('button', { name: 'Dừng bài' })[0])
  expect(screen.getByRole('dialog')).toHaveTextContent('đã tốn')
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dừng bài' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('lỗi gửi giữ hộp và trạng thái, 409 báo bài vừa xong', async () => {
  await open()
  localStorage.setItem('bfn.mock.fail', 'live-action')
  fireEvent.click(screen.getAllByRole('button', { name: 'Dừng bài' })[0])
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dừng bài' }))
  expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
    'Không thực hiện được',
  )
  localStorage.removeItem('bfn.mock.fail')
  const stop = fetchMock.mock.calls.find(([url]) => url.includes('/stop'))![0]
  await handleMockRequest(stop, {
    method: 'POST',
    headers: fetchMock.mock.calls.find(([url]) => url === stop)![1].headers,
  })
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dừng bài' }))
  expect(
    await within(screen.getByRole('dialog')).findByText('Bài vừa xong, không dừng được'),
  ).toBeInTheDocument()
})

it('mã lạ vẫn dùng trang; chọn bài và giữ focus', async () => {
  await open('?run=missing')
  expect(screen.getByText(/Không tìm thấy bài missing/)).toBeInTheDocument()
  const button = screen.getByRole('button', { name: /live-2/ })
  button.focus()
  fireEvent.click(button)
  await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'))
  expect(button).toHaveFocus()
  expect(screen.queryByText(/Không tìm thấy bài missing/)).toBeNull()
})

it('mất và khôi phục kết nối, không lặp nhật ký, dừng hỏi khi ẩn hoặc rời trang', async () => {
  vi.useFakeTimers()
  const result = render(
    <MemoryRouter>
      <LivePage />
    </MemoryRouter>,
  )
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300)
  })
  expect(screen.getByRole('heading', { name: 'Lúc này' })).toBeInTheDocument()
  const chosen = screen.getByRole('button', { name: /live-2/ })
  chosen.focus()
  fireEvent.click(chosen)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2500)
  })
  expect(chosen).toHaveAttribute('aria-pressed', 'true')
  expect(chosen).toHaveFocus()
  localStorage.setItem('bfn.mock.fail', 'live')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2500)
  })
  expect(screen.getByText('Mất kết nối, đang thử lại')).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2500)
  })
  expect(screen.queryByText('Mất kết nối, đang thử lại')).toBeNull()
  const log = panel('Nhật ký live-2')
  const lines = within(log)
    .getAllByRole('listitem')
    .map((item) => item.textContent)
  expect(new Set(lines).size).toBe(lines.length)
  Object.defineProperty(document, 'hidden', { configurable: true, value: true })
  fireEvent(document, new Event('visibilitychange'))
  fetchMock.mockClear()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(6000)
  })
  expect(fetchMock).not.toHaveBeenCalled()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  result.unmount()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(6000)
  })
  expect(fetchMock).not.toHaveBeenCalled()
})
