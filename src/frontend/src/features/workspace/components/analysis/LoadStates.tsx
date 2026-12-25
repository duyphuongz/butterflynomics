import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ReadError } from '@/components/common/ReadError'
import { ROUTES } from '@/config/appConfig'
import { useAnalysisContent } from '@/features/workspace/content'
import { errorCode } from '@/services/api/errors'
import { Paper } from './Paper'

export function AnalysisLoading() {
  return (
    <Paper busy>
      <Skeleton className="h-8 w-11/12 bg-foreground/10" />
      <Skeleton className="mt-4 h-4 w-2/5 bg-foreground/10" />
      <div className="mt-12 space-y-4">
        {['w-1/4', 'w-full', 'w-11/12', 'w-full', 'w-5/6', 'w-2/3'].map((width, i) => (
          <Skeleton key={i} className={`h-4 bg-foreground/10 ${width}`} />
        ))}
      </div>
    </Paper>
  )
}

/** Chưa đọc được phân tích lần nào: không tìm thấy, hoặc lỗi kèm nút thử lại. */
export function AnalysisLoadError({
  error,
  reload,
  title,
}: {
  error: unknown
  reload: () => void
  /** Tiêu đề khi lỗi không phải 404. */
  title: string
}) {
  const copy = useAnalysisContent()
  const missing = errorCode(error) === 'NOT_FOUND'
  return (
    <Paper>
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {missing ? copy.notFound.title : title}
        </h1>
        {missing ? (
          <>
            <p>{copy.notFound.body}</p>
            <Button asChild variant="outline">
              <Link to={ROUTES.workspace}>{copy.back}</Link>
            </Button>
          </>
        ) : (
          <ReadError error={error} reload={reload} />
        )}
      </div>
    </Paper>
  )
}
