import { fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { signIn, signOut, getSession } from '@/features/auth/session/sessionStore'
import { ADMIN_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { ProviderPage } from './ProviderPage'
import { pauseEnd } from './ProviderDialogs'

afterEach(() => {
  signOut()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
async function open() {
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => handleMockRequest(url, init))
  await signIn(ADMIN_ACCOUNT.email, ADMIN_ACCOUNT.password, false)
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: '/', element: <ProviderPage id="gemini" /> }])}
    />,
  )
  return screen.findByRole('button', { name: 'Thay khóa' })
}
const fill = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })
const click = async (name: string) =>
  userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))
it('khóa bị từ chối giữ khóa cũ, đóng hộp không rò dữ liệu', async () => {
  const key = 'sai' + crypto.randomUUID()
  const logs = (['log', 'info', 'warn', 'debug', 'error'] as const).map((name) =>
    vi.spyOn(console, name),
  )
  const opener = await open()
  await userEvent.click(opener)
  fill(screen.getByLabelText('Khóa mới'), key)
  await click('Gọi thử khóa mới')
  expect(await screen.findByRole('alert')).toHaveTextContent('Khóa cũ vẫn đang chạy')
  expect(screen.queryByLabelText(/Mật khẩu/)).toBeNull()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(opener).toHaveFocus())
  expect(screen.getByText('••••7Qx2')).toBeInTheDocument()
  expect(document.querySelector('input[type=password]')).toBeNull()
  const traces = [
    document.documentElement.outerHTML,
    location.href,
    JSON.stringify(localStorage),
    JSON.stringify(sessionStorage),
    ...logs.map((l) => JSON.stringify(l.mock.calls)),
  ]
  expect(traces.some((v) => v.includes(key))).toBe(false)
})
it('thay giá trị phải thử lại, 403 sai mật khẩu giữ khóa và quyền, thành công vẫn giữ nháp', async () => {
  const opener = await open()
  const day = screen.getByLabelText('Gọi tối đa mỗi ngày')
  fill(day, '77')
  await userEvent.click(opener)
  const input = screen.getByLabelText('Khóa mới')
  fill(input, crypto.randomUUID())
  await click('Gọi thử khóa mới')
  await screen.findByLabelText(/Mật khẩu/)
  const key = crypto.randomUUID()
  fill(input, key)
  expect(screen.queryByLabelText(/Mật khẩu/)).toBeNull()
  await click('Gọi thử khóa mới')
  const password = await screen.findByLabelText(/Mật khẩu/)
  fill(password, crypto.randomUUID())
  await click('Thay khóa')
  expect(password).toHaveAccessibleDescription(/Mật khẩu chưa đúng/)
  expect((input as HTMLInputElement).value === key).toBe(true)
  expect(getSession()).toMatchObject({ user: { role: 'ADMIN' } })
  fill(password, ADMIN_ACCOUNT.password)
  await click('Thay khóa')
  await screen.findByText(/Nhớ thu hồi/)
  expect(screen.getByText('Hệ thống, đã mã hóa')).toBeVisible()
  expect(day).toHaveValue('77')
  expect(document.documentElement.outerHTML.includes(key)).toBe(false)
  expect(JSON.stringify(localStorage).includes(key)).toBe(false)
  await waitFor(() => expect(opener).toHaveFocus())
})
it('dừng và bật lại không mất ô đang nhập', async () => {
  await open()
  const day = screen.getByLabelText('Gọi tối đa mỗi ngày')
  fill(day, '22')
  await userEvent.click(screen.getByRole('button', { name: 'Tạm dừng' }))
  expect(screen.getByRole('dialog')).toHaveTextContent('Không trừ lượt')
  await click('Tạm dừng')
  await userEvent.click(await screen.findByRole('button', { name: 'Bật lại' }))
  await screen.findByText('Đã bật lại.')
  expect(day).toHaveValue('22')
})
it('thời hạn một giờ và hết ngày theo UTC kể cả sát nửa đêm', () => {
  const at = Date.parse('2026-12-25T23:50:00Z')
  expect(pauseEnd('hour', at)).toBe('2026-12-26T00:50:00.000Z')
  expect(pauseEnd('day', at)).toBe('2026-12-26T00:00:00.000Z')
  expect(pauseEnd('manual', at)).toBeNull()
})
