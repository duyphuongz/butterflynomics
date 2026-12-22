import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { workspace } from '@/features/workspace/content'
import { getClusterArticles } from '@/features/workspace/services/overviewApi'
import { mockClusterArticles, mockHotNews } from '@/mocks/workspaceMock'
import { ApiError } from '@/services/api/errors'
import { NewsCoverage } from './NewsCoverage'

vi.mock('@/features/workspace/services/overviewApi', () => ({ getClusterArticles: vi.fn() }))

const now = Date.now()
const copy = workspace.overview
const stories = mockHotNews(now).items
const triggerOf = (story: (typeof stories)[number]) =>
  screen.getByRole('button', { name: copy.coverage(story.articleCount, story.sourceCount) })

beforeEach(() => {
  vi.mocked(getClusterArticles).mockReset()
})

it.each(stories)(
  'mở đủ $articleCount bài kèm nguồn, link và ảnh, trả focus khi đóng',
  async (story) => {
    const articles = mockClusterArticles(story.id, now) ?? []
    vi.mocked(getClusterArticles).mockResolvedValue(articles)
    const user = userEvent.setup()
    render(<NewsCoverage story={story} />)
    // Chưa mở thì chưa gọi API.
    expect(getClusterArticles).not.toHaveBeenCalled()

    const trigger = triggerOf(story)
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: story.title })
    expect(dialog).toHaveAccessibleDescription(expect.stringContaining(copy.articleNote))
    const rows = await within(dialog).findAllByRole('listitem')
    expect(getClusterArticles).toHaveBeenCalledWith(story.id)
    expect(rows).toHaveLength(story.articleCount)
    rows.forEach((row, i) => {
      const article = articles[i]
      const link = row.querySelector('a')
      expect(link).toHaveTextContent(article.title)
      expect(link).toHaveAttribute('href', article.url)
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(row).toHaveTextContent(article.publisher)
      expect(row.querySelector('img')).toHaveAttribute('src')
      expect(row.querySelector('time')).toHaveAttribute('datetime', article.publishedAt)
    })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  },
)

it('lỗi máy chủ: hiện nút thử lại, bấm thì tải lại', async () => {
  const story = stories[2]
  vi.mocked(getClusterArticles)
    .mockRejectedValueOnce(new ApiError(503, 'SERVICE_UNAVAILABLE', 'down'))
    .mockResolvedValueOnce(mockClusterArticles(story.id, now) ?? [])
  const user = userEvent.setup()
  render(<NewsCoverage story={story} />)
  await user.click(triggerOf(story))
  await user.click(await screen.findByRole('button', { name: copy.retry }))
  expect(await screen.findAllByRole('listitem')).toHaveLength(story.articleCount)
})

it('chuyện không còn trong danh sách: nhắc tải lại trang', async () => {
  vi.mocked(getClusterArticles).mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'gone'))
  const user = userEvent.setup()
  render(<NewsCoverage story={stories[0]} />)
  await user.click(triggerOf(stories[0]))
  expect(await screen.findByText(copy.storyGone)).toBeInTheDocument()
})

it('dùng ảnh của nguồn tin; bài không có ảnh hoặc ảnh hỏng thì dùng ảnh chủ đề', async () => {
  const story = stories[2]
  const imageUrl = 'https://img.example.com/fed.jpg'
  const [head, ...rest] = mockClusterArticles(story.id, now) ?? []
  vi.mocked(getClusterArticles).mockResolvedValue([{ ...head, imageUrl }, ...rest])
  const user = userEvent.setup()
  render(<NewsCoverage story={story} />)
  await user.click(triggerOf(story))
  const rows = await screen.findAllByRole('listitem')
  const [first, second] = rows.map((row) => row.querySelector('img')!)
  expect(first).toHaveAttribute('src', imageUrl)
  expect(first).toHaveAttribute('referrerpolicy', 'no-referrer')
  expect(second.getAttribute('src')).not.toContain('https://')

  fireEvent.error(first)
  expect(rows[0].querySelector('img')!.getAttribute('src')).not.toBe(imageUrl)
})

it('tiêu đề dài hơn số dòng cho phép: có nút Xem thêm, bấm để mở rộng và thu gọn', async () => {
  const story = stories[0]
  vi.mocked(getClusterArticles).mockResolvedValue(mockClusterArticles(story.id, now) ?? [])
  // jsdom không dàn trang: giả lập phần tử bị cắt khi còn class line-clamp.
  const clientHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(40)
  const scrollHeight = vi
    .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
    .mockImplementation(function (this: HTMLElement) {
      return this.className.includes('line-clamp') ? 80 : 40
    })
  try {
    const user = userEvent.setup()
    render(<NewsCoverage story={story} />)
    await user.click(triggerOf(story))
    const dialog = screen.getByRole('dialog', { name: story.title })
    await within(dialog).findAllByRole('listitem')

    const [headerToggle] = within(dialog).getAllByRole('button', { name: copy.seeMore })
    const title = within(dialog).getByRole('heading', { name: story.title })
    expect(title).toHaveClass('line-clamp-2')
    await user.click(headerToggle)
    expect(title).not.toHaveClass('line-clamp-2')
    const less = within(dialog).getByRole('button', { name: copy.seeLess })
    expect(less).toHaveAttribute('aria-expanded', 'true')
    await user.click(less)
    expect(title).toHaveClass('line-clamp-2')
    // Nút không làm đổi tên truy cập của hộp thoại.
    expect(screen.getByRole('dialog', { name: story.title })).toBeInTheDocument()
  } finally {
    clientHeight.mockRestore()
    scrollHeight.mockRestore()
  }
})

it('tiêu đề ngắn đủ chỗ: không có nút Xem thêm', async () => {
  const story = stories[0]
  vi.mocked(getClusterArticles).mockResolvedValue(mockClusterArticles(story.id, now) ?? [])
  const user = userEvent.setup()
  render(<NewsCoverage story={story} />)
  await user.click(triggerOf(story))
  await screen.findAllByRole('listitem')
  expect(screen.queryByRole('button', { name: copy.seeMore })).toBeNull()
})
