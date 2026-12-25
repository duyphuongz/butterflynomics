import { useEffect, useRef } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ReadError } from '@/components/common/ReadError'
import { useAdminContent } from '@/features/admin/content'
import { adminRange } from '@/features/admin/format'
import { getAdminAi } from '@/features/admin/services/adminApi'
import { useResource } from '@/hooks/useResource'
import type { RunFilter } from '@/types/admin.types'
import { AdminHeader } from './AdminHeader'
import { AdminLoading } from './AdminLoading'
import { Pipeline, Outcomes, Evaluations } from './AiMetrics'
import { AiRuns } from './AiRuns'
import { CitationTrend } from './CitationTrend'

export function AdminAi() {
  const t = useAdminContent()
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const range = adminRange(params)
  const value = params.get('filter')
  const filter: RunFilter = value === 'low' || value === 'failed' ? value : 'all'
  const resource = useResource(
    async () => ({ range, filter, ...(await getAdminAi(range, filter)) }),
    { key: range + filter, refreshEveryMs: 60000 },
  )
  const { data, status, error, reload } = resource
  const filtering = data?.range === range && data.filter !== filter
  // Chỉ cuộn khi mở từ liên kết. Đổi bộ lọc và tải lại giữ nguyên vị trí.
  const target = useRef(
    hash === '#cost' ? 'cost' : filter !== 'all' || value === 'all' ? 'runs' : '',
  )
  useEffect(() => {
    if (!data || !target.current) return
    document.getElementById(target.current)?.scrollIntoView({ block: 'start' })
    target.current = ''
  }, [data])
  return (
    <>
      <AdminHeader
        title={t.ai}
        note={t.aiNote}
        range={range}
        resource={filtering ? { ...resource, refreshing: false, error: undefined } : resource}
      />
      {status === 'loading' && (
        <AdminLoading
          spans={['col-span-full', 'xl:row-span-2', '', '', 'col-span-full', 'col-span-full']}
        />
      )}
      {data && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Pipeline data={data} />
          <CitationTrend data={data} range={data.range} />
          <Outcomes data={data} range={data.range} />
          <Evaluations rows={data.evaluations} />
          <AiRuns
            data={data}
            range={range}
            filter={filter}
            error={
              filtering && error !== undefined ? (
                <div className="p-4">
                  <ReadError error={error} reload={reload} />
                </div>
              ) : null
            }
          />
        </div>
      )}
    </>
  )
}
