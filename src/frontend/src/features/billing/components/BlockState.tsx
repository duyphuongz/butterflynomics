import { ReadError } from '@/components/common/ReadError'
import { Skeleton } from '@/components/ui/skeleton'
import type { ResourceState } from '@/hooks/useResource'

/** Trạng thái tải và lỗi của một khối cần một hay nhiều nguồn. "Thử lại" chỉ tải nguồn lỗi. */
export function BlockState({ of }: { of: ResourceState<unknown>[] }) {
  const failed = of.filter((resource) => resource.error !== undefined)
  const loading = of.some((resource) => resource.status === 'loading')
  return (
    <>
      {failed.length > 0 && (
        <div className="p-4">
          <ReadError
            error={failed[0].error}
            reload={() => failed.forEach((resource) => resource.reload())}
          />
        </div>
      )}
      {loading && (
        <div aria-busy="true" className="space-y-3 p-4">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}
    </>
  )
}
