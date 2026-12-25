import { Link } from 'react-router-dom'
import { analysisMapPath, analysisPath, analysisScenarioPath } from '@/config/appConfig'
import { useMapContent } from '@/features/workspace/mapContent'

/** Thêm một trang của phân tích: thêm một dòng ở đây (khóa trùng khóa chữ trong mapContent). */
const sections = {
  report: analysisPath,
  map: analysisMapPath,
  scenario: analysisScenarioPath,
}

export function AnalysisNavigation({
  id,
  current,
}: {
  id: string
  current: keyof typeof sections
}) {
  const copy = useMapContent()
  return (
    <nav
      aria-label={copy.navigation}
      className="mx-auto flex w-full max-w-[90rem] shrink-0 gap-5 border-b"
    >
      {Object.entries(sections).map(([key, path]) => (
        <Link
          key={key}
          to={path(id)}
          // Chỉ phân tích đã có xếp hạng mới có thanh này: trang kia giữ thanh trong lúc tải.
          state={{ ranked: true }}
          aria-current={current === key ? 'page' : undefined}
          className="rounded-sm border-b-2 border-transparent px-1 py-3 text-sm font-medium text-ink-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:text-foreground"
        >
          {copy[key as keyof typeof sections]}
        </Link>
      ))}
    </nav>
  )
}
