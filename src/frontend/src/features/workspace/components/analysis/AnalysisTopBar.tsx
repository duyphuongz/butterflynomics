import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useAnalysisContent } from '@/features/workspace/content'

/** Đầu trang chung của các trang thuộc một phân tích. Mở trang thì cuộn về đầu. */
export function AnalysisTopBar() {
  const copy = useAnalysisContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const top = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = top.current?.closest('.workspace-scroll')
    if (box) box.scrollTop = 0
  }, [])
  return (
    <div ref={top} className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <Link
        to={ROUTES.workspace}
        className="flex items-center gap-1 rounded-sm text-sm font-medium text-(--link) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        {copy.back}
      </Link>
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
    </div>
  )
}
