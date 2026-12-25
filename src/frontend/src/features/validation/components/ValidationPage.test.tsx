import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { validationContent } from '@/features/validation/content'
import { getValidation } from '@/features/validation/services/validationApi'
import { validationFor } from '@/mocks/validationMock'
import { ApiError } from '@/services/api/errors'
import { ValidationPage } from './ValidationPage'

vi.mock('@/features/validation/services/validationApi', () => ({ getValidation: vi.fn() }))
const request = vi.mocked(getValidation)
afterEach(() => request.mockReset())

const t = validationContent.vi
const sentences = Object.values(t.verdicts)

function open() {
  render(
    <MemoryRouter>
      <TooltipProvider>
        <ValidationPage />
      </TooltipProvider>
    </MemoryRouter>,
  )
}
const panel = (title: string) =>
  screen.getByRole('heading', { level: 2, name: title }).closest<HTMLElement>('[data-slot=card]')!

it.each([
  [null, t.verdicts.INCONCLUSIVE],
  ['win', t.verdicts.BEATS_BASELINE],
  ['lose', t.verdicts.DOES_NOT_BEAT],
])('cờ %s hiện đúng một câu kết luận, cùng kiểu chữ', async (flag, sentence) => {
  request.mockResolvedValue(validationFor(flag))
  open()
  const verdict = await screen.findByText(sentence)
  expect(verdict.className).toBe('max-w-[70ch] p-4 text-lg font-medium text-pretty')
  for (const other of sentences.filter((s) => s !== sentence))
    expect(screen.queryByText(other)).toBeNull()
})

it('ngoài mẫu đứng trước, mỗi giai đoạn có chú thích, bảng và số sự kiện riêng', async () => {
  const report = validationFor(null)!
  request.mockResolvedValue(report)
  open()
  await screen.findByText(t.verdicts.INCONCLUSIVE)
  const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
  expect(headings).toEqual([t.conclusion, t.outOfSample, t.calibration, t.how, t.limits])

  for (const [title, note, period] of [
    [t.outOfSample, t.outOfSampleNote, report.outOfSample!],
    [t.calibration, t.calibrationNote, report.calibration!],
  ] as const) {
    const scope = within(panel(title))
    expect(scope.getByText(note)).toBeInTheDocument()
    expect(scope.getByText(t.comparisonNote)).toBeInTheDocument()
    expect(scope.getByText(t.eventCount(period.events.length))).toBeInTheDocument()
    const events = scope.getByRole('table', { name: t.eventsCaption(title) })
    expect(within(events).getAllByRole('row')).toHaveLength(period.events.length + 1)
    expect(
      within(scope.getByRole('list', { name: t.eventsCaption(title) })).getAllByRole('listitem'),
    ).toHaveLength(period.events.length)

    const comparison = scope.getByRole('table', { name: `${t.comparison}: ${title}` })
    const rows = within(comparison).getAllByRole('rowheader')
    expect(rows).toHaveLength(6)
    expect(rows[0]).toHaveTextContent(t.methods.SYSTEM)
    expect(rows[4]).toHaveTextContent(t.llmNote)
    expect(within(comparison).getByText(t.unavailable)).toBeInTheDocument()

    const windows = scope.getByRole('table', { name: `${t.windows}: ${title}` })
    expect(within(windows).getAllByRole('row')).toHaveLength(4)
  }
})

it('hệ số b có khoảng tin cậy bằng chữ, dấu trừ U+2212, link nguồn mở tab mới an toàn', async () => {
  request.mockResolvedValue(validationFor(null))
  open()
  await screen.findByText(t.verdicts.INCONCLUSIVE)
  const scope = within(panel(t.outOfSample))
  expect(scope.getAllByText('từ −0.09 đến 0.45', { exact: false }).length).toBeGreaterThan(0)
  expect(scope.getByText(t.coefficientNote)).toBeInTheDocument()
  const links = scope.getAllByRole('link', { name: t.sourceOf('Sự kiện mẫu 1') })
  for (const link of links) {
    expect(link).toHaveAttribute('href', 'https://example.com/validation/sample-event-1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  }
  expect(screen.getByRole('link', { name: t.future })).toHaveAttribute('href', '/ledger')
  expect(screen.getByText(/sample-config-1/)).toHaveTextContent('Ngày chạy: 14/12/2026')
})

it('chưa chạy: đúng câu của spec, Cách làm và Giới hạn vẫn hiện', async () => {
  request.mockResolvedValue(validationFor('empty'))
  open()
  expect(await screen.findByText(t.noRun)).toBeInTheDocument()
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.queryByRole('heading', { name: t.outOfSample })).toBeNull()
  expect(screen.getByRole('heading', { name: t.how })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: t.limits })).toBeInTheDocument()
  expect(screen.queryByText(t.configVersion, { exact: false })).toBeNull()
})

it('thiếu ngoài mẫu: giai đoạn đó ghi chưa có kết quả, không có câu kết luận', async () => {
  // Kể cả khi máy chủ gửi verdict mà thiếu dữ liệu ngoài mẫu.
  request.mockResolvedValue({ ...validationFor('calibration-only')!, verdict: 'BEATS_BASELINE' })
  open()
  expect(await screen.findByText(t.noPeriod)).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: t.conclusion })).toBeNull()
  for (const sentence of sentences) expect(screen.queryByText(sentence)).toBeNull()
  expect(within(panel(t.calibration)).getAllByRole('table').length).toBeGreaterThan(0)
})

it('đang tải có khung chờ, lỗi thì thử lại được', async () => {
  request
    .mockRejectedValueOnce(new ApiError(503, 'SERVICE_UNAVAILABLE', 'x'))
    .mockResolvedValueOnce(validationFor(null))
  open()
  expect(screen.getByRole('status')).toHaveTextContent(t.loading)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: t.how })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByText(t.verdicts.INCONCLUSIVE)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('tiếng Anh đổi câu kết luận và định dạng ngày', async () => {
  document.documentElement.lang = 'en'
  request.mockResolvedValue(validationFor(null))
  open()
  const en = validationContent.en
  expect(await screen.findByText(en.verdicts.INCONCLUSIVE)).toBeInTheDocument()
  expect(screen.getByText(/sample-config-1/)).toHaveTextContent('Run on: 14/12/2026')
})
