import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ledgerContent } from '@/features/ledger/content'
import { getLedger, getLedgerSummary } from '@/features/ledger/services/ledgerApi'
import { handleLedgerRequest, ledgerEntries, summarize } from '@/mocks/ledgerMock'
import { ApiError } from '@/services/api/errors'
import type { LedgerPage, LedgerSummary } from '@/types/ledger.types'
import { LedgerList } from './LedgerList'
import { LedgerSummaryPanel } from './LedgerSummaryPanel'

vi.mock('@/features/ledger/services/ledgerApi', () => ({
  getLedger: vi.fn(),
  getLedgerSummary: vi.fn(),
}))
const summaryRequest = vi.mocked(getLedgerSummary)
const pageRequest = vi.mocked(getLedger)
const t = ledgerContent.vi
const down = new ApiError(503, 'SERVICE_UNAVAILABLE', 'x')

/** Trang lấy từ chính backend giả, nên lọc và phân trang giống bản chạy thử. */
async function fromMock(params: URLSearchParams, cursor?: string): Promise<LedgerPage> {
  const url = new URL(`http://m/api/ledger?${params}`)
  url.searchParams.set('limit', '20')
  if (cursor) url.searchParams.set('cursor', cursor)
  return (await handleLedgerRequest('GET', url)!.json()).data
}

beforeEach(() => {
  summaryRequest.mockReset().mockResolvedValue(summarize(ledgerEntries))
  pageRequest.mockReset().mockImplementation(fromMock)
})

function open(element: React.ReactElement, path = '/ledger') {
  const router = createMemoryRouter([{ path: '/ledger', element }], { initialEntries: [path] })
  return { router, ...render(<RouterProvider router={router} />) }
}
const card = (title: string) =>
  screen.getByRole('heading', { level: 2, name: title }).closest<HTMLElement>('[data-slot=card]')!
const summaryCard = () => within(card(t.summaryTitle))

describe('tổng kết', () => {
  it('đủ sự kiện: phân số đi trước phần trăm, có biểu đồ và dạng bảng', async () => {
    const summary = summarize(ledgerEntries)
    open(<LedgerSummaryPanel />)
    const { system, baseline, events } = summary.comparison!
    expect(events).toBe(13)
    const scope = summaryCard()
    expect(await scope.findByText(`${system.hits}/${system.evaluated} · 59%`)).toBeInTheDocument()
    expect(scope.getByText(`${baseline.hits}/${baseline.evaluated} · 54%`)).toBeInTheDocument()
    expect(scope.getByText('So trên 13 trong 15 sự kiện')).toBeInTheDocument()
    expect(scope.getByText(t.random)).toBeInTheDocument()
    expect(scope.getByText(t.window)).toBeInTheDocument()
    expect(scope.getByText('15')).toBeInTheDocument()
    expect(scope.getByText('đã chấm · 5 chờ chấm · 4 không tính')).toBeInTheDocument()

    const chart = within(card(t.chart))
    expect(chart.getByText(t.half)).toBeInTheDocument()
    await userEvent.click(chart.getByRole('button', { name: t.table }))
    const rows = within(chart.getByRole('table', { name: t.chart })).getAllByRole('row')
    expect(rows).toHaveLength(summary.timeline.length + 1)
    const last = rows.at(-1)!
    expect(last).toHaveTextContent('22/12')
    expect(last).toHaveTextContent('13')
    expect(last).toHaveTextContent(`${system.hits}/${system.evaluated} · 59%`)
    await userEvent.click(chart.getByRole('button', { name: t.showChart }))
    expect(chart.queryByRole('table')).toBeNull()
  })

  it('dưới 10 sự kiện so được: chỉ phân số, câu chưa đủ kết luận, không biểu đồ', async () => {
    summaryRequest.mockResolvedValue(
      summarize(
        ledgerEntries.filter(
          (e) => e.scoring.state !== 'SCORED' || Number(e.analysisId.split('-')[2]) <= 4,
        ),
      ),
    )
    open(<LedgerSummaryPanel />)
    expect(
      await screen.findByText('Mới có 3 sự kiện so được, chưa đủ để kết luận.'),
    ).toBeInTheDocument()
    expect(screen.getByText('So trên 3 trong 4 sự kiện')).toBeInTheDocument()
    expect(card(t.summaryTitle)).not.toHaveTextContent('%')
    expect(screen.queryByRole('heading', { name: t.chart })).toBeNull()
  })

  it('đã chấm nhưng chưa so được: phân số của hệ thống, ô kia ghi chưa có dữ liệu', async () => {
    const summary: LedgerSummary = {
      ...summarize(ledgerEntries),
      scoredEvents: 2,
      system: { hits: 11, evaluated: 19 },
      comparison: null,
      timeline: [],
    }
    summaryRequest.mockResolvedValue(summary)
    open(<LedgerSummaryPanel />)
    expect(await screen.findByText('11/19')).toBeInTheDocument()
    expect(screen.getByText(t.noComparison)).toBeInTheDocument()
    expect(screen.getByText(t.companiesAcross(2))).toBeInTheDocument()
    expect(card(t.summaryTitle)).not.toHaveTextContent('%')
    expect(screen.queryByText(t.noResults)).toBeNull()
    expect(screen.queryByRole('heading', { name: t.chart })).toBeNull()
  })

  it('chưa chấm bài nào: chưa có kết quả, kèm ngày chấm gần nhất', async () => {
    summaryRequest.mockResolvedValue(
      summarize(ledgerEntries.filter((e) => e.scoring.state !== 'SCORED')),
    )
    open(<LedgerSummaryPanel />)
    expect(await screen.findByText(t.noResults)).toBeInTheDocument()
    expect(screen.getByText(`${t.next}: 28/12/2026`)).toBeInTheDocument()
  })

  it('đang tải có khung chờ, lỗi thì thử lại được', async () => {
    summaryRequest.mockRejectedValueOnce(down)
    open(<LedgerSummaryPanel />)
    expect(screen.getByRole('status')).toHaveTextContent(t.loading)
    await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByText(t.random)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

const table = () => screen.getByRole('table', { name: t.listTitle })
const rows = () => within(table()).getAllByRole('row').slice(1)
const trigger = (name: string) => screen.getByRole('combobox', { name })

async function choose(filter: string, option: string) {
  await userEvent.click(trigger(filter))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('danh sách', () => {
  it('cột kết quả có đủ ba trạng thái, dòng phụ và cách đơn giản', async () => {
    open(<LedgerList />)
    await screen.findByRole('table', { name: t.listTitle })
    await userEvent.click(screen.getByRole('button', { name: t.more }))
    await waitFor(() => expect(rows()).toHaveLength(24))
    const row = (n: number) =>
      within(
        within(table())
          .getByText(new RegExp(`^Sự kiện mẫu ${n}:`))
          .closest('tr')!,
      )
    const cells = (n: number) => row(n).getAllByRole('cell')

    expect(cells(1)[2]).toHaveTextContent('6/10')
    expect(cells(1)[3]).toHaveTextContent('5/10')
    expect(cells(2)[3]).toHaveTextContent(t.unavailable)
    expect(row(16).getByText('dự kiến 28/12')).toHaveClass('text-xs')
    expect(cells(16)[2]).toHaveTextContent('Chờ chấm')
    expect(cells(16)[3]).toHaveTextContent('—')
    expect(cells(16)[3].querySelector('.sr-only')).toHaveTextContent('Chưa chấm')
    expect(cells(21)[3].querySelector('.sr-only')).toHaveTextContent('Không tính')
    expect(row(21).getByText(t.reasons.LOCKED_LATE)).toHaveClass('text-xs')
    expect(cells(21)[2]).toHaveTextContent('Không tính')
    expect(cells(22)[0]).toHaveTextContent(t.unknown)
    // Khối dưới 768px mang đủ cùng thông tin.
    const block = within(
      screen
        .getByRole('list', { name: t.listTitle })
        .querySelector<HTMLElement>('[data-entry="ledger-sample-21"]')!,
    )
    for (const term of [t.announced, t.locked, t.system, t.baseline])
      expect(block.getByText(term, { selector: 'dt' })).toBeInTheDocument()
    expect(block.getByText(t.reasons.LOCKED_LATE)).toBeInTheDocument()
  })

  it('bộ lọc ghi vào URL, bỏ lọc trả focus về ô Trạng thái', async () => {
    const { router } = open(<LedgerList />)
    await screen.findByRole('table', { name: t.listTitle })
    expect(screen.getByText(t.filterNote)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: t.clear })).toBeNull()

    await userEvent.click(trigger(t.status))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Tất cả',
      'Đã chấm',
      'Chờ chấm',
      'Không tính',
    ])
    await userEvent.click(screen.getByRole('option', { name: 'Chờ chấm' }))
    await waitFor(() => expect(router.state.location.search).toBe('?status=PENDING'))
    await waitFor(() => expect(rows()).toHaveLength(5))

    await userEvent.click(screen.getByRole('button', { name: t.clear }))
    expect(router.state.location.search).toBe('')
    expect(trigger(t.status)).toHaveFocus()
    expect(trigger(t.status)).toHaveTextContent('Tất cả')
  })

  it('đọc bộ lọc từ URL; giá trị lạ là Tất cả', async () => {
    const first = open(<LedgerList />, '/ledger?status=PENDING&family=TRADE')
    await screen.findByRole('table', { name: t.listTitle })
    expect(trigger(t.status)).toHaveTextContent('Chờ chấm')
    expect(trigger(t.family)).toHaveTextContent(t.families.TRADE)
    expect(String(pageRequest.mock.calls[0][0])).toBe('status=PENDING&family=TRADE')
    first.unmount()

    pageRequest.mockClear()
    open(<LedgerList />, '/ledger?status=xx&family=toString')
    await screen.findByRole('table', { name: t.listTitle })
    expect(trigger(t.status)).toHaveTextContent('Tất cả')
    expect(trigger(t.family)).toHaveTextContent('Tất cả')
    expect(String(pageRequest.mock.calls[0][0])).toBe('')
    expect(screen.queryByRole('button', { name: t.clear })).toBeNull()
  })

  it('đổi bộ lọc nhanh: câu trả lời cũ về sau bị bỏ', async () => {
    const answers: Record<string, (page: LedgerPage) => void> = {}
    pageRequest.mockImplementation(
      (params) => new Promise<LedgerPage>((resolve) => (answers[String(params)] = resolve)),
    )
    open(<LedgerList />)
    await choose(t.status, 'Đã chấm')
    await choose(t.status, 'Chờ chấm')
    const page = async (query: string) => fromMock(new URLSearchParams(query))
    answers['status=PENDING'](await page('status=PENDING'))
    await waitFor(() => expect(rows()).toHaveLength(5))
    answers['status=SCORED'](await page('status=SCORED'))
    answers[''](await page(''))
    await new Promise((resolve) => setTimeout(resolve))
    expect(rows()).toHaveLength(5)
    expect(within(table()).getAllByText('Chờ chấm')).toHaveLength(5)
  })

  it('Xem thêm lỗi thì giữ dòng cũ; thử lại nối đủ, không lặp', async () => {
    open(<LedgerList />)
    await screen.findByRole('table', { name: t.listTitle })
    expect(rows()).toHaveLength(20)
    pageRequest.mockRejectedValueOnce(down)
    const more = screen.getByRole('button', { name: t.more })
    await userEvent.click(more)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(rows()).toHaveLength(20)
    expect(screen.queryByRole('button', { name: t.more })).toBeNull()
    // Nút đang giữ focus vừa biến mất: focus phải sang "Thử lại".
    expect(screen.getByRole('button', { name: 'Thử lại' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    await waitFor(() => expect(rows()).toHaveLength(24))
    expect(new Set(rows().map((row) => row.getAttribute('data-entry'))).size).toBe(24)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button', { name: t.more })).toBeNull()
  })

  it('bấm Xem thêm bằng bàn phím ở trang cuối: focus chuyển tới dòng mới đầu tiên', async () => {
    open(<LedgerList />)
    await screen.findByRole('table', { name: t.listTitle })
    screen.getByRole('button', { name: t.more }).focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(rows()).toHaveLength(24))
    await waitFor(() =>
      expect(document.activeElement).toHaveAttribute(
        'data-entry',
        rows()[20].getAttribute('data-entry')!,
      ),
    )
  })

  it('lỗi trang đầu thì thử lại được, không ảnh hưởng tổng kết', async () => {
    pageRequest.mockRejectedValueOnce(down)
    open(
      <>
        <LedgerSummaryPanel />
        <LedgerList />
      </>,
    )
    const list = within(card(t.listTitle))
    expect(await list.findByRole('alert')).toBeInTheDocument()
    expect(await summaryCard().findByText(t.random)).toBeInTheDocument()
    await userEvent.click(list.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByRole('table', { name: t.listTitle })).toBeInTheDocument()
  })

  it('sổ trống và lọc không ra là hai câu khác nhau', async () => {
    pageRequest.mockResolvedValue({ items: [], nextCursor: null })
    const first = open(<LedgerList />)
    expect(await screen.findByText(t.empty)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: t.clear })).toBeNull()
    first.unmount()

    const { router } = open(<LedgerList />, '/ledger?status=SCORED')
    const message = await screen.findByText(t.noMatches)
    await userEvent.click(within(message.parentElement!).getByRole('button', { name: t.clear }))
    expect(router.state.location.search).toBe('')
  })

  it('tiếng Anh', async () => {
    document.documentElement.lang = 'en'
    open(<LedgerList />)
    const en = ledgerContent.en
    expect(await screen.findByRole('table', { name: en.listTitle })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: en.status })).toHaveTextContent(en.all)
  })
})
