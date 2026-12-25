import type { ReactNode } from 'react'
import { cn } from 'cn'
import { ChevronRight, ExternalLink } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useOverviewContent } from '@/features/workspace/content'
import { getClusterArticles } from '@/features/workspace/services/overviewApi'
import { topicPhoto } from '@/features/workspace/topicPhotos'
import { useResource } from '@/hooks/useResource'
import { errorCode } from '@/services/api/errors'
import type { ClusterArticle, HotCluster } from '@/types/workspace.types'
import { NewsPhoto } from './NewsPhoto'
import { NewsSummary } from './NewsSummary'
import { ReadError } from '@/components/common/ReadError'
import { RelativeTime } from '@/components/common/RelativeTime'
import { useLineClamp } from './useLineClamp'

/** Tiêu đề dài tối đa 3 dòng, dài hơn thì có nút "Xem thêm". */
function ArticleRow({ article, photo }: { article: ClusterArticle; photo: ReactNode }) {
  const copy = useOverviewContent()
  const { attach, className, toggle } = useLineClamp<HTMLAnchorElement>(
    'line-clamp-3',
    article.title,
  )
  return (
    <li className="flex items-center gap-3 py-4 sm:gap-4">
      {photo}
      <div className="min-w-0 space-y-1.5">
        <div>
          <a
            ref={attach}
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'block rounded-sm font-medium leading-snug underline-offset-4 [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-ring sm:text-base',
              className,
            )}
          >
            {article.title}
            <ExternalLink className="ml-1 inline size-3.5 text-ink-muted" aria-hidden />
            <span className="sr-only"> {copy.opensNewTab}</span>
          </a>
          {toggle}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
          <span className="font-medium">{article.publisher}</span>
          <span aria-hidden>·</span>
          <RelativeTime iso={article.publishedAt} />
        </p>
      </div>
    </li>
  )
}

/** Nằm trong DialogContent nên chỉ được tạo, và chỉ gọi API, khi người dùng mở danh sách. */
function ArticleList({ story, label }: { story: HotCluster; label: string }) {
  const copy = useOverviewContent()
  const articles = useResource(() => getClusterArticles(story.id))

  if (articles.data === undefined) {
    if (articles.error === undefined) {
      return (
        <div aria-busy="true" className="space-y-6 px-5 py-5 sm:px-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="aspect-[3/2] w-24 shrink-0 bg-foreground/10 sm:w-30" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-5/6 bg-foreground/10" />
                <Skeleton className="h-3 w-1/2 bg-foreground/10" />
              </div>
            </div>
          ))}
        </div>
      )
    }
    return (
      <div className="px-5 py-5 sm:px-6">
        {errorCode(articles.error) === 'NOT_FOUND' ? (
          <p role="alert" className="text-sm text-ink-muted">
            {copy.storyGone}
          </p>
        ) : (
          <ReadError {...articles} />
        )}
      </div>
    )
  }

  return (
    <ul
      tabIndex={0}
      aria-label={label}
      className="workspace-scroll min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain px-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6"
    >
      {articles.data.map((article, index) => (
        <ArticleRow
          key={article.id}
          article={article}
          photo={
            <NewsPhoto
              src={article.imageUrl}
              fallback={topicPhoto(story.family, index)}
              className="w-24 sm:w-30"
            />
          }
        />
      ))}
    </ul>
  )
}

export function NewsCoverage({ story }: { story: HotCluster }) {
  const copy = useOverviewContent()
  const {
    attach: attachTitle,
    className: titleClass,
    toggle: titleToggle,
  } = useLineClamp<HTMLHeadingElement>('line-clamp-2', story.title)
  const label = copy.coverage(story.articleCount, story.sourceCount)
  return (
    <Dialog>
      <DialogTrigger className="inline-flex min-h-7 cursor-pointer items-center gap-0.5 rounded-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3">
        {label}
        <ChevronRight className="size-3.5" aria-hidden />
      </DialogTrigger>
      <DialogContent className="gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="gap-2 border-b px-5 py-5 sm:px-6">
          <div className="pr-8">
            <DialogTitle
              ref={attachTitle}
              className={cn(
                'text-lg leading-snug font-semibold [overflow-wrap:anywhere]',
                titleClass,
              )}
            >
              {story.title}
            </DialogTitle>
            {titleToggle}
          </div>
          <DialogDescription className="flex flex-col gap-1">
            <span className="font-medium text-(--link) dark:text-chart-4">{label}</span>
            <span className="text-xs leading-relaxed text-ink-muted">{copy.articleNote}</span>
          </DialogDescription>
        </DialogHeader>
        <NewsSummary storyId={story.id} />
        <ArticleList story={story} label={label} />
      </DialogContent>
    </Dialog>
  )
}
