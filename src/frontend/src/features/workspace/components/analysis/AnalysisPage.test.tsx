import { act, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ROUTES, analysisPath } from '@/config/appConfig'
import { workspace } from '@/features/workspace/content'
import * as api from '@/features/workspace/services/analysisApi'
import { getQuota, submitAnalysis } from '@/features/workspace/services/overviewApi'
import { setLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { fullDateTime, localTime } from '@/utils/workspaceTime'
import { AnalysisPage } from './AnalysisPage'

const { analysis: copy, overview } = workspace
const mockFetch = vi.fn(async (url: string, init: RequestInit) => handleMockRequest(url, init))
const button = (name: string | RegExp) => screen.getByRole('button', { name })
function show(id = 'a-demo-1', wide = true) {
  const query = window.matchMedia('(min-width: 1280px)')
  vi.stubGlobal('matchMedia', () => ({ ...query, matches: wide }))
  return render(
    <MemoryRouter>
      <TooltipProvider>
        <div className="workspace-scroll">
          <AnalysisPage id={id} />
        </div>
      </TooltipProvider>
    </MemoryRouter>,
  )
}
beforeEach(async () => {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', mockFetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  mockFetch.mockClear()
  clearTokens()
})

it('mã hóa id thành một đoạn đường dẫn', () => {
  expect(analysisPath('a/1 ?')).toBe('/workspace/analyses/a%2F1%20%3F')
})

it('đợi xử lý, giữ bước khi tải lại lỗi rồi hiện báo cáo và dừng tự tải', async () => {
  vi.useFakeTimers()
  const advance = () =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
  const { id } = await submitAnalysis({ type: 'URL', url: 'https://example.com/tariffs' })
  await act(async () => {
    show(id)
  })
  const live = document.querySelector('[aria-live=polite]')
  expect(live).toHaveTextContent(copy.progress.queued)
  expect(screen.getAllByText(copy.progress.waiting)).toHaveLength(5)
  await advance()
  expect(live).toHaveTextContent(copy.progress.steps.EXTRACT)
  expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent(copy.progress.current)
  localStorage.setItem('bfn.mock.fail', 'report')
  await advance()
  expect(screen.getByRole('alert')).toHaveTextContent(overview.errors.server)
  expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent(
    copy.progress.steps.EXTRACT,
  )
  localStorage.removeItem('bfn.mock.fail')
  await advance()
  expect(live).toHaveTextContent(copy.progress.ready)
  expect(screen.getByRole('heading', { name: copy.sections.summary })).toBeVisible()
  mockFetch.mockClear()
  await advance()
  expect(mockFetch).not.toHaveBeenCalled()
})

it('phân biệt đường dẫn không tồn tại với lỗi máy chủ', async () => {
  show('unknown')
  expect(await screen.findByRole('heading', { name: copy.notFound.title })).toBeVisible()
  expect(screen.getByText(copy.notFound.body)).toBeVisible()
  expect(screen.queryByText(overview.retry)).toBeNull()
})

it('đang tải có khung chờ, lỗi máy chủ cho tải lại', async () => {
  localStorage.setItem('bfn.mock.fail', 'report')
  const { container } = show()
  expect(container.querySelectorAll('[aria-busy=true] [data-slot=skeleton]')).toHaveLength(8)
  expect(await screen.findByText(copy.loadFailed)).toBeVisible()
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(button(overview.retry))
  expect(await screen.findByText(copy.sections.summary, { selector: 'h2' })).toBeVisible()
})

it('link bị chặn hiện lý do, hạn mức và lối về dán văn bản', async () => {
  show('a-demo-2')
  expect(await screen.findByText(overview.failure.FETCH_FAILED)).toBeVisible()
  expect(screen.getByText(copy.failure.fetch)).toBeVisible()
  expect(screen.getByRole('link', { name: copy.failure.pasteText })).toHaveAttribute(
    'href',
    ROUTES.workspace,
  )
  expect(await screen.findByText(/Còn .* lượt hôm nay/)).toBeVisible()
  expect(button(copy.failure.retryLink)).toBeVisible()
})

it('bài bị dừng báo đã hoàn lượt và cho gửi lại', async () => {
  const item = await api.getAnalysis('a-demo-2')
  if (item.status !== 'FAILED') throw Error('a-demo-2')
  vi.spyOn(api, 'getAnalysis').mockResolvedValue({ ...item, failure: 'STOPPED' })
  show(item.id)
  expect(await screen.findByText(overview.failure.STOPPED)).toBeVisible()
  expect(screen.getByText(copy.failure.stopped)).toBeVisible()
  expect(await screen.findByText(copy.failure.refunded)).toBeVisible()
  const retry = screen.getByRole('button', { name: copy.failure.retryLink })
  expect(retry).toBeEnabled()
  mockFetch.mockClear()
  await userEvent.click(retry)
  await waitFor(() =>
    expect(
      mockFetch.mock.calls.some(
        ([url, init]) => url.includes('/me/analyses') && init.method === 'POST',
      ),
    ).toBe(true),
  )
})

it.each([
  ['NOT_POLICY_NEWS', 'URL', copy.failure.notPolicy, copy.failure.another],
  ['INTERNAL', 'TEXT', copy.failure.internalText, copy.failure.pasteAgain],
  ['INTERNAL', 'URL', copy.failure.internal, copy.failure.retryLink],
] as const)('lỗi %s với nguồn %s', async (failure, type, reason, action) => {
  const item = await api.getAnalysis('a-demo-2')
  if (item.status !== 'FAILED') throw Error('a-demo-2')
  vi.spyOn(api, 'getAnalysis').mockResolvedValue({
    ...item,
    failure,
    source: type === 'TEXT' ? { type } : item.source,
  })
  show(item.id)
  expect(await screen.findByText(reason)).toBeVisible()
  expect(
    screen.getByRole(action === copy.failure.retryLink ? 'button' : 'link', { name: action }),
  ).toBeVisible()
})

it('đủ tám mục, ngày khóa, chú thích, đổi ngôn ngữ chỉ đổi nhãn', async () => {
  show()
  const summary = await screen.findByRole('region', { name: copy.sections.summary })
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(
    Object.values(copy.sections).filter((s) => s !== copy.sections.info),
  )
  expect(screen.getByText(/^Đã khóa lúc/)).toBeVisible()
  const term = within(summary).getByRole('button', { name: copy.speculation })
  await userEvent.click(term)
  expect(await screen.findByRole('tooltip')).toHaveTextContent(copy.speculationHint)
  act(() => setLanguage('en'))
  expect(summary).toHaveAccessibleName('Summary')
  expect(summary.closest('[lang]')).toHaveAttribute('lang', 'vi')
  expect(summary).toHaveTextContent('Thông báo mẫu')
})

it('mở đúng trích dẫn, tô mọi số trùng và Esc trả focus đúng câu đã chọn', async () => {
  show()
  const area = await screen.findByRole('region', { name: copy.sections.mechanisms })
  const cite = within(area).getByRole('button', { name: copy.evidence.cite(2) })
  await userEvent.click(cite)
  expect(screen.getByRole('heading', { name: copy.evidence.title(2) })).toHaveFocus()
  expect(screen.getByRole('blockquote')).toHaveAttribute('lang', 'en')
  expect(screen.getByRole('blockquote')).toHaveTextContent('Sample filing: a large share')
  expect(
    screen.getAllByRole('button', { name: copy.evidence.cite(2), pressed: true }),
  ).toHaveLength(2)
  await userEvent.keyboard('{Escape}')
  expect(cite).toHaveFocus()
  expect(cite).toHaveAttribute('aria-pressed', 'false')
})

it('chuyển tab và chọn mục bằng bàn phím', async () => {
  show()
  const contents = await screen.findByRole('tab', { name: copy.tools.contents })
  contents.focus()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  expect(await screen.findByText(copy.info.event)).toBeVisible()
  expect(screen.getByText(copy.info.matched(7, 9))).toBeVisible()
  await userEvent.keyboard('{ArrowRight}')
  const target = button(copy.sections.watchlist)
  target.focus()
  await userEvent.keyboard('{Enter}')
  expect(screen.getByRole('heading', { name: copy.sections.watchlist })).toHaveFocus()
  expect(target).toHaveAttribute('aria-current', 'location')
})

it('mở nhiều đường đi, xem đủ bảy công ty và thu gọn', async () => {
  show()
  const group = await screen.findByRole('region', { name: copy.sections.adverse })
  const companies = within(group).getByRole('table', { name: copy.exposure.companies })
  expect(within(companies).getAllByRole('row')).toHaveLength(6)
  fireEvent.click(button(copy.exposure.showAll(7)))
  expect(within(companies).getAllByRole('row')).toHaveLength(8)
  for (const name of ['A', 'B'])
    fireEvent.click(button(new RegExp(copy.path.show + '.*Công ty ' + name + '$')))
  expect(within(companies).getAllByText('Thuế bổ sung')).toHaveLength(2)
  expect(within(companies).getAllByRole('button', { name: copy.evidence.cite(1) })).toHaveLength(2)
  fireEvent.click(button(copy.exposure.showLess))
  expect(within(companies).queryByText('Công ty G')).toBeNull()
})

it('màn hẹp chỉ có một khối thông tin, Sheet trả focus về câu hoặc tới mục đã chọn', async () => {
  show('a-demo-1', false)
  await screen.findByText(copy.info.event)
  expect(screen.queryByRole('tablist')).toBeNull()
  const cite = screen.getAllByRole('button', { name: copy.evidence.cite(1) })[0]
  await userEvent.click(cite)
  expect(screen.getByRole('dialog', { name: copy.tools.evidence })).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(cite).toHaveFocus())
  await userEvent.click(button(copy.tools.contents))
  await userEvent.click(button(copy.sections.info))
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: copy.sections.info })).toHaveFocus(),
  )
})

it('chọn bằng chứng từ danh sách rồi về đúng dòng, không hiện nút về câu', async () => {
  show()
  await userEvent.click(await screen.findByRole('tab', { name: copy.tools.evidence }))
  const first = within(screen.getByRole('tabpanel')).getAllByRole('button')[0]
  await userEvent.click(first)
  expect(screen.getByRole('heading', { name: copy.evidence.title(1) })).toHaveFocus()
  expect(screen.queryByText(copy.evidence.return)).toBeNull()
  await userEvent.click(button(copy.evidence.all))
  expect(within(screen.getByRole('tabpanel')).getAllByRole('button')[0]).toHaveFocus()
})

it('đóng danh sách bằng chứng trên màn hẹp trả focus về thanh công cụ', async () => {
  show('a-demo-1', false)
  const opener = await screen.findByRole('button', { name: copy.tools.evidence })
  await userEvent.click(opener)
  expect(screen.getByRole('dialog', { name: copy.tools.evidence })).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(opener).toHaveFocus())
})

it.each(['a-demo-3', 'a-demo-4', 'a-demo-5', 'a-demo-6', 'sys-h-1'])(
  'ghi thời điểm khóa của %s',
  async (id) => {
    const item = await api.getAnalysis(id)
    if (item.status !== 'COMPLETED') throw Error(id)
    show(id)
    expect(await screen.findByRole('heading', { name: item.title })).toBeVisible()
    expect(screen.getByText(copy.lockedAt(fullDateTime(item.completedAt)))).toBeVisible()
    if (item.scoring?.state === 'SCORED')
      expect(
        screen.getByText(
          overview.scored(item.scoring.directionalHits, item.scoring.evaluatedCount),
        ),
      ).toBeVisible()
  },
)
it('lãi suất có cảnh báo trên Tóm tắt và ghi rõ khi thiếu sự kiện tương tự', async () => {
  show('a-demo-3')
  const warning = await screen.findByText(copy.lowConfidence)
  const summary = screen.getByRole('region', { name: copy.sections.summary })
  expect(warning.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.getByText(copy.similar.empty)).toBeVisible()
})
it('họ Khác thay ba mục trong bài, bỏ cả ba khỏi Mục lục', async () => {
  show('a-demo-6')
  expect(await screen.findByText(copy.noModel)).toBeVisible()
  expect(screen.getByText(overview.unscored)).toBeVisible()
  expect(screen.queryAllByRole('table')).toHaveLength(0)
  for (const name of [copy.sections.mechanisms, copy.sections.adverse, copy.sections.beneficial])
    expect(screen.queryByText(name)).toBeNull()
  expect(within(screen.getByRole('navigation')).getAllByRole('button')).toHaveLength(5)
})
it('văn bản dán không gắn link cho nguồn bài hay bằng chứng từ bài', async () => {
  show('a-demo-5')
  const header = await screen.findByRole('banner')
  expect(header).toHaveTextContent(overview.pasted)
  expect(within(header).queryByRole('link')).toBeNull()
  const summary = screen.getByRole('region', { name: copy.sections.summary })
  await userEvent.click(within(summary).getByRole('button', { name: copy.evidence.cite(1) }))
  const panel = within(screen.getByRole('tabpanel'))
  expect(panel.getByText(copy.evidence.noLink)).toBeVisible()
  expect(panel.queryByRole('link')).toBeNull()
})
it('thử lại link lỗi hiện thông báo và mở khóa nút khi gửi thất bại', async () => {
  localStorage.setItem('bfn.mock.fail', 'submit')
  show('a-demo-2')
  const retry = await screen.findByRole('button', { name: copy.failure.retryLink })
  await userEvent.click(retry)
  expect(await screen.findByRole('alert')).toHaveTextContent(overview.errors.server)
  expect(retry).toBeEnabled()
})
it('đã hết lượt thì khóa thử lại và hiện giờ cấp lượt theo máy', async () => {
  const quota = await getQuota()
  for (let i = quota.used; i < quota.limit; i++)
    await submitAnalysis({ type: 'URL', url: 'https://example.com/trade-' + i })
  show('a-demo-2')
  expect(await screen.findByText(overview.exhausted(localTime(quota.resetsAt)))).toBeVisible()
  expect(button(copy.failure.retryLink)).toBeDisabled()
})

it('khi chưa biết hạn mức vẫn cho gửi và hiện lỗi hết lượt từ máy chủ', async () => {
  const quota = await getQuota()
  for (let i = quota.used; i < quota.limit; i++)
    await submitAnalysis({ type: 'URL', url: 'https://example.com/trade-' + i })
  localStorage.setItem('bfn.mock.fail', 'quota')
  show('a-demo-2')
  const retry = await screen.findByRole('button', { name: copy.failure.retryLink })
  expect(retry).toBeEnabled()
  await userEvent.click(retry)
  expect(await screen.findByRole('alert')).toHaveTextContent(overview.errors.quotaUnknown)
})
