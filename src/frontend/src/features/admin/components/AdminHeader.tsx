import { useSearchParams } from 'react-router-dom'
import { RotateCw } from 'lucide-react'
import { Title } from '@/components/common/PageHeader'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useSiteContent } from '@/config/siteContent'
import { useAdminContent } from '@/features/admin/content'
import type { AdminGraph, Range } from '@/types/admin.types'
import type { ProviderList } from '@/types/provider.types'
import type { ResourceState } from '@/hooks/useResource'
import { localTime } from '@/utils/workspaceTime'
import { NodeSearch } from './NodeSearch'

export function AdminHeader({
  title,
  note,
  range,
  resource,
}: {
  title: string
  note?: string
} & (
  | { range: Range; resource: ResourceState<{ range: Range; generatedAt: string }> }
  | { range?: never; resource: ResourceState<AdminGraph | ProviderList> }
)) {
  const { data, error, status, refreshing, reload } = resource
  const t = useAdminContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const [params, setParams] = useSearchParams()
  return (
    <>
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Title
        title={title}
        note={note}
        side={
          <div
            className={
              range
                ? 'flex flex-wrap items-center gap-2'
                : 'flex max-w-full items-center gap-2 max-sm:w-full'
            }
          >
            {data && 'nodes' in data && data.nodes > 0 && <NodeSearch />}
            {data && 'generatedAt' in data && (
              <span className="text-xs text-ink-muted">
                {t.updated} <time dateTime={data.generatedAt}>{localTime(data.generatedAt)}</time>
              </span>
            )}
            {range && (
              <Select
                value={range}
                onValueChange={(value) => {
                  const next = new URLSearchParams(params)
                  next.set('range', value)
                  setParams(next)
                }}
              >
                <SelectTrigger aria-label={t.range}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="end">
                  {Object.entries(t.ranges).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t.reload}
              disabled={refreshing || status === 'loading'}
              onClick={reload}
            >
              <RotateCw aria-hidden className={refreshing ? 'motion-safe:animate-spin' : ''} />
            </Button>
          </div>
        }
      />
      {error !== undefined && <ReadError error={error} reload={reload} />}
      {error !== undefined && range && data && 'range' in data && range !== data.range && (
        <p role="status" className="text-sm text-ink-muted">
          {t.showing} {t.ranges[data.range]}
        </p>
      )}
    </>
  )
}
