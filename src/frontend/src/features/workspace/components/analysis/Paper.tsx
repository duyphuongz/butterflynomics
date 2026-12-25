import type { ReactNode } from 'react'
import { ExternalLink, FileText, LockKeyhole, type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { AnalysisStatus } from '@/components/common/AnalysisStatus'
import { RelativeTime } from '@/components/common/RelativeTime'
import { useWorkspaceContent } from '@/features/workspace/content'
import type { AnalysisDetail } from '@/types/analysis.types'
import { fullDateTime } from '@/utils/workspaceTime'

export function OpenSource({ url, children }: { url: string; children?: ReactNode }) {
  const {
    workspace: { analysis, overview },
  } = useWorkspaceContent()
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
    >
      {children ?? analysis.evidence.open}
      <ExternalLink aria-hidden className="ml-1 inline size-3.5" />
      <span className="sr-only"> {overview.opensNewTab}</span>
    </a>
  )
}

export function Paper({
  children,
  busy,
  fill,
  item,
}: {
  children: ReactNode
  busy?: boolean
  fill?: boolean
  item?: AnalysisDetail
}) {
  return (
    <Card
      aria-busy={busy}
      className={`mx-auto w-full shrink-0 gap-0 py-0 [overflow-wrap:anywhere] ${fill ? '' : 'max-w-4xl'}`}
    >
      <CardContent className="@container px-5 py-6 text-base leading-7 sm:px-10 sm:py-9">
        {item && <PaperHead item={item} />}
        {children}
      </CardContent>
    </Card>
  )
}

/** Dòng thông tin bài: nguồn, họ sự kiện, rồi phần riêng của từng trang. */
export function SourceLine({ item, children }: { item: AnalysisDetail; children?: ReactNode }) {
  const {
    workspace: { overview },
  } = useWorkspaceContent()
  const { source } = item
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-muted">
      {source.type === 'URL' ? (
        <OpenSource url={source.url}>{source.publisher || new URL(source.url).hostname}</OpenSource>
      ) : (
        overview.pasted
      )}
      {item.family && (
        <>
          <span aria-hidden>·</span>
          <span>{overview.family[item.family]}</span>
        </>
      )}
      {children && (
        <>
          <span aria-hidden>·</span>
          {children}
        </>
      )}
    </div>
  )
}

function PaperHead({ item }: { item: AnalysisDetail }) {
  const {
    workspace: { analysis },
  } = useWorkspaceContent()
  return (
    <>
      <header className="space-y-3 text-sm">
        {item.status === 'COMPLETED' && (
          <p className="flex w-fit items-center gap-1.5 text-xs font-medium uppercase sm:gap-2 sm:text-sm">
            <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-(--link) dark:text-chart-3">
              <FileText className="size-3.5" aria-hidden />
            </span>
            {analysis.document}
          </p>
        )}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-pretty">
          {item.title}
        </h1>
        <SourceLine item={item}>
          {item.status === 'COMPLETED' ? (
            <span className="text-foreground">
              <AnalysisStatus item={item} />
            </span>
          ) : (
            <RelativeTime iso={item.createdAt} />
          )}
        </SourceLine>
      </header>
      {item.status === 'COMPLETED' && (
        <>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-muted">
            <LockKeyhole aria-hidden className="mt-1 size-3.5 shrink-0" />
            {analysis.lockedAt(fullDateTime(item.completedAt))}
          </p>
          {__MOCK_API__ && (
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">{analysis.mockNote}</p>
          )}
        </>
      )}
    </>
  )
}

export function Section({
  id,
  title,
  icon: Icon,
  children,
}: {
  id: string
  title: string
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="mt-8 space-y-3 border-t pt-6">
      <h2
        id={`h-${id}`}
        tabIndex={-1}
        className="flex items-center gap-2 text-lg leading-snug font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Icon aria-hidden className="size-[18px] shrink-0 text-primary dark:text-chart-3" />
        {title}
      </h2>
      {children}
    </section>
  )
}
