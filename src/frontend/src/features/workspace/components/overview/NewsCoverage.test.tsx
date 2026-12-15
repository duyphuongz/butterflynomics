import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { workspace } from '@/features/workspace/content'
import { mockCoverage } from '@/mocks/newsCoverage'
import { mockHotNews } from '@/mocks/workspaceMock'
import { NewsCoverage } from './NewsCoverage'

const news = mockHotNews(Date.now())
it.each(news.items.slice(0, 3))(
  'mở đủ $articleCount bài từ $sourceCount nguồn và trả focus khi đóng',
  async (story) => {
    const user = userEvent.setup()
    const copy = workspace.overview
    const label = copy.coverage(story.articleCount, story.sourceCount)
    const articles = mockCoverage(story, news.updatedAt, 'vi')?.articles ?? []
    const english = mockCoverage(story, news.updatedAt, 'en')?.articles ?? []
    expect(new Set(articles.map((a) => a.title)).size).toBe(story.articleCount)
    expect(new Set(english.map((a) => a.title)).size).toBe(story.articleCount)
    expect(new Set(articles.map((a) => a.source)).size).toBe(story.sourceCount)
    render(<NewsCoverage title={story.title} label={label} articles={articles} />)
    const trigger = screen.getByRole('button', { name: label })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: story.title })
    expect(dialog).toHaveAccessibleDescription(expect.stringContaining(copy.articleNote))
    const rows = within(dialog).getAllByRole('listitem')
    expect(rows).toHaveLength(story.articleCount)
    rows.forEach((row, i) => {
      const article = articles[i]
      expect(row).toHaveTextContent(article.title)
      expect(row).toHaveTextContent(copy.sourceLabel(article.source))
      expect(row.querySelector('img')).toHaveAttribute('src', article.image)
      expect(row.querySelector('time')).toHaveAttribute('datetime', article.publishedAt)
      if (i)
        expect(Date.parse(article.publishedAt)).toBeLessThan(
          Date.parse(articles[i - 1].publishedAt),
        )
    })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  },
)
