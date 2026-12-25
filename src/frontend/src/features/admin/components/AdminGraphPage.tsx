import { CircleCheck } from 'lucide-react'
import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { ShareBars, Stats } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { useSiteContent } from '@/config/siteContent'
import { useAdminContent } from '@/features/admin/content'
import { adminDate } from '@/features/admin/format'
import { getAdminGraph } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import type { AdminGraph } from '@/types/admin.types'
import { localTime } from '@/utils/workspaceTime'
import { AdminHeader } from './AdminHeader'
import { AdminLink } from './AdminLink'
import { AdminLoading } from './AdminLoading'

function Entity({ id, name }: { id: string; name: string }) {
  return (
    <AdminLink page="adminNode" id={id}>
      {name}
    </AdminLink>
  )
}

function Checks({ data }: { data: AdminGraph }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const labels = {
    NO_EVIDENCE: t.noEvidence,
    NO_KNOWN_AT: t.noDate,
    REVENUE_OVER_100: t.over,
    ORPHAN: t.checks.ORPHAN,
  }
  const checked = adminDate(data.checkedAt, lang) + ', ' + localTime(data.checkedAt)
  return (
    <Panel title={t.dataChecks} note={t.checkNote(checked)} className="col-span-full">
      <Stats
        className="grid-cols-2 @4xl:grid-cols-4"
        rows={data.checks.map(({ kind, count, nodes }) => ({
          label: labels[kind],
          note: count ? t.review : t.passed,
          value: count ? (
            <Bad>{count}</Bad>
          ) : (
            <span className="flex items-center gap-1.5">
              <CircleCheck aria-hidden className="size-4 text-primary dark:text-positive" />
              {count}
            </span>
          ),
          foot:
            count > 0 && nodes.length ? (
              <span>
                {nodes.slice(0, 5).map((node, i) => (
                  <span key={node.id}>
                    {i > 0 && ', '}
                    <Entity {...node} />
                  </span>
                ))}
              </span>
            ) : null,
        }))}
      />
    </Panel>
  )
}

function Sources({ data }: { data: AdminGraph }) {
  const t = useAdminContent()
  return (
    <Panel title={t.edgeTotal(data.edges)} note={t.bySource}>
      <Grid
        caption={t.sourceTable}
        cols={[
          { head: t.relationship },
          { head: t.xbrl, end: true, minor: true },
          { head: t.llm, end: true, minor: true },
          { head: t.byHand, end: true, minor: true },
          { head: t.total, end: true },
        ]}
        rows={data.edgesByType.map(({ type, xbrl, llm, manual }) => ({
          key: type,
          sub: [t.xbrl + ' ' + xbrl, t.llm + ' ' + llm, t.byHand.toLowerCase() + ' ' + manual].join(
            ' · ',
          ),
          cells: [t.edgeTypes[type], xbrl, llm, manual, xbrl + llm + manual],
        }))}
      />
    </Panel>
  )
}

function Weakest({ rows }: { rows: AdminGraph['weakest'] }) {
  const t = useAdminContent()
  return (
    <Panel title={t.weakest} note={rows.length ? t.selectName : undefined}>
      {rows.length ? (
        <Grid
          caption={t.weakestTable}
          cols={[
            { head: t.from },
            { head: t.edge, minor: true },
            { head: t.destination },
            { head: t.confidence, end: true },
          ]}
          rows={rows.map(({ from, to, type, confidence }, i) => ({
            key: [from.id, type, to.id, i].join('/'),
            sub: t.edgeTypes[type],
            cells: [
              <Entity {...from} />,
              t.edgeTypes[type],
              <Entity {...to} />,
              confidence.toFixed(2),
            ],
          }))}
        />
      ) : (
        <None />
      )}
    </Panel>
  )
}

function Missing({ rows }: { rows: AdminGraph['missing'] }) {
  const t = useAdminContent()
  return (
    <Panel title={t.missing} note={t.systemWeek}>
      {rows.length ? (
        <Grid
          caption={t.missingTable}
          cols={[{ head: t.name }, { head: t.kind }, { head: t.articleCount, end: true }]}
          rows={rows.map(({ name, kind, analyses }) => ({
            key: kind + name,
            cells: [name, t.nodeKinds[kind], analyses],
          }))}
        />
      ) : (
        <None />
      )}
    </Panel>
  )
}

function GraphPanels({ data }: { data: AdminGraph }) {
  const t = useAdminContent()
  const llm = data.edgesByType.reduce((sum, row) => sum + row.llm, 0)
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Checks data={data} />
      <Sources data={data} />
      <Panel title={t.coverage} note={t.groupNote(data.companies.complete, data.companies.total)}>
        {data.coverage.length ? (
          <ShareBars
            label={t.groups}
            rows={data.coverage.map(({ group, complete, total }) => ({
              label: group,
              value: total ? (100 * complete) / total : 0,
              text: complete + '/' + total,
            }))}
          />
        ) : (
          <None />
        )}
      </Panel>
      <Panel title={t.confidenceTitle(llm)} note={t.confidenceNote}>
        {llm ? (
          <ShareBars
            label={t.distribution}
            rows={data.confidence.map(({ from, to, count }) => ({
              label: [from.toFixed(1), t.to, to.toFixed(1)].join(' '),
              value: (100 * count) / llm,
              text: String(count),
            }))}
          />
        ) : (
          <None />
        )}
      </Panel>
      <Weakest rows={data.weakest} />
      <Panel title={t.nodes(data.nodes)} note={t.byKind}>
        <ShareBars
          label={t.nodeCount}
          rows={data.nodesByKind.map(({ kind, count }) => ({
            label: t.nodeKinds[kind],
            value: (100 * count) / data.nodes,
            text: String(count),
          }))}
        />
      </Panel>
      <Missing rows={data.missing} />
    </div>
  )
}

export function AdminGraphPage() {
  const t = useAdminContent()
  const { ui } = useSiteContent()
  const lang = useLanguage()
  const resource = useResource(getAdminGraph)
  const { data, status } = resource
  return (
    <>
      <AdminHeader
        title={t.graph}
        note={data && t.asOf + ' ' + adminDate(data.asOf, lang, true)}
        resource={resource}
      />
      {status === 'loading' && <AdminLoading spans={['col-span-full', '', '', '', '', '', '']} />}
      {data &&
        (data.nodes ? (
          <GraphPanels data={data} />
        ) : (
          <Panel title={ui.empty}>
            <None>{t.graphEmpty}</None>
          </Panel>
        ))}
    </>
  )
}
