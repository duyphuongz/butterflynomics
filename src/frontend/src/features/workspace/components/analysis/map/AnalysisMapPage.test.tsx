import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { analysisMapPath, analysisPath } from '@/config/appConfig'
import { workspace } from '@/features/workspace/content'
import { mapContent } from '@/features/workspace/mapContent'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { AnalysisMapPage } from './AnalysisMapPage'
import { MapView } from './MapView'
import { testReport } from './testReport'

const copy = mapContent.vi
const analysis = workspace.analysis

/** Đổi được bề rộng màn: 1440 mặc định, truyền số nhỏ hơn để thử Sheet và danh sách. */
function screenWidth(width: number) {
  const query = window.matchMedia('(min-width: 1280px)')
  vi.stubGlobal('matchMedia', (media: string) => ({
    ...query,
    matches: width >= Number(media.match(/\d+/)?.[0]),
  }))
}

beforeEach(async () => {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => handleMockRequest(url, init)),
  )
  // jsdom không đo được bố cục: báo cho sơ đồ bề rộng khung ở màn 1440.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
      }
      observe() {
        this.callback([{ contentRect: { width: 812 } } as ResizeObserverEntry], this as never)
      }
      unobserve() {}
      disconnect() {}
    },
  )
  screenWidth(1440)
})
afterEach(() => {
  vi.unstubAllGlobals()
  clearTokens()
})

const wrap = (children: React.ReactNode, state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
      <TooltipProvider>{children}</TooltipProvider>
    </MemoryRouter>,
  )
const show = (id = 'a-demo-1', state?: unknown) => wrap(<AnalysisMapPage id={id} />, state)
/** Chờ tải xong và sơ đồ đã đo được khung. */
const ready = () => screen.findByRole('button', { name: /^Công ty A/ })
const node = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const button = (name: string) => screen.getByRole('button', { name })
const edge = (container: HTMLElement, from: string, to: string) =>
  [...container.querySelectorAll('[data-edge]')].find((path) => {
    const [a, b] = JSON.parse(path.getAttribute('data-edge')!)
    return a === from && b === to
  })!
const panel = () => screen.getByRole('complementary', { name: copy.details })

it('đầu trang giống trang báo cáo, thanh chuyển trang và sơ đồ có tên cột', async () => {
  show('a-demo-4')
  await ready()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/export controls/)
  expect(screen.getByRole('link', { name: analysis.back })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: copy.toReport })).toBeNull()
  expect(screen.getByText(/Đã khóa lúc/)).toBeInTheDocument()
  const nav = screen.getByRole('navigation', { name: copy.navigation })
  expect(within(nav).getByRole('link', { name: copy.report })).toHaveAttribute(
    'href',
    analysisPath('a-demo-4'),
  )
  expect(within(nav).getByRole('link', { name: copy.map })).toHaveAttribute(
    'href',
    analysisMapPath('a-demo-4'),
  )
  expect(within(nav).getByRole('link', { name: copy.map })).toHaveAttribute('aria-current', 'page')
  for (const column of copy.columns) expect(screen.getAllByText(column).length).toBeGreaterThan(0)
})

it('đi từ trang báo cáo thì giữ thanh chuyển trang trong lúc tải', async () => {
  show('a-demo-4', { ranked: true })
  expect(screen.getByRole('navigation', { name: copy.navigation })).toBeInTheDocument()
  expect(document.querySelector('[aria-busy=true]')).toBeInTheDocument()
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/export controls/)
})

it('chọn nút: giải thích, từng chặng, bằng chứng rồi Esc trả focus', async () => {
  const user = userEvent.setup()
  show()
  await ready()
  const picked = node('Công ty B')
  await user.click(picked)
  expect(picked).toHaveAttribute('aria-pressed', 'true')
  expect(node('Công ty C')).toHaveAttribute('data-dim')
  expect(node('Thuế bổ sung')).not.toHaveAttribute('data-dim')
  expect(within(panel()).getByText(/Công ty B cần nhiều quý/)).toBeInTheDocument()
  expect(within(panel()).getAllByRole('listitem')).toHaveLength(2)
  const cite = within(panel()).getAllByRole('button', { name: /Xem bằng chứng/ })[0]
  await user.click(cite)
  expect(within(panel()).getByRole('heading', { name: /Bằng chứng/ })).toHaveFocus()
  await user.click(within(panel()).getByRole('button', { name: copy.backToPath }))
  expect(cite).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(picked).toHaveFocus()
  expect(picked).toHaveAttribute('aria-pressed', 'false')
  expect(within(panel()).getByText(copy.hint)).toBeInTheDocument()
  expect(node('Công ty C')).not.toHaveAttribute('data-dim')
})

it('chọn chính sách thì không làm mờ sơ đồ', async () => {
  show()
  await ready()
  fireEvent.click(node('Thuế bổ sung'))
  expect(document.querySelector('[data-dim]')).toBeNull()
  expect(within(panel()).getAllByRole('listitem')).toHaveLength(1)
})

it('bấm đường nối: tên chặng, hai đầu nổi bật, mọi bằng chứng, Esc về nút đầu đến', async () => {
  const user = userEvent.setup()
  const { container } = show()
  await ready()
  const line = edge(container, 'Công ty A', 'Công ty E')
  expect(line).not.toHaveAttribute('tabindex')
  fireEvent.click(line)
  expect(
    within(panel()).getByRole('heading', { name: 'Công ty A → Công ty E · Nguồn doanh thu' }),
  ).toBeInTheDocument()
  expect(within(panel()).getAllByRole('heading', { name: /Bằng chứng/ })).toHaveLength(1)
  expect(node('Công ty A')).not.toHaveAttribute('data-dim')
  expect(node('Công ty E')).not.toHaveAttribute('data-dim')
  expect(node('Công ty B')).toHaveAttribute('data-dim')
  await user.keyboard('{Escape}')
  expect(node('Công ty E')).toHaveFocus()
})

it('đường nối có nhiều trích dẫn hiện đủ từng đoạn', async () => {
  const report = await testReport('a-demo-1')
  // Cùng một chặng được hai đối tượng dẫn bằng hai đoạn trích khác nhau.
  report.ranking!.adverse[1].path[0].citationId = report.citations[2].id
  const { container } = wrap(<MapView report={report} />)
  fireEvent.click(edge(container, 'Thuế bổ sung', 'Linh kiện điện tử từ Trung Quốc'))
  expect(within(panel()).getAllByRole('heading', { name: /Bằng chứng/ })).toHaveLength(2)
})

it('bộ lọc và cách xem là nhóm có aria-pressed; mất nút đang chọn thì bỏ chọn', async () => {
  const user = userEvent.setup()
  const { container } = show()
  await ready()
  const filters = screen.getByRole('group', { name: copy.filterLabel })
  expect(within(filters).getByRole('button', { name: copy.all })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await user.click(node('Công ty B'))
  await user.click(button(copy.adverse))
  expect(node('Công ty B')).toHaveAttribute('aria-pressed', 'true')
  await user.click(button(copy.beneficial))
  expect(button(copy.beneficial)).toHaveFocus()
  expect(button(copy.beneficial)).toHaveAttribute('aria-pressed', 'true')
  expect(within(panel()).getByText(copy.hint)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Công ty B/ })).toBeNull()

  await user.click(button(copy.all))
  fireEvent.click(edge(container, 'Công ty A', 'Công ty E'))
  await user.click(button(copy.beneficial))
  expect(within(panel()).getByText(copy.hint)).toBeInTheDocument()

  const views = screen.getByRole('group', { name: copy.viewLabel })
  await user.click(within(views).getByRole('button', { name: copy.list }))
  expect(within(views).getByRole('button', { name: copy.list })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(container.querySelector('[data-edge]')).toBeNull()
})

it('nhóm không có đối tượng nào thì nói rõ thay vì khung trống', async () => {
  const user = userEvent.setup()
  show('a-demo-3')
  await ready()
  await user.click(button(copy.beneficial))
  expect(screen.getByText(analysis.exposure.empty)).toBeInTheDocument()
})

it('danh sách dựng theo cây cha con, mỗi dòng ghi quan hệ với cha', async () => {
  const user = userEvent.setup()
  show('a-demo-4')
  await ready()
  await user.click(button(copy.list))
  const list = screen.getByRole('group', { name: copy.listLabel })
  const parent = within(list)
    .getByRole('button', { name: /^Công ty A/ })
    .closest('li')!
  for (const name of ['D', 'E', 'F', 'G'])
    expect(
      within(parent).getByRole('button', { name: new RegExp(`^Công ty ${name}`) }),
    ).toHaveTextContent(analysis.relation.SUPPLIES)
  const sibling = within(list)
    .getByRole('button', { name: /^Thiết kế chip/ })
    .closest('li')!
  expect(within(sibling).getAllByRole('button')).toHaveLength(1)
})

it('dưới 768px chỉ có danh sách; chọn nút mở Sheet, Esc đóng và trả focus', async () => {
  const user = userEvent.setup()
  screenWidth(375)
  show()
  await ready()
  expect(screen.queryByRole('group', { name: copy.viewLabel })).toBeNull()
  expect(screen.queryByRole('complementary')).toBeNull()
  const picked = node('Công ty A')
  await user.click(picked)
  const sheet = screen.getByRole('dialog', { name: 'Công ty A' })
  expect(within(sheet).getByText(/Công ty A nhập phần lớn/)).toBeInTheDocument()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(picked).toHaveFocus()
  expect(picked).toHaveAttribute('aria-pressed', 'false')
})

it('từ 768px đến dưới 1280px: sơ đồ, bảng chi tiết nằm trong Sheet', async () => {
  screenWidth(1024)
  const { container } = show()
  await ready()
  expect(screen.queryByRole('complementary')).toBeNull()
  fireEvent.click(edge(container, 'Công ty A', 'Công ty E'))
  const sheet = await screen.findByRole('dialog', { name: /Công ty A → Công ty E/ })
  expect(within(sheet).getByRole('heading', { name: /Bằng chứng/ })).toBeInTheDocument()
})

it('họ Khác: câu giải thích, link về báo cáo, không có thanh chuyển trang', async () => {
  show('a-demo-6')
  expect(await screen.findByText(copy.unavailable)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: copy.toReport })).toHaveAttribute(
    'href',
    analysisPath('a-demo-6'),
  )
  expect(screen.queryByRole('navigation', { name: copy.navigation })).toBeNull()
})

it('bài lỗi và mã không tồn tại', async () => {
  const failed = show('a-demo-2')
  expect(await screen.findByText(copy.failed)).toBeInTheDocument()
  failed.unmount()
  show('khong-co')
  expect(await screen.findByRole('heading', { name: analysis.notFound.title })).toBeInTheDocument()
})

it('lỗi tải thì thử lại được', async () => {
  localStorage.setItem('bfn.mock.fail', 'report')
  show()
  expect(await screen.findByRole('heading', { name: copy.error })).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await act(async () => {
    fireEvent.click(button('Thử lại'))
  })
  expect(await screen.findByRole('group', { name: copy.filterLabel })).toBeInTheDocument()
})
