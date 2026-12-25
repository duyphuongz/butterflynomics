import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { analysisPath, analysisScenarioPath } from '@/config/appConfig'
import { mapContent } from '@/features/workspace/mapContent'
import { scenarioContent } from '@/features/workspace/scenarioContent'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockFetch, handleMockRequest } from '@/mocks/mockApi'
import { unavailable } from '@/mocks/responses'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import type { ScenarioRequest } from '@/types/scenario.types'
import { ScenarioPage } from './ScenarioPage'

const copy = scenarioContent.vi
const map = mapContent.vi

type Held = {
  body: ScenarioRequest
  answer: () => Promise<void>
  refuse: () => Promise<void>
}
/** Mọi lượt POST giả định. Khi `hold` bật thì mỗi lượt chờ tới khi test trả lời. */
let posts: ScenarioRequest[] = []
let held: Held[] = []
let hold = false
let urls: string[] = []

beforeEach(async () => {
  posts = []
  held = []
  urls = []
  hold = false
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      urls.push(url)
      if (!url.endsWith('/scenarios')) return handleMockFetch(url, init)
      const body = JSON.parse(init.body as string) as ScenarioRequest
      posts.push(body)
      if (!hold) return handleMockFetch(url, init)
      return new Promise<Response>((resolve) => {
        const settle = async (result: Response) => {
          await act(async () => {
            resolve(result)
            await new Promise((done) => setTimeout(done))
          })
        }
        held.push({
          body,
          answer: async () => settle(await handleMockFetch(url, init)),
          refuse: () => settle(unavailable()),
        })
      })
    }),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  clearTokens()
})

const show = (id = 'a-demo-1') =>
  render(
    <MemoryRouter>
      <TooltipProvider>
        <ScenarioPage id={id} />
      </TooltipProvider>
    </MemoryRouter>,
  )
const ready = () => screen.findByRole('heading', { name: copy.controls })
const input = () => screen.getByRole('textbox', { name: copy.magnitude })
const type = (value: string) => fireEvent.change(input(), { target: { value } })
const box = (name: string) => screen.getByRole('checkbox', { name })
const reset = () => screen.getByRole('button', { name: copy.reset })
const status = () => screen.getByRole('status')
const line = (name: string) =>
  screen.getByRole('rowheader', { name: new RegExp(`^${name}`) }).closest('tr')!
const score = (name: string) => within(line(name)).getAllByRole('cell').at(-1)!.textContent
const names = () => screen.getAllByRole('rowheader').map((cell) => cell.firstChild!.textContent)
const rest = () => act(() => new Promise<void>((done) => setTimeout(done, 450)))
const waitHeld = (count: number) => waitFor(() => expect(held).toHaveLength(count))

it('mở trang: đầu trang, thanh chuyển trang, dòng giả định, bản gốc và chưa gọi API', async () => {
  show()
  await ready()
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(screen.getByText(/Đã khóa lúc/)).toBeInTheDocument()
  expect(
    screen.getByText('Đây là giả định. Không thuộc bản phân tích đã khóa và không được chấm điểm.'),
  ).toHaveAttribute('role', 'note')
  const nav = screen.getByRole('navigation', { name: map.navigation })
  expect(within(nav).getByRole('link', { name: map.scenario })).toHaveAttribute(
    'href',
    analysisScenarioPath('a-demo-1'),
  )
  expect(within(nav).getByRole('link', { name: map.scenario })).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(document.title).toMatch(/^Giả định · .+ · Butterflynomics$/)
  expect(score('Công ty A')).toBe('1.00')
  expect(status()).toHaveTextContent(copy.original)
  expect(reset()).toBeDisabled()
  expect(screen.getByText(copy.magnitudeHint)).toBeInTheDocument()
  expect(screen.getByText(copy.base('25%'))).toBeInTheDocument()
  await rest()
  expect(posts).toEqual([])
})

it('chỉnh mức độ: chờ rồi tính, đặt lại thì về đúng bản gốc', async () => {
  show()
  await ready()
  type('60')
  expect(status()).toHaveTextContent(copy.computing)
  expect(posts).toEqual([])
  await waitFor(() => expect(score('Công ty A')).toBe('2.40'))
  expect(status()).toHaveTextContent(copy.updated)
  expect(posts).toEqual([
    { magnitude: 60, targetIds: ['target-1', 'target-2'], exemptIndustryIds: [] },
  ])
  await userEvent.click(reset())
  expect(score('Công ty A')).toBe('1.00')
  expect(input()).toHaveValue('25')
  expect(reset()).toBeDisabled()
  expect(screen.getByRole('heading', { name: copy.controls })).toHaveFocus()
  await rest()
  expect(posts).toHaveLength(1)
})

it('mũi tên trên thanh trượt: nhiều lần liền nhau chỉ gọi một lượt, với giá trị cuối', async () => {
  show()
  await ready()
  const slider = screen.getByRole('slider', { name: copy.magnitude })
  act(() => slider.focus())
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
  expect(input()).toHaveValue('28')
  expect(slider).toHaveAttribute('aria-valuetext', '28%')
  await waitFor(() => expect(posts.map((p) => p.magnitude)).toEqual([28]))
})

it('phản hồi về sai thứ tự: chỉ nhận kết quả của lần chỉnh cuối', async () => {
  hold = true
  show()
  await ready()
  type('50')
  await waitHeld(1)
  type('60')
  await waitHeld(2)
  await held[1].answer()
  expect(score('Công ty A')).toBe('2.40')
  await held[0].answer()
  expect(score('Công ty A')).toBe('2.40')
  expect(status()).not.toHaveTextContent(copy.computing)
})

it('bấm đặt lại lúc đang tính: phản hồi về sau bị bỏ', async () => {
  hold = true
  show()
  await ready()
  type('60')
  await waitHeld(1)
  await userEvent.click(reset())
  await held[0].answer()
  expect(score('Công ty A')).toBe('1.00')
  expect(status()).toHaveTextContent(copy.original)
})

it('đang tính và khi lỗi đều giữ bảng cũ, "Thử lại" tính lại lựa chọn hiện tại', async () => {
  hold = true
  show()
  await ready()
  type('60')
  await waitHeld(1)
  await held[0].answer()
  type('50')
  await waitHeld(2)
  expect(status()).toHaveTextContent(copy.computing)
  expect(score('Công ty A')).toBe('2.40')
  await held[1].refuse()
  expect(score('Công ty A')).toBe('2.40')
  expect(status()).toHaveTextContent(copy.failed)
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  await waitHeld(3)
  expect(held[2].body.magnitude).toBe(50)
  await held[2].answer()
  expect(score('Công ty A')).toBe('2.00')
  expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull()
})

it('ô mức độ chưa hợp lệ: báo tại ô, không gọi API, vẫn đặt lại được', async () => {
  show()
  await ready()
  for (const [value, message] of [
    ['', copy.errors.empty],
    ['abc', copy.errors.notNumber],
    ['101', copy.errors.range(0, 100)],
  ]) {
    type(value)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(input()).toHaveAccessibleDescription(expect.stringContaining(message))
  }
  // Đổi ô khác lúc mức độ còn sai cũng không gửi mức cũ.
  await userEvent.click(box('Lắp ráp thiết bị điện tử'))
  await rest()
  expect(posts).toEqual([])
  expect(status()).toHaveTextContent(copy.invalid)
  expect(reset()).toBeEnabled()
  await userEvent.click(reset())
  expect(screen.queryByRole('alert')).toBeNull()
  expect(box('Lắp ráp thiết bị điện tử')).not.toBeChecked()
})

it('luôn giữ ít nhất một đối tượng và nói rõ lý do', async () => {
  show()
  await ready()
  await userEvent.click(box('Trung Quốc'))
  const last = box('Linh kiện điện tử')
  expect(last).toHaveAttribute('aria-disabled', 'true')
  expect(last).toHaveAccessibleDescription(copy.lastTarget)
  act(() => last.focus())
  await userEvent.keyboard(' ')
  await userEvent.click(last)
  expect(last).toBeChecked()
  await waitFor(() => expect(posts.map((p) => p.targetIds)).toEqual([['target-2']]))
})

it('Space miễn trừ ngành: ngành xuống cuối, ghi không còn bị ảnh hưởng', async () => {
  show()
  await ready()
  const industry = 'Lắp ráp thiết bị điện tử'
  expect(names().indexOf(industry)).toBeLessThan(names().indexOf('Thiết bị mạng'))
  act(() => box(industry).focus())
  await userEvent.keyboard(' ')
  await waitFor(() => expect(score(industry)).toBe('0.00'))
  expect(names().indexOf(industry)).toBeGreaterThan(names().indexOf('Thiết bị mạng'))
  expect(within(line(industry)).getAllByText(copy.unaffected).length).toBeGreaterThan(0)
  expect(within(line(industry)).getByText(copy.unranked)).toBeInTheDocument()
  expect(within(line('Thiết bị mạng')).getAllByText(copy.up(1)).length).toBeGreaterThan(0)
  expect(score('Thiết bị mạng')).toBe('0.55')
})

it('bài không nêu mức độ và chỉ có một đối tượng', async () => {
  show('a-demo-3')
  await ready()
  expect(screen.getByText(copy.noMagnitude)).toBeInTheDocument()
  expect(screen.queryByRole('slider')).toBeNull()
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.getByText(copy.singleTarget, { exact: false })).toHaveTextContent(
    'Lãi suất điều hành',
  )
  expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  await userEvent.click(screen.getByRole('checkbox'))
  await waitFor(() => expect(posts[0]).toMatchObject({ magnitude: null }))
  await waitFor(() => expect(score('Bất động sản cho thuê')).toBe('0.00'))
})

it.each([
  ['a-demo-6', map.unavailable],
  ['a-demo-2', map.failed],
])('%s không có thanh chuyển trang, giải thích và link về báo cáo', async (id, message) => {
  show(id)
  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: map.toReport })).toHaveAttribute('href', analysisPath(id))
  expect(screen.queryByRole('navigation', { name: map.navigation })).toBeNull()
  expect(urls.filter((url) => url.includes('scenario'))).toEqual([])
})

it('bài đang chạy', async () => {
  const login = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  const submitted = handleMockRequest('/api/me/analyses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${(await login.json()).data.accessToken}` },
    body: JSON.stringify({ type: 'URL', url: 'https://example.com/tariff-news' }),
  })
  show((await submitted.json()).data.id)
  expect(await screen.findByText(copy.pending)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: map.toReport })).toBeInTheDocument()
})

it('không tìm thấy', async () => {
  show('khong-co')
  expect(await screen.findByText('Không tìm thấy phân tích này')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: map.toReport })).toHaveAttribute(
    'href',
    analysisPath('khong-co'),
  )
})

it('không tải được tùy chọn: báo lỗi, thử lại và link về báo cáo', async () => {
  localStorage.setItem('bfn.mock.fail', 'scenario-options')
  show()
  expect(await screen.findByRole('heading', { name: copy.error })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: map.toReport })).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  expect(await ready()).toBeInTheDocument()
})
