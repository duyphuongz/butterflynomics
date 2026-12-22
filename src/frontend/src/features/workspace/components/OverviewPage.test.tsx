import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { workspace } from '@/features/workspace/content'
import { setLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { localTime } from '@/utils/workspaceTime'
import { OverviewPage } from './OverviewPage'

const copy = workspace.overview
const recent = () => within(screen.getByRole('region', { name: copy.recent }))
const button = () => screen.getByRole('button', { name: copy.submit })
const input = () => screen.getByRole('textbox', { name: copy.compose })
const mockFetch = vi.fn(async (url: string, init: RequestInit) => handleMockRequest(url, init))

async function show(fresh = false) {
  const account = fresh
    ? { ...DEMO_ACCOUNT, email: 'new@example.com', confirmPassword: DEMO_ACCOUNT.password }
    : DEMO_ACCOUNT
  const response = handleMockRequest(fresh ? '/api/auth/register' : '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(account),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', mockFetch)
  render(
    <TooltipProvider>
      <OverviewPage />
    </TooltipProvider>,
  )
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  mockFetch.mockClear()
  clearTokens()
})

it('tài khoản demo hiện đủ năm khối, nguồn, trạng thái và đổi ngôn ngữ tại chỗ', async () => {
  await show()
  await screen.findByText(copy.scored(7, 10))
  expect(
    screen
      .getAllByRole('region')
      .map((el) => within(el).getByRole('heading', { level: 2 }).textContent),
  ).toEqual([copy.compose, copy.recent, copy.news, copy.ledger, copy.milestones])
  expect(recent().getAllByRole('listitem')).toHaveLength(5)
  expect(recent().getByText('example.com')).toBeInTheDocument()
  expect(recent().getByText(/Văn bản dán/)).toBeInTheDocument()
  expect(recent().getByText(/Không tải được bài/)).toBeInTheDocument()
  expect(screen.getByText(copy.available)).toBeInTheDocument()
  expect(screen.getByText('7/10')).toBeInTheDocument()
  expect(screen.getByText(copy.kind.DEADLINE)).toBeInTheDocument()
  fireEvent.change(input(), { target: { value: 'https://example.com' } })
  act(() => setLanguage('en'))
  expect(screen.getByText('Detected: Link')).toBeInTheDocument()
  expect(screen.getByText('Scored · 7/10 directions correct')).toBeInTheDocument()
  expect(screen.getByRole('textbox')).toHaveValue('https://example.com')
})

it('người mới thấy hướng dẫn và tin nóng, thay ba khối cá nhân', async () => {
  await show(true)
  expect(await screen.findByText(copy.welcome)).toBeInTheDocument()
  expect(screen.getByText(copy.news)).toBeInTheDocument()
  expect(screen.getAllByRole('region')).toHaveLength(3)
  for (const title of [copy.recent, copy.ledger, copy.milestones])
    expect(screen.queryByText(title)).toBeNull()
})

it('ô nhập tự nhận diện nội dung và gửi văn bản bằng Cmd+Enter', async () => {
  await show(true)
  await screen.findByText(copy.welcome)
  expect(screen.getByText(copy.autoDetect)).toBeInTheDocument()
  expect(button()).toBeDisabled()
  fireEvent.change(input(), { target: { value: ' Tiêu đề\n' + 'a'.repeat(200) } })
  expect(screen.getByText(copy.text(208))).toBeInTheDocument()
  fireEvent.keyDown(input(), { key: 'Enter', metaKey: true })
  expect(await screen.findByText(copy.processing)).toBeInTheDocument()
  expect(recent().getByTitle('Tiêu đề')).toBeInTheDocument()
  expect(input()).toHaveValue('')
  expect(screen.getByText(copy.autoDetect)).toBeInTheDocument()
})

it('lỗi danh sách không hiện chào mừng, giữ tin nóng và thử lại riêng', async () => {
  localStorage.setItem('bfn.mock.fail', 'analyses')
  await show()
  expect(await screen.findByText(copy.errors.server)).toBeInTheDocument()
  expect(screen.queryByText(copy.welcome)).toBeNull()
  expect(screen.getByText(copy.available)).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(recent().getByRole('button', { name: copy.retry }))
  expect(await screen.findByText(copy.scored(7, 10))).toBeInTheDocument()
  expect(mockFetch.mock.calls.filter(([url]) => url.includes('/news/hot?'))).toHaveLength(1)
})

it('gửi link bằng Ctrl+Enter, tải lại hạn mức khi xong rồi dừng tự làm mới', async () => {
  vi.useFakeTimers()
  await act(async () => {
    await show(true)
  })
  const url = 'https://example.com/trade'
  fireEvent.change(input(), { target: { value: ' ' + url + ' ' } })
  await act(async () => {
    fireEvent.keyDown(input(), { key: 'Enter', ctrlKey: true })
  })
  expect(input()).toHaveValue('')
  expect(recent().getAllByRole('listitem')[0]).toHaveTextContent(copy.processing)
  expect(recent().getByTitle(url)).toBeInTheDocument()
  expect(screen.getByText(copy.quota(4, 5))).toBeInTheDocument()
  mockFetch.mockClear()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000)
  })
  expect(recent().getByText(copy.processing)).toBeInTheDocument()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000)
  })
  expect(recent().getByText(copy.pending)).toBeInTheDocument()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10000)
  })
  expect(mockFetch.mock.calls.filter(([url]) => url.includes('/analyses'))).toHaveLength(2)
  expect(mockFetch.mock.calls.filter(([url]) => url.endsWith('/quota'))).toHaveLength(1)
})

it('hết lượt khóa cả hai cách gửi và hiển thị giờ máy', async () => {
  vi.setSystemTime(new Date('2026-12-15T12:00:00Z'))
  await show(true)
  await screen.findByText(copy.welcome)
  for (let i = 1; i <= 5; i++) {
    fireEvent.change(input(), { target: { value: 'https://example.com/article-' + i } })
    await act(async () => {
      fireEvent.click(button())
    })
  }
  expect(screen.getByText(copy.exhausted(localTime('2026-12-16T00:00:00Z')))).toBeInTheDocument()
  fireEvent.change(input(), { target: { value: 'https://example.com/six' } })
  expect(button()).toBeDisabled()
  for (const action of screen.getAllByRole('button', { name: copy.analyzeNews }))
    expect(action).toBeDisabled()
})

it.each([199, 20001])('chặn văn bản %i ký tự trước khi gửi, giữ bản nháp', async (length) => {
  await show()
  await screen.findByText(copy.available)
  const value = 'a'.repeat(length)
  fireEvent.change(input(), { target: { value } })
  await userEvent.click(button())
  expect(screen.getByRole('alert')).toHaveTextContent(copy.errors.text)
  expect(input()).toHaveValue(value)
  expect(mockFetch.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false)
})

it('lỗi gửi tin nằm trong đúng dòng, thử lại không xóa văn bản đang soạn', async () => {
  localStorage.setItem('bfn.mock.fail', 'submit')
  await show(true)
  await screen.findByText(copy.available)
  const draft = 'a'.repeat(200)
  fireEvent.change(input(), { target: { value: draft } })
  const action = screen.getAllByRole('button', { name: copy.analyzeNews })[0]
  await userEvent.click(action)
  expect(action.closest('li')).toHaveTextContent(copy.errors.server)
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(action)
  expect(await screen.findByText(copy.processing)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(input()).toHaveValue(draft)
})
