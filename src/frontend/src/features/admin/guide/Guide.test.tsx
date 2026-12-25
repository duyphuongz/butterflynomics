import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { adminData } from '@/mocks/admin/data'
import { buildPrompt, estimateTokens, guideDetail, guideList } from '@/mocks/admin/guides'
import { ApiError } from '@/services/api/errors'
import { getGuide, getGuides, previewGuide } from './guideApi'
import { GuideList } from './GuideList'
import { GuidePage } from './GuidePage'

vi.mock('./guideApi', () => ({
  getGuide: vi.fn(),
  getGuides: vi.fn(),
  previewGuide: vi.fn(),
  testGuide: vi.fn(),
  publishGuide: vi.fn(),
}))
const data = adminData('alerts')
const read = vi.mocked(getGuide)
const preview = vi.mocked(previewGuide)
afterEach(() => vi.resetAllMocks())

function ready() {
  read.mockImplementation((task) => Promise.resolve(guideDetail(data, task, false)))
  preview.mockImplementation((task, guide, family) => {
    const text = buildPrompt(task, guide, family)
    return Promise.resolve({ text, tokens: estimateTokens(text) })
  })
}
function open(slug = 'write') {
  const router = createMemoryRouter(
    [
      { path: '/workspace/admin/guide', element: <p>danh sách</p> },
      { path: '/workspace/admin/guide/:task', element: <GuidePage slug={slug} /> },
    ],
    { initialEntries: ['/workspace/admin/guide/' + slug] },
  )
  render(<RouterProvider router={router} />)
  return router
}
const main = () => screen.findByRole('textbox', { name: 'Hướng dẫn chung' })

it('danh sách ba việc có phiên bản, chất lượng, lần đổi cuối và luật cố định', async () => {
  ready()
  vi.mocked(getGuides).mockResolvedValue(guideList(data, false))
  render(
    <MemoryRouter>
      <GuideList />
    </MemoryRouter>,
  )
  const table = await screen.findByRole('table', { name: 'Hướng dẫn cho từng việc' })
  expect(within(table).getAllByRole('row')).toHaveLength(4)
  expect(within(table).getByRole('link', { name: 'Viết báo cáo' })).toHaveAttribute(
    'href',
    '/workspace/admin/guide/write',
  )
  expect(table).toHaveTextContent('Phiên bản 7')
  expect(table).toHaveTextContent('92.7% câu có trích dẫn')
  expect(table).toHaveTextContent('91% thông tin đúng, 50 bài')
  expect(table).toHaveTextContent('Chưa đo')
  expect(await screen.findByText('Không dự đoán giá, không khuyên mua bán.')).toBeInTheDocument()
})

it.each([
  ['extract', 10, false, true, 'Từng thông tin cần lấy'],
  ['write', 9, true, true, 'Từng phần của báo cáo'],
  ['summary', 1, true, false, null],
])('việc %s chỉ hiện khối của nó', async (slug, textboxes, style, families, items) => {
  ready()
  open(slug as string)
  await main()
  // Ô chung, ô loại tin đang chọn, từng mục và cặp ví dụ đã có.
  expect(screen.getAllByRole('textbox')).toHaveLength(textboxes as number)
  expect(screen.queryByRole('radiogroup') ?? screen.queryByText('Cách viết'))[
    style ? 'toBeInTheDocument' : 'toBeNull'
  ]()
  expect(screen.queryByRole('group', { name: 'Loại tin' }))[
    families ? 'toBeInTheDocument' : 'toBeNull'
  ]()
  if (items) expect(screen.getByRole('heading', { name: items as string })).toBeInTheDocument()
})

it('đếm chỗ đã sửa, sửa về như cũ thì hết, bỏ thay đổi thì focus về tiêu đề', async () => {
  ready()
  open()
  const box = await main()
  await userEvent.type(box, 'x')
  expect(screen.getByText('1 chỗ đã sửa')).toBeInTheDocument()
  await userEvent.type(box, '{Backspace}')
  expect(screen.queryByText(/chỗ đã sửa/)).toBeNull()
  await userEvent.click(screen.getByRole('radio', { name: 'Dài' }))
  await userEvent.type(box, 'x')
  expect(screen.getByText('2 chỗ đã sửa')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }))
  expect(screen.getByRole('radio', { name: 'Vừa' })).toBeChecked()
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
})

it('thêm tối đa ba ví dụ, focus đi đúng chỗ khi thêm và xóa', async () => {
  ready()
  open('summary')
  await main()
  expect(screen.getByText('Chưa có ví dụ nào.')).toBeInTheDocument()
  const add = () => userEvent.click(screen.getByRole('button', { name: 'Thêm ví dụ' }))
  for (let i = 0; i < 3; i++) {
    await add()
    const row = screen.getByRole('listitem', { name: 'Ví dụ ' + (i + 1) })
    await waitFor(() =>
      expect(within(row).getByRole('textbox', { name: 'Nên viết' })).toHaveFocus(),
    )
    await userEvent.keyboard('câu ' + (i + 1))
  }
  expect(screen.queryByRole('button', { name: 'Thêm ví dụ' })).toBeNull()
  // Xóa dòng giữa: dòng sau dồn lên, focus vào nút xóa ở cùng vị trí.
  await userEvent.click(screen.getByRole('button', { name: 'Xóa ví dụ 2' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Xóa ví dụ 2' })).toHaveFocus())
  expect(
    screen
      .getAllByRole('textbox', { name: 'Nên viết' })
      .map((b) => (b as HTMLTextAreaElement).value),
  ).toEqual(['câu 1', 'câu 3'])
  await userEvent.click(screen.getByRole('button', { name: 'Xóa ví dụ 2' }))
  await userEvent.click(screen.getByRole('button', { name: 'Xóa ví dụ 1' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Thêm ví dụ' })).toHaveFocus())
  // Dòng trống vừa thêm không phải thay đổi.
  await add()
  expect(screen.queryByText(/chỗ đã sửa/)).toBeNull()
})

it('bấm cảnh báo thì mở đúng loại tin và focus ô', async () => {
  ready()
  open()
  await main()
  await userEvent.click(screen.getByRole('button', { name: 'Lãi suất' }))
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Hướng dẫn riêng cho Lãi suất' }),
    ' Nên mua khi lãi giảm.',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Thuế quan' }))
  await userEvent.click(screen.getByRole('button', { name: /Riêng cho Lãi suất có cụm "nên mua"/ }))
  const box = screen.getByRole('textbox', { name: 'Hướng dẫn riêng cho Lãi suất' })
  await waitFor(() => expect(box).toHaveFocus())
  expect(screen.getByText('Cần xem lại: 1 chỗ.')).toBeInTheDocument()
})

it('xem lời nhắc ghép từ bản đang sửa, đổi loại tin, chép', async () => {
  ready()
  const user = userEvent.setup()
  open()
  await user.type(await main(), ' Thêm một ý.')
  await user.click(screen.getByRole('button', { name: 'Lãi suất' }))
  await user.click(screen.getByRole('button', { name: 'Xem lời nhắc đầy đủ' }))
  const dialog = within(screen.getByRole('dialog'))
  const text = await dialog.findByRole('region', { name: 'Văn bản lời nhắc' })
  expect(text).toHaveTextContent('Thêm một ý.')
  expect(text).toHaveTextContent('Riêng cho Lãi suất')
  await user.click(dialog.getByRole('button', { name: 'Thuế quan' }))
  await waitFor(() =>
    expect(dialog.getByRole('region', { name: 'Văn bản lời nhắc' })).toHaveTextContent(
      'Riêng cho Thuế quan',
    ),
  )
  await user.click(dialog.getByRole('button', { name: 'Chép' }))
  expect(await dialog.findByText('Đã chép lời nhắc.')).toBeInTheDocument()
  expect(await navigator.clipboard.readText()).toContain('## Riêng cho Thuế quan')
})

it('lời nhắc lỗi thì không giữ bản cũ, thử lại được; quá giới hạn thì không gửi', async () => {
  ready()
  open()
  const box = await main()
  await userEvent.click(screen.getByRole('button', { name: 'Xem lời nhắc đầy đủ' }))
  const dialog = () => within(screen.getByRole('dialog'))
  await dialog().findByRole('region', { name: 'Văn bản lời nhắc' })
  preview.mockRejectedValueOnce(new ApiError(503, 'SERVICE_UNAVAILABLE', 'x'))
  await userEvent.click(dialog().getByRole('button', { name: 'Lãi suất' }))
  await dialog().findByRole('alert')
  expect(dialog().queryByRole('region', { name: 'Văn bản lời nhắc' })).toBeNull()
  expect(dialog().getByRole('button', { name: 'Chép' })).toBeDisabled()
  await userEvent.click(dialog().getByRole('button', { name: 'Thử lại' }))
  await dialog().findByRole('region', { name: 'Văn bản lời nhắc' })
  await userEvent.keyboard('{Escape}')

  await userEvent.clear(box)
  await userEvent.click(box)
  await userEvent.paste('a'.repeat(2001))
  expect(box).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByText('Quá giới hạn 2000 ký tự. Rút ngắn lại.')).toBeInTheDocument()
  preview.mockClear()
  await userEvent.click(screen.getByRole('button', { name: 'Xem lời nhắc đầy đủ' }))
  await userEvent.click(dialog().getByRole('button', { name: 'Tới ô Hướng dẫn chung' }))
  expect(preview).not.toHaveBeenCalled()
  await waitFor(() => expect(box).toHaveFocus())
})

it('rời trang khi đang sửa thì hỏi, ở lại giữ nguyên chữ', async () => {
  ready()
  const router = open()
  await userEvent.type(await main(), ' mới')
  await userEvent.click(screen.getByRole('link', { name: 'Hướng dẫn AI' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ở lại' }))
  expect((await main()) as HTMLTextAreaElement).toHaveValue(
    guideDetail(data, 'WRITE_REPORT', false).versions[0].guide.main + ' mới',
  )
  await userEvent.click(screen.getByRole('link', { name: 'Hướng dẫn AI' }))
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Bỏ thay đổi' }),
  )
  await screen.findByText('danh sách')
  expect(router.state.location.pathname).toBe('/workspace/admin/guide')
})

it('việc lạ không gọi API; lỗi tải có nút thử lại', async () => {
  open('filter')
  expect(screen.getByRole('heading', { name: 'Không tìm thấy việc này' })).toBeInTheDocument()
  expect(read).not.toHaveBeenCalled()
})

it('lỗi tải lần đầu rồi thử lại', async () => {
  ready()
  read.mockRejectedValueOnce(new Error())
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await main()).toBeInTheDocument()
})
