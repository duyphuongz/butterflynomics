import { Bad, Chip, None } from '@/components/common/Feedback'
import { Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { useSiteContent } from '@/config/siteContent'
import { useAdminContent } from '@/features/admin/content'
import { adminDate } from '@/features/admin/format'
import { getAdminNode } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import type { AdminNode } from '@/types/admin.types'
import { AdminBack, AdminLink } from './AdminLink'
import { AdminLoading } from './AdminLoading'
import { NodeAround } from './NodeAround'
import { NodeRelationships } from './NodeRelationships'
import { NodeSearch } from './NodeSearch'

function NodePanels({ node }: { node: AdminNode }) {
  const t = useAdminContent()
  const sorted = node.edges.toSorted((a, b) => (b.weight ?? -1) - (a.weight ?? -1))
  return (
    <>
      {node.revenueShare !== null && node.revenueShare > 1 && (
        <p role="alert" className="rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
          <Bad>{t.overTotal(Number((node.revenueShare * 100).toFixed(2)))}</Bad> {t.compareSource}
        </p>
      )}
      <NodeAround node={node} sorted={sorted} />
      <NodeRelationships name={node.name} edges={sorted} />
      <Panel title={t.nodeRuns} note={t.systemOnly}>
        {node.analyses.length ? (
          <p className="flex flex-wrap gap-2 p-4">
            {node.analyses.map(({ id }) => (
              <AdminLink key={id} page="adminAnalysis" id={id}>
                <Chip>{id}</Chip>
              </AdminLink>
            ))}
          </p>
        ) : (
          <None>{t.noNodeRuns}</None>
        )}
      </Panel>
    </>
  )
}

export function AdminNodePage({ id }: { id: string }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { SAMPLE_LABEL } = useSiteContent()
  const { data, status, error, reload } = useResource(() => getAdminNode(id))
  const missing = error instanceof ApiError && error.status === 404
  return (
    <div className="@container flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <AdminBack page="adminNode" />
      <Title
        key={data?.id}
        title={data?.name ?? t.entity}
        note={
          data &&
          [
            t.nodeKinds[data.kind],
            data.ticker,
            data.group,
            t.asOf + ' ' + adminDate(data.asOf, lang, true),
          ]
            .filter(Boolean)
            .join(' · ')
        }
        side={data && <NodeSearch />}
      />
      {status === 'loading' && (
        <AdminLoading spans={['col-span-full', 'col-span-full', 'col-span-full']} />
      )}
      {missing ? (
        <Panel title={t.nodeMissing}>
          <None>{t.unknownNode}</None>
        </Panel>
      ) : error !== undefined ? (
        <ReadError error={error} reload={reload} />
      ) : (
        data && <NodePanels node={data} />
      )}
    </div>
  )
}
