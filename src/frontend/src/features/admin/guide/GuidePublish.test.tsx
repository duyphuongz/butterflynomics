// Chạy thử, đưa vào dùng và phiên bản (spec 018, mục 4), chạy trên chính backend giả.
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { handleAdminRequest } from '@/mocks/adminMock'
import { loadGuides } from '@/mocks/admin/guideStore'
import { ApiError } from '@/services/api/errors'
import type { GuideTask } from '@/types/guide.types'
import { GuidePage } from './GuidePage'

vi.mock('./guideApi', () => {
  async function call(method: string, path: string, body?: object) {
    const response = handleAdminRequest(
      method,
      new URL('/api/admin/' + path, 'http://localhost'),
      { userId: 'u-admin', email: 'a@example.com', role: 'ADMIN' },
      structuredClone(body ?? {}) as Record<string, unknown>,
    )
    const json = await response.json()
    if (!response.ok) throw new ApiError(response.status, json.error.code, json.error.message)
    return json.data
  }
  return {
    getGuide: (task: GuideTask) => call('GET', 'guides/' + task),
    getGuides: () => call('GET', 'guides'),
    previewGuide: (task: GuideTask, guide: object, family: string | null) =>
      call('POST', 'guides/' + task + '/preview', { guide, family }),
    testGuide: (task: GuideTask, body: object) => call('POST', 'guides/' + task + '/test', body),
    publishGuide: (task: GuideTask, body: object) =>
      call('POST', 'guides/' + task + '/versions', body),
  }
})

afterEach(() => localStorage.clear())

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
const publishButton = () => screen.getByRole('button', { name: 'Đưa vào dùng' })
const runButtons = () => screen.getAllByRole('button', { name: 'Chạy thử' })
const results = () => screen.findByRole('group', { name: 'Kết quả chạy thử' })
const version = (n: number) => screen.getByRole('listitem', { name: 'Phiên bản ' + n })

async function review() {
  await userEvent.click(publishButton())
  const dialog = within(screen.getByRole('dialog'))
  const save = dialog.getByRole('button', { name: 'Lưu thay đổi' })
  await waitFor(() => expect(save).toBeEnabled())
  return { dialog, save }
}

it('chưa thử thì không đưa vào dùng được; sửa tiếp sau khi thử thì phải thử lại', async () => {
  open()
  await userEvent.type(await main(), ' Ghi rõ ngày.')
  expect(publishButton()).toBeDisabled()
  expect(publishButton()).toHaveAccessibleDescription('Chạy thử một lần rồi mới đưa vào dùng được.')
  // Nút ở thanh dưới cùng.
  await userEvent.click(runButtons().at(-1)!)
  const box = await results()
  await waitFor(() => expect(box).toHaveFocus())
  expect(within(box).getByRole('region', { name: 'Đang dùng, phiên bản 7' })).toBeInTheDocument()
  expect(within(box).getByRole('region', { name: 'Bản đang sửa' })).toHaveTextContent(
    'Từ 15/01/2027',
  )
  expect(publishButton()).toBeEnabled()

  await userEvent.type(await main(), ' x')
  expect(screen.getByText('Hướng dẫn đã đổi sau lần thử này.')).toBeInTheDocument()
  expect(publishButton()).toBeDisabled()
  await userEvent.click(runButtons()[0])
  await waitFor(() => expect(publishButton()).toBeEnabled())
})

it('xem lại có từng chỗ đổi, token, chi phí mỗi tháng và cần xem lại; lưu thành bản mới', async () => {
  open()
  const box = await main()
  await userEvent.type(box, ' Nên mua khi lãi giảm mạnh và chỉ nói điều chắc.')
  await userEvent.click(runButtons()[0])
  await results()
  const { dialog, save } = await review()
  expect(dialog.getByText('Thành phiên bản 8 của Viết báo cáo.')).toBeInTheDocument()
  expect(dialog.getByText(/token mỗi lần gọi \(trung bình ba loại tin\)/)).toBeInTheDocument()
  expect(dialog.getByText(/Tốn thêm .* mỗi tháng\./)).toBeInTheDocument()
  expect(dialog.getByText(/Cách ước: khoảng \d+ lượt gọi mỗi 30 ngày/)).toBeInTheDocument()
  expect(dialog.getByRole('heading', { name: 'Cần xem lại' })).toBeInTheDocument()
  await userEvent.click(save)

  expect(await screen.findByText(/Đang dùng phiên bản 8\./)).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  expect(screen.getByText(/· Đang dùng phiên bản 8/)).toBeInTheDocument()
  expect(version(8)).toHaveTextContent('Đang dùng')
  expect(version(8)).toHaveTextContent('Chưa đủ bài để đo')
  expect(version(7)).toHaveTextContent(/92\.7% câu có trích dẫn, \d+ báo cáo/)
  expect(screen.queryByText(/chỗ đã sửa/)).toBeNull()
  expect(screen.queryByRole('group', { name: 'Kết quả chạy thử' })).toBeNull()
  expect(loadGuides(false).WRITE_REPORT[0].version).toBe(8)
})

it('dùng lại bản cũ: điền vào ô, không bắt thử lại, ghi lấy lại từ bản nào', async () => {
  open()
  await main()
  await userEvent.click(screen.getByRole('button', { name: 'Dùng lại phiên bản 6' }))
  expect(screen.getByText(/Đã điền lại phiên bản 6\./)).toBeInTheDocument()
  expect(screen.getByText('1 chỗ đã sửa')).toBeInTheDocument()
  expect(publishButton()).toHaveAccessibleDescription(
    'Giống phiên bản 6: đã từng dùng nên không phải thử lại.',
  )
  const { dialog, save } = await review()
  expect(
    dialog.getByText('Thành phiên bản 8 của Viết báo cáo, lấy lại từ phiên bản 6.'),
  ).toBeInTheDocument()
  await userEvent.click(save)
  await screen.findByText(/Đang dùng phiên bản 8\./)
  expect(version(8)).toHaveTextContent('Lấy lại từ phiên bản 6')
  // Bản 6 giờ giống bản đang dùng nên không còn nút dùng lại.
  expect(version(6)).toHaveTextContent('Giống bản đang dùng')
})

it('đang sửa dở thì hỏi trước khi ghi đè', async () => {
  open()
  await userEvent.type(await main(), ' dở dang')
  await userEvent.click(screen.getByRole('button', { name: 'Dùng lại phiên bản 6' }))
  await userEvent.click(screen.getByRole('button', { name: 'Quay lại sửa' }))
  expect((await main()) as HTMLTextAreaElement).toHaveValue(
    loadGuides(false).WRITE_REPORT[0].guide.main + ' dở dang',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Dùng lại phiên bản 6' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ghi đè' }))
  expect((await main()) as HTMLTextAreaElement).toHaveValue(
    loadGuides(false).WRITE_REPORT[1].guide.main,
  )
})

it('người khác vừa lưu: giữ bản đang sửa, cho xem khác gì, tiếp tục trên bản mới', async () => {
  open()
  await userEvent.type(await main(), ' Ý của tôi.')
  await userEvent.click(runButtons()[0])
  await results()
  localStorage.setItem('bfn.mock.guide', 'conflict')
  const { save } = await review()
  await userEvent.click(save)

  const dialog = () => within(screen.getByRole('dialog'))
  expect(
    await screen.findByRole('dialog', { name: 'Người khác vừa đưa phiên bản mới vào dùng' }),
  ).toBeInTheDocument()
  expect(
    await dialog().findByRole('heading', {
      name: 'Phiên bản 8 đổi gì so với bản bạn bắt đầu sửa',
    }),
  ).toBeInTheDocument()
  await userEvent.click(dialog().getByRole('button', { name: 'Tiếp tục trên bản mới' }))

  // Chữ của tôi còn, thay đổi của người kia không bị ghi đè.
  expect((await main()) as HTMLTextAreaElement).toHaveValue(
    loadGuides(false).WRITE_REPORT[0].guide.main + ' Ý của tôi.',
  )
  expect(screen.getByRole('textbox', { name: 'Cần theo dõi tiếp' })).toHaveValue(
    'Chỉ nêu mốc có trong bằng chứng.',
  )
  expect(screen.getByText('1 chỗ đã sửa')).toBeInTheDocument()
  expect(publishButton()).toBeDisabled()
  await userEvent.click(runButtons()[0])
  await waitFor(() => expect(publishButton()).toBeEnabled())
  await userEvent.click((await review()).save)
  await screen.findByText(/Đang dùng phiên bản 9\./)
})

it('chạy thử lỗi hoặc quá hạn: giữ bản đang sửa, thử lại được, chưa tính là đã thử', async () => {
  open()
  await userEvent.type(await main(), ' mới')
  for (const [flag, message] of [
    ['guide-test', 'Chạy thử lỗi: máy chủ không trả được kết quả.'],
    ['guide-test-timeout', 'Chạy thử quá hạn: AI không trả lời kịp.'],
  ]) {
    localStorage.setItem('bfn.mock.fail', flag)
    await userEvent.click(runButtons()[0])
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(message))
    expect(publishButton()).toBeDisabled()
  }
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
  await results()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(publishButton()).toBeEnabled()
})

it('hết ngân sách thì không thử được và có link; lưu lỗi thì giữ hộp xem lại', async () => {
  localStorage.setItem('bfn.mock.guide', 'no-budget')
  open()
  await userEvent.type(await main(), ' mới')
  await userEvent.click(runButtons()[0])
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('Đã hết ngân sách')
  expect(within(alert).getByRole('link', { name: 'Xem ngân sách' })).toHaveAttribute(
    'href',
    '/workspace/admin/costs/budget',
  )
  localStorage.removeItem('bfn.mock.guide')
  await userEvent.click(runButtons()[0])
  await results()
  localStorage.setItem('bfn.mock.fail', 'guide-save')
  const { dialog, save } = await review()
  await userEvent.click(save)
  expect(await dialog.findByText(/Chưa lưu được\./)).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  await userEvent.click(save)
  await screen.findByText(/Đang dùng phiên bản 8\./)
})

it('đang sửa thì rời trang vẫn hỏi, lưu xong thì không hỏi', async () => {
  const router = open()
  await userEvent.type(await main(), ' mới')
  await userEvent.click(screen.getByRole('link', { name: 'Hướng dẫn AI' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ở lại' }))
  await userEvent.click(runButtons()[0])
  await results()
  await userEvent.click((await review()).save)
  await screen.findByText(/Đang dùng phiên bản 8\./)
  await userEvent.click(screen.getByRole('link', { name: 'Hướng dẫn AI' }))
  await screen.findByText('danh sách')
  expect(router.state.location.pathname).toBe('/workspace/admin/guide')
})

it('bài tự dán: dưới 200 ký tự thì báo lỗi và đưa focus về ô', async () => {
  open()
  await main()
  const sample = screen.getByRole('combobox', { name: 'Bài mẫu' })
  sample.focus()
  await userEvent.keyboard('{Enter}')
  await userEvent.click(screen.getByRole('option', { name: 'Tự dán một bài' }))
  const text = screen.getByRole('textbox', { name: 'Nội dung bài' })
  await userEvent.type(text, 'ngắn quá')
  await userEvent.click(runButtons()[0])
  expect(screen.getByRole('alert')).toHaveTextContent('Cần ít nhất 200 ký tự.')
  expect(text).toHaveFocus()
  await userEvent.clear(text)
  await userEvent.paste('Cơ quan thương mại nâng thuế từ 10% lên 25%. '.repeat(6))
  await userEvent.click(runButtons()[0])
  expect(await results()).toHaveTextContent('Bài đã thử: bài tự dán.')
  for (let i = 0; i < localStorage.length; i++)
    expect(localStorage.getItem(localStorage.key(i)!)).not.toContain('nâng thuế')
})
