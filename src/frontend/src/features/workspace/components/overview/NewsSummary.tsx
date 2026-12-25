import { useId, useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useOverviewContent } from '@/features/workspace/content'
import { getStorySummary } from '@/features/workspace/services/overviewApi'
import { useResource } from '@/hooks/useResource'
import { cn } from 'cn'
import { errorCode } from '@/services/api/errors'
import { ReadError } from '@/components/common/ReadError'

/**
 * Đoạn AI tóm tắt cả chuyện, ở đầu hộp thoại tin nóng. Đóng sẵn, bấm tiêu đề để mở hoặc thu gọn.
 * Bấm mở lần đầu mới gọi AI. Thu gọn chỉ ẩn đi, nên mở lại không gọi thêm lần nào.
 */
export function NewsSummary({ storyId }: { storyId: string }) {
  const copy = useOverviewContent()
  const bodyId = useId()
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)

  const toggle = () => {
    setOpen(!open)
    setRequested(true)
  }

  return (
    <section aria-label={copy.summary} className="border-b">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          className="flex min-h-11 w-full cursor-pointer items-center gap-1.5 px-5 py-3 text-left text-sm font-medium hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6"
        >
          <Sparkles className="size-4 text-(--link) dark:text-chart-4" aria-hidden />
          {copy.summary}
          <ChevronDown
            className={cn(
              'ml-auto size-4 text-ink-muted transition-transform motion-reduce:transition-none',
              open && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="px-5 pt-2 pb-4 sm:px-6">
        {requested && <SummaryBody storyId={storyId} />}
      </div>
    </section>
  )
}

/** Tách riêng vì useResource tải ngay khi component xuất hiện. */
function SummaryBody({ storyId }: { storyId: string }) {
  const copy = useOverviewContent()
  const summary = useResource(() => getStorySummary(storyId))

  return (
    <div aria-busy={summary.status === 'loading'} className="space-y-2">
      {summary.status === 'loading' && (
        <>
          <Skeleton className="h-4 w-full bg-foreground/10" />
          <Skeleton className="h-4 w-full bg-foreground/10" />
          <Skeleton className="h-4 w-2/3 bg-foreground/10" />
        </>
      )}
      {summary.status === 'error' &&
        (errorCode(summary.error) === 'NOT_FOUND' ? (
          <p className="text-sm text-ink-muted">{copy.noSummary}</p>
        ) : (
          <ReadError {...summary} />
        ))}
      {summary.data && (
        <>
          {/* AI luôn viết tiếng Việt, kể cả khi giao diện là tiếng Anh. */}
          <p lang="vi" className="text-sm leading-relaxed [overflow-wrap:anywhere]">
            {summary.data.text}
          </p>
          <p className="text-xs text-ink-muted">{copy.summaryWarning}</p>
          <details className="group text-xs text-ink-muted">
            <summary className="flex min-h-7 w-fit cursor-pointer list-none items-center gap-1 rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              {copy.summarySources(summary.data.articles.length)}
              <ChevronDown className="size-3.5 group-open:rotate-180" aria-hidden />
            </summary>
            {/* Nhiều bài thì cuộn trong khung này, không đẩy danh sách bên dưới ra khỏi hộp thoại. */}
            <ul className="workspace-scroll mt-1 max-h-32 list-disc space-y-1 overflow-y-auto pb-1 pl-5">
              {summary.data.articles.map((article) => (
                <li key={article.url} className="[overflow-wrap:anywhere]">
                  <strong className="font-semibold text-foreground">{article.publisher}</strong>:{' '}
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm text-(--link) underline underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring dark:text-chart-4"
                  >
                    {article.title}
                    <span className="sr-only"> {copy.opensNewTab}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  )
}
