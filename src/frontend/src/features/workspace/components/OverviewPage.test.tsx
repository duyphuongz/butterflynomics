import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { analysisPath, ROUTES } from '@/config/appConfig'
import { workspace } from '@/features/workspace/content'
import { getAnalysis } from '@/features/workspace/services/analysisApi'
import { getQuota } from '@/features/workspace/services/overviewApi'
import { setLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { WorkspaceAnalysis } from '@/pages/WorkspaceAnalysis'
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
  const router = createMemoryRouter(
    [
      { path: ROUTES.workspace, element: <OverviewPage /> },
      { path: ROUTES.workspaceAnalysis, element: <WorkspaceAnalysis /> },
    ],
    { initialEntries: [ROUTES.workspace] },
  )
  render(
    <TooltipProvider>
      <div className="workspace-scroll">
        <RouterProvider router={router} />
      </div>
    </TooltipProvider>,
  )
  return router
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
  expect(screen.getByText(workspace.analysis.view)).toBeInTheDocument()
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
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tiêu đề')
  expect(screen.getByText(copy.pasted)).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: workspace.analysis.back }))
  expect(await screen.findByTitle('Tiêu đề')).toBeVisible()
  expect(input()).toHaveValue('')
  expect(screen.getByText(copy.autoDetect)).toBeVisible()
})

it('lỗi danh sách không hiện chào mừng, giữ tin nóng và thử lại riêng', async () => {
  localStorage.setItem('bfn.mock.fail', 'analyses')
  await show()
  expect(await screen.findByText(copy.errors.server)).toBeInTheDocument()
  expect(screen.queryByText(copy.welcome)).toBeNull()
  expect(screen.getByText(workspace.analysis.view)).toBeInTheDocument()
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
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(url)
  await act(async () => {
    fireEvent.click(screen.getByRole('link', { name: workspace.analysis.back }))
  })
  expect(input()).toHaveValue('')
  expect(recent().getAllByRole('listitem')[0]).toHaveTextContent(copy.processing)
  expect(recent().getByTitle(url)).toHaveAttribute(
    'href',
    expect.stringMatching(/^\/workspace\/analyses\/a-/),
  )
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
    await userEvent.click(await screen.findByRole('link', { name: workspace.analysis.back }))
    await screen.findByTitle('https://example.com/article-' + i)
  }
  expect(screen.getByText(copy.exhausted(localTime('2026-12-16T00:00:00Z')))).toBeInTheDocument()
  fireEvent.change(input(), { target: { value: 'https://example.com/six' } })
  expect(button()).toBeDisabled()
  for (const action of screen.getAllByRole('button', { name: copy.analyzeNews }))
    expect(action).toBeDisabled()
})

it.each([199, 20001])('chặn văn bản %i ký tự trước khi gửi, giữ bản nháp', async (length) => {
  await show()
  await screen.findByText(workspace.analysis.view)
  const value = 'a'.repeat(length)
  fireEvent.change(input(), { target: { value } })
  await userEvent.click(button())
  expect(screen.getByRole('alert')).toHaveTextContent(copy.errors.text)
  expect(input()).toHaveValue(value)
  expect(mockFetch.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false)
})

it('gửi tin lỗi giữ bản nháp và báo đúng dòng, thử lại thành công mở chi tiết', async () => {
  localStorage.setItem('bfn.mock.fail', 'submit')
  await show(true)
  await screen.findByText(workspace.analysis.view)
  const draft = 'a'.repeat(200)
  fireEvent.change(input(), { target: { value: draft } })
  const action = screen.getAllByRole('button', { name: copy.analyzeNews })[0]
  await userEvent.click(action)
  expect(action.closest('li')).toHaveTextContent(copy.errors.server)
  expect(input()).toHaveValue(draft)
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(action)
  expect(await screen.findByText(copy.processing)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'https://example.com/news/semiconductor-equipment-export-rule',
  )
})

it.each([
  [copy.recent, 'a-demo-2', /tariff-talks-live/],
  [copy.news, 'sys-h-1', /Xem phân tích.*US and EU/],
  [copy.ledger, 'a-demo-4', /Commerce tightens/],
  [copy.milestones, 'a-demo-5', /Steel and aluminum/],
] as const)('mở đúng phân tích từ %s', async (region, id, name) => {
  const router = await show()
  const area = within(await screen.findByRole('region', { name: region }))
  const link = await area.findByRole('link', { name })
  expect(link).toHaveAttribute('href', analysisPath(id))
  await userEvent.click(link)
  expect(router.state.location.pathname).toBe(analysisPath(id))
  expect(await screen.findByRole('heading', { level: 1, name: link.title })).toBeVisible()
})

it('gửi link lỗi máy chủ giữ bản nháp và ở lại Tổng quan', async () => {
  localStorage.setItem('bfn.mock.fail', 'submit')
  const router = await show()
  await screen.findByText(workspace.analysis.view)
  const draft = 'https://example.com/trade'
  fireEvent.change(input(), { target: { value: draft } })
  await userEvent.click(button())
  expect(await screen.findByRole('alert')).toHaveTextContent(copy.errors.server)
  expect(router.state.location.pathname).toBe(ROUTES.workspace)
  expect(input()).toHaveValue(draft)
})

it('bấm thử lại hai lần chỉ tốn một lượt, mở id mới và giữ nguyên bản cũ', async () => {
  const router = await show()
  await screen.findByText(workspace.analysis.view)
  const original = await getAnalysis('a-demo-2')
  const before = await getQuota()
  await userEvent.click(await recent().findByTitle(original.title))
  const retry = await screen.findByRole('button', { name: workspace.analysis.failure.retryLink })
  const posts = () =>
    mockFetch.mock.calls.filter(
      ([url, init]) => url === '/api/me/analyses' && init.method === 'POST',
    )
  act(() => {
    fireEvent.click(retry)
    fireEvent.click(retry)
  })
  expect(retry).toHaveAttribute('aria-busy', 'true')
  expect(retry).toBeDisabled()
  expect(posts()).toHaveLength(1)
  expect(await screen.findByText(copy.processing)).toBeVisible()
  const path = router.state.location.pathname
  expect(path).not.toBe(analysisPath(original.id))
  const newItem = await getAnalysis(path.split('/').at(-1)!)
  expect(newItem.source).toEqual(original.source)
  expect((await getQuota()).used).toBe(before.used + 1)
  expect(await getAnalysis(original.id)).toEqual(original)
  expect(screen.queryByText(workspace.analysis.failure.fetch)).toBeNull()
})

it('đổi id xóa bài, bằng chứng và vị trí cuộn cũ ngay cả khi bài mới đang tải', async () => {
  const query = window.matchMedia('(min-width: 1280px)')
  vi.stubGlobal('matchMedia', () => ({ ...query, matches: true }))
  const router = await show()
  await userEvent.click(await screen.findByRole('link', { name: /Xem phân tích.*US and EU/ }))
  const summary = await screen.findByRole('region', { name: workspace.analysis.sections.summary })
  const box = summary.closest('.workspace-scroll')!
  box.scrollTop = 540
  await userEvent.click(
    within(summary).getByRole('button', { name: workspace.analysis.evidence.cite(1) }),
  )
  expect(screen.getByRole('blockquote')).toBeVisible()

  let finish!: () => void
  mockFetch.mockImplementationOnce(
    (url, init) =>
      new Promise((resolve) => {
        finish = () => resolve(handleMockRequest(url, init))
      }),
  )
  await act(() => router.navigate(analysisPath('a-demo-4')))
  expect(box.scrollTop).toBe(0)
  expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
  expect(screen.queryByRole('blockquote')).toBeNull()
  expect(box.querySelector('[aria-busy=true]')).toBeInTheDocument()
  await act(async () => finish())
  expect(await screen.findByText(copy.scored(6, 10))).toBeVisible()
  expect(
    screen.getByRole('tab', { name: workspace.analysis.tools.contents, selected: true }),
  ).toBeVisible()
  expect(screen.queryByRole('button', { pressed: true })).toBeNull()
})

it('Gemini tạm dừng giữ nội dung và số lượt. Bật lại gửi được ngay', async () => {
  await show(true)
  await screen.findByText(copy.welcome)
  const url = 'https://example.com/a'
  fireEvent.change(input(), { target: { value: url } })
  localStorage.setItem('bfn.mock.providers', 'paused')
  await userEvent.click(button())
  expect(await screen.findByRole('alert')).toHaveTextContent('Tạm ngưng nhận bài')
  expect(input()).toHaveValue(url)
  expect((await getQuota()).used).toBe(0)
  const { providerRequest } = await import('@/mocks/admin/providers')
  const { adminData } = await import('@/mocks/admin/data')
  providerRequest('POST', '/api/admin/providers/gemini/resume', adminData('alerts'), false)
  await userEvent.click(button())
  await screen.findByText(copy.processing)
  expect((await getQuota()).used).toBe(1)
})
