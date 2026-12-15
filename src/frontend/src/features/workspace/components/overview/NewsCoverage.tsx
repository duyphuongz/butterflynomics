import { ChevronRight } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useOverviewContent } from '@/features/workspace/content'
import { RelativeTime } from './RelativeTime'

type Article = { title: string; image: string; source: number; publishedAt: string }

export function NewsCoverage({
  title,
  label,
  articles,
}: {
  title: string
  label: string
  articles: Article[]
}) {
  const copy = useOverviewContent()
  return (
    <Sheet>
      <SheetTrigger className="inline-flex min-h-7 cursor-pointer items-center gap-0.5 rounded-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3">
        {label}
        <ChevronRight className="size-3.5" aria-hidden />
      </SheetTrigger>
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <SheetHeader className="gap-2 border-b px-5 py-5 sm:px-6">
          <SheetTitle className="pr-8 text-lg leading-snug font-semibold">{title}</SheetTitle>
          <SheetDescription className="flex flex-col gap-1">
            <span className="font-medium text-(--link) dark:text-chart-4">{label}</span>
            <span className="text-xs leading-relaxed text-ink-muted">{copy.articleNote}</span>
          </SheetDescription>
        </SheetHeader>
        <ul
          tabIndex={0}
          aria-label={label}
          className="workspace-scroll min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain px-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6"
        >
          {articles.map((article) => (
            <li key={article.publishedAt} className="flex items-center gap-3 py-4 sm:gap-4">
              <img
                src={article.image}
                alt=""
                width={120}
                height={80}
                loading="lazy"
                className="aspect-[3/2] h-auto w-24 shrink-0 rounded-lg object-cover object-[50%_32%] sm:w-30"
              />
              <div className="min-w-0 space-y-1.5">
                <p className="font-medium leading-snug [overflow-wrap:anywhere] sm:text-base">
                  {article.title}
                </p>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                  <span>{copy.sourceLabel(article.source)}</span>
                  <span aria-hidden>·</span>
                  <RelativeTime iso={article.publishedAt} />
                </p>
              </div>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  )
}
