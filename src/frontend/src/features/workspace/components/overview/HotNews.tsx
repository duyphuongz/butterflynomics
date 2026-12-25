import { CircleCheck, Flame } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAnalysisContent, useOverviewContent } from '@/features/workspace/content'
import { getHotNews } from '@/features/workspace/services/overviewApi'
import { topicPhoto } from '@/features/workspace/topicPhotos'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import type { HotCluster } from '@/types/workspace.types'
import { dateTime } from '@/utils/workspaceTime'
import { AnalysisLink } from './AnalysisLink'
import { NewsCoverage } from './NewsCoverage'
import { NewsPhoto } from './NewsPhoto'
import { ListCard } from './OverviewCard'
import { RelativeTime } from '@/components/common/RelativeTime'
import { type SubmissionProps, useSubmitAnalysis } from './useSubmitAnalysis'

function Story({ story, ...props }: SubmissionProps & { story: HotCluster }) {
  const copy = useOverviewContent()
  const { view } = useAnalysisContent()
  const { submit, disabled, sending, message } = useSubmitAnalysis(props)
  return (
    <li className="flex flex-col justify-center gap-2.5 py-4 first:pt-0 last:pb-0 lg:gap-1.5 lg:py-3">
      <div className="flex items-start gap-3">
        <NewsPhoto
          src={story.imageUrl}
          fallback={topicPhoto(story.family)}
          className="w-20 sm:w-28 lg:w-24"
        />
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
          <NewsCoverage story={story} />
          <span aria-hidden>·</span>
          <RelativeTime iso={story.firstSeenAt} />
        </div>
        {story.analysisId !== null ? (
          <AnalysisLink
            id={story.analysisId}
            title={story.title}
            className="flex items-center gap-1 py-1 text-(--link) dark:text-chart-3"
          >
            <CircleCheck className="size-3.5" aria-hidden />
            <span>{view}</span>
            <span className="sr-only"> — {story.title}</span>
          </AnalysisLink>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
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
  const language = useLanguage()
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
                <Story key={story.id} story={story} {...props} />
              ))}
            </ul>
          )}
          <p className="text-xs text-ink-muted">
            {copy.lastUpdated(dateTime(data.updatedAt, language))}
          </p>
        </>
      )}
    </ListCard>
  )
}
