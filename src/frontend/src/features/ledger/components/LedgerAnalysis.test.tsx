import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { signIn, signOut } from '@/features/auth/session/sessionStore'
import { billingContent } from '@/features/billing/content'
import { ledgerContent } from '@/features/ledger/content'
import { workspaceContent } from '@/features/workspace/content'
import { setLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { routes } from '@/routes/AppRoutes'

// Phiên, route và backend giả đều là bản thật; chỉ thay fetch.
const t = ledgerContent.vi
const { analysis: copy } = workspaceContent.vi.workspace
const mockFetch = vi.fn(async (path: string, init: RequestInit) => handleMockRequest(path, init))

beforeAll(async () => {
  await Promise.all([
    import('@/pages/Ledger'),
    import('@/pages/LedgerAnalysis'),
    import('@/pages/Workspace'),
    import('@/pages/WorkspaceOverview'),
    import('@/pages/WorkspaceAnalysis'),
  ])
})
beforeEach(() => {
  signOut()
  vi.stubGlobal('fetch', mockFetch)
})
afterEach(() => {
  signOut()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  mockFetch.mockClear()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  const at = () => router.state.location.pathname + router.state.location.search
  return { router, at }
}
const signedIn = () => signIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password, false)
const scoreCard = async () =>
  (await screen.findByRole('heading', { level: 2, name: t.score.title })).closest<HTMLElement>(
    '[data-slot=card]',
  )!

it('khách: kết quả chấm đứng trên báo cáo đã khóa, đủ cột và câu khoảng đo', async () => {
  open('/ledger/ledger-sample-1')
  const card = within(await scoreCard())
  expect(
    card.getByText('6 trong 10 công ty đúng chiều dự kiến. Cách đơn giản: 5 trong 10.'),
  ).toBeInTheDocument()
  const table = card.getByRole('table', { name: t.score.table })
  expect(within(table).getAllByRole('rowheader')).toHaveLength(10)
  expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
  expect(within(table).getAllByText(t.score.hit)).toHaveLength(6)
  expect(within(table).getAllByText(t.score.miss)).toHaveLength(4)
  expect(within(table).getAllByText(/^[+−]\d\.\d\d%$/)).toHaveLength(10)
  expect(within(table).getAllByRole('rowheader')[0]).toHaveTextContent('Công ty A CTYA')
  expect(card.getByText(t.score.window(1, 3))).toBeInTheDocument()
  const steps = within(card.getByRole('list', { name: t.score.timeline })).getAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual([
    'Công bố29/10/2026',
    expect.stringMatching(/^Khóa\d\d:05, \d\d\/10\/2026$/),
    'Chấm05/11/2026',
  ])
  // Đúng một h1 là tiêu đề bài; các mục của báo cáo vẫn đủ.
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sự kiện mẫu 1:')
  expect(screen.getByRole('heading', { level: 2, name: copy.sections.adverse })).toBeInTheDocument()
  expect(document.title).toBe('Sự kiện mẫu 1: thuế bổ sung với linh kiện · Butterflynomics')
  act(() => setLanguage('en'))
  expect(document.title).toBe('Sự kiện mẫu 1: thuế bổ sung với linh kiện · Butterflynomics')
  expect(screen.getByRole('heading', { level: 2, name: 'Scoring result' })).toBeInTheDocument()
  // Gửi công khai, không kèm token.
  expect(
    mockFetch.mock.calls.every(([, init]) => !new Headers(init.headers).has('Authorization')),
  ).toBe(true)
})

it('từ danh sách vào bài rồi quay lại giữ bộ lọc; rời trang thì trả lại tiêu đề', async () => {
  const { router, at } = open('/ledger?status=SCORED&family=TRADE')
  const before = document.title
  const [link] = await screen.findAllByRole('link', { name: /^Sự kiện mẫu 1:/ })
  expect(link).toHaveAttribute('href', '/ledger/ledger-sample-1?status=SCORED&family=TRADE')
  await userEvent.click(link)
  await scoreCard()
  const back = screen.getByRole('link', { name: t.detail.back })
  expect(back).toHaveAttribute('href', '/ledger?status=SCORED&family=TRADE')
  await userEvent.click(back)
  await screen.findAllByRole('link', { name: /^Sự kiện mẫu 1:/ })
  expect(at()).toBe('/ledger?status=SCORED&family=TRADE')
  expect(document.title).toBe(before)
  expect(router.state.location.pathname).toBe('/ledger')
})

it('khách bấm đăng nhập xong tới đúng bài đó trong workspace', async () => {
  const { at } = open('/ledger/ledger-sample-1')
  const link = await screen.findByRole('link', { name: t.detail.signIn })
  expect(link).toHaveAttribute('href', '/login?next=%2Fworkspace%2Fanalyses%2Fledger-sample-1')
  expect(screen.queryByRole('link', { name: t.detail.open })).toBeNull()
  await userEvent.click(link)
  await userEvent.type(await screen.findByLabelText('Email'), DEMO_ACCOUNT.email)
  await userEvent.type(screen.getByLabelText('Mật khẩu'), DEMO_ACCOUNT.password)
  await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }))
  await scoreCard()
  expect(at()).toBe('/workspace/analyses/ledger-sample-1')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sự kiện mẫu 1:')
})

it('đã đăng nhập: có link mở trong workspace', async () => {
  await signedIn()
  open('/ledger/ledger-sample-1')
  expect(await screen.findByRole('link', { name: t.detail.open })).toHaveAttribute(
    'href',
    '/workspace/analyses/ledger-sample-1',
  )
  expect(screen.queryByRole('link', { name: t.detail.signIn })).toBeNull()
})

it('không tính được cách đơn giản; hệ thống kém cách đơn giản vẫn hiện rõ', async () => {
  const { router } = open('/ledger/ledger-sample-2')
  expect(
    await screen.findByText(
      '5 trong 9 công ty đúng chiều dự kiến. Cách đơn giản: không tính được.',
    ),
  ).toBeInTheDocument()
  await act(() => router.navigate('/ledger/ledger-sample-5'))
  expect(
    await screen.findByText('5 trong 10 công ty đúng chiều dự kiến. Cách đơn giản: 6 trong 10.'),
  ).toBeInTheDocument()
})

it.each([
  ['16', 'Chờ chấm, dự kiến 28/12/2026.'],
  ['21', `Không tính: ${t.reasons.LOCKED_LATE}.`],
  ['22', `Không tính: ${t.reasons.ANNOUNCED_DATE_MISSING}.`],
  ['23', `Không tính: ${t.reasons.PRICE_DATA_MISSING}.`],
  ['24', `Không tính: ${t.reasons.TOO_FEW_COMPANIES}.`],
])('bài %s chưa có điểm: %s', async (n, text) => {
  open(`/ledger/ledger-sample-${n}`)
  const card = within(await scoreCard())
  expect(card.getByText(text)).toBeInTheDocument()
  expect(card.queryByRole('table')).toBeNull()
  if (n === '22') expect(card.getByText(t.unknown)).toBeInTheDocument()
})

it('bài riêng tư và mã lạ cùng một thông báo không tìm thấy', async () => {
  const { router } = open('/ledger/a-demo-5')
  const message = async () => {
    await screen.findByRole('heading', { level: 1, name: t.detail.notFoundTitle })
    return document.querySelector('main')!.textContent
  }
  const own = await message()
  expect(own).toContain(t.detail.notFoundBody)
  expect(screen.queryByRole('link', { name: t.detail.signIn })).toBeNull()
  await act(() => router.navigate('/ledger/khong-co'))
  expect(await message()).toBe(own)
  expect(document.title).toBe(`${t.detail.notFoundTitle} · Butterflynomics`)
})

it('lỗi tải thì có "Thử lại"', async () => {
  localStorage.setItem('bfn.mock.fail', 'report')
  open('/ledger/ledger-sample-1')
  expect(
    await screen.findByRole('heading', { level: 1, name: t.detail.loadFailed }),
  ).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  await scoreCard()
})

it('máy chủ chưa trả score: vẫn hiện số ở scoring, không bảng, không đoán cách đơn giản', async () => {
  mockFetch.mockImplementationOnce(async (path, init) => {
    const body = await handleMockRequest(path, init).json()
    delete body.data.score
    return new Response(JSON.stringify(body), { status: 200 })
  })
  open('/ledger/ledger-sample-1')
  const card = within(await scoreCard())
  expect(card.getByText('6 trong 10 công ty đúng chiều dự kiến.')).toBeInTheDocument()
  expect(card.queryByRole('table')).toBeNull()
  expect(card.queryByText(/Cách đơn giản/)).toBeNull()
})

it('trang đọc phân tích: chỉ bài đã chấm mới có khối Kết quả chấm', async () => {
  await signedIn()
  const { router } = open('/workspace/analyses/a-demo-4')
  const card = within(await scoreCard())
  expect(
    card.getByText('6 trong 10 công ty đúng chiều dự kiến. Cách đơn giản: 5 trong 10.'),
  ).toBeInTheDocument()
  expect(card.getAllByRole('rowheader')).toHaveLength(10)
  await act(() => router.navigate('/workspace/analyses/a-demo-1'))
  await screen.findByRole('heading', { level: 1, name: /additional tariffs/ })
  expect(screen.queryByRole('heading', { name: t.score.title })).toBeNull()
})

it('dải không trừ lượt nằm sau thanh chuyển trang', async () => {
  await signedIn()
  const { router } = open('/workspace/analyses/a-demo-4')
  await act(() => router.navigate('/workspace/analyses/a-demo-4', { state: { reused: true } }))
  const notice = await screen.findByText(billingContent.vi.reused)
  const nav = await screen.findByRole('navigation', { name: /các phần của phân tích/i })
  expect(nav.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

it('Tổng quan ghi đúng chiều dự kiến và chú thích đúng khoảng đo', async () => {
  await signedIn()
  open('/workspace')
  const card = (await screen.findByText(workspaceContent.vi.workspace.overview.ledger)).closest(
    '[data-slot=card]',
  ) as HTMLElement
  const items = await within(card).findAllByRole('listitem')
  expect(items[0]).toHaveTextContent('6/10 công ty đúng chiều dự kiến')
  expect(items[0]).toHaveTextContent('Đo từ 1 phiên trước tới 3 phiên sau ngày công bố.')
  expect(card).not.toHaveTextContent('ngày giao dịch')
})
