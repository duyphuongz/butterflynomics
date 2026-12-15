import { CircleCheck, Flame } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useOverviewContent } from '@/features/workspace/content'
import { getHotNews } from '@/features/workspace/services/overviewApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import type { HotCluster } from '@/types/workspace.types'
import { NewsCoverage } from './NewsCoverage'
import { ListCard } from './OverviewCard'
import { RelativeTime } from './RelativeTime'
import { type SubmissionProps, useSubmitAnalysis } from './useSubmitAnalysis'

// Tách cả ảnh và tiêu đề minh họa khỏi bản build dùng API thật.
const mockCoverage = __MOCK_API__ ? (await import('@/mocks/newsCoverage')).mockCoverage : undefined

function Story({
  story,
  updatedAt,
  ...props
}: SubmissionProps & { story: HotCluster; updatedAt: string }) {
  const copy = useOverviewContent()
  const language = useLanguage()
  const label = copy.coverage(story.articleCount, story.sourceCount)
  const coverage = mockCoverage?.(story, updatedAt, language)
  const { submit, disabled, sending, message } = useSubmitAnalysis(props)
  return (
    <li className="flex flex-col justify-center gap-2.5 py-4 first:pt-0 last:pb-0 lg:gap-1.5 lg:py-3">
      <div className="flex items-start gap-3">
        {coverage && (
          <img
            src={coverage.cover}
            alt=""
            width={112}
            height={76}
            className="aspect-[3/2] h-auto w-20 shrink-0 rounded-lg object-cover object-[50%_32%] sm:w-28 lg:w-24"
          />
        )}
        <div className="flex min-w-0 flex-col gap-2 lg:gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <Badge
              variant="outline"
              className="border-0 bg-primary/10 text-(--link) dark:text-chart-3"
            >
              <Flame aria-hidden />
              {copy.heat[story.heat]}
            </Badge>
            {copy.family[story.family]}
          </div>
          <p className="font-medium leading-5">{story.title}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center gap-1.5">
          {coverage ? (
            <NewsCoverage title={story.title} label={label} articles={coverage.articles} />
          ) : (
            label
          )}
          <span aria-hidden>·</span>
          <RelativeTime iso={story.firstSeenAt} />
        </div>
        {story.analysisId !== null ? (
          <span className="workspace-status flex items-center gap-1 py-1 font-medium text-foreground dark:text-positive">
            <CircleCheck className="size-3.5" aria-hidden />
            {copy.available}
          </span>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-lg text-foreground"
            disabled={disabled}
            aria-busy={sending}
            onClick={() => void submit({ type: 'URL', url: story.representativeUrl })}
          >
            {copy.analyzeNews}
          </Button>
        )}
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </li>
  )
}

export function HotNews({ wide, ...props }: SubmissionProps & { wide: boolean }) {
  const copy = useOverviewContent()
  const news = useResource(() => getHotNews(3))
  return (
    <ListCard
      resource={news}
      wide={wide}
      title={
        <span className="inline-flex items-center gap-2.5 rounded-md bg-negative/5 px-2.5 py-1 font-mono text-sm font-bold tracking-[0.09em] text-negative uppercase ring-1 ring-negative/35 ring-inset">
          <span
            aria-hidden
            className="news-indicator relative size-2.5 shrink-0 rounded-full bg-current"
            data-active={!!news.data?.items.length && !news.error}
          />
          {copy.news}
        </span>
      }
    >
      {(data) => (
        <>
          {data.items.length === 0 ? (
            <p className="text-ink-muted">{copy.emptyNews}</p>
          ) : (
            <ul className="grid flex-1 divide-y">
              {data.items.map((story) => (
                <Story key={story.id} story={story} updatedAt={data.updatedAt} {...props} />
              ))}
            </ul>
          )}
          <p className="text-xs text-ink-muted">
            {copy.updated} <RelativeTime iso={data.updatedAt} />
          </p>
        </>
      )}
    </ListCard>
  )
}
