import { ArrowDown, ArrowUp } from 'lucide-react'
import { Stats, type Stat } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { useAdminContent } from '@/features/admin/content'
import { adminDate, duration, citationRate, usd } from '@/features/admin/format'
import { useSiteContent } from '@/config/siteContent'
import type { AdminMetrics, Range } from '@/types/admin.types'
import { useLanguage } from '@/hooks/useLanguage'
import { localTime } from '@/utils/workspaceTime'
import { AdminLink } from './AdminLink'

export function Indicators({ data, range }: { data: AdminMetrics; range: Range }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { ui } = useSiteContent()
  const { quality, previous, graph } = data
  const blank = (label: string) => ({ label, note: ui.empty, value: '—' })
  function stat(
    label: string,
    note: string,
    value: number | null | undefined,
    prior: number | null | undefined,
    format: (n: number) => string,
  ): Stat {
    if (value == null) return blank(label)
    const Icon = value > Number(prior) ? ArrowUp : ArrowDown
    const foot =
      prior == null ? undefined : format(value) === format(prior) ? (
        t.same
      ) : (
        <>
          <Icon aria-hidden className="size-3 shrink-0" />
          {value > prior ? t.up : t.down} {format(prior)}
        </>
      )
    return { label, note, value: format(value), foot }
  }
  const seconds = (ms: number) => duration(ms, t.seconds)
  const rows = [
    stat(
      t.cited,
      t.target,
      citationRate(quality.citations),
      previous && citationRate(previous.citations),
      (n) => n.toFixed(1) + '%',
    ),
    stat(t.duration, t.median, quality.durationMs?.median, previous?.durationMs?.median, seconds),
    stat(t.p95, t.faster, quality.durationMs?.p95, previous?.durationMs?.p95, seconds),
    stat(t.average, t.paid, quality.averageCostUsd, previous?.averageCostUsd, usd),
  ]
  const checked = graph && t.checked + ' ' + localTime(graph.checkedAt)
  return (
    <>
      <Panel
        className="md:col-span-2"
        title={t.ai}
        note={previous && t.compare + ' ' + t.previous(t.ranges[range]).toLowerCase() + '.'}
        action={
          <AdminLink page="adminAi" more suffix={'?range=' + range}>
            {t.detail}
          </AdminLink>
        }
      >
        <Stats className="grid-cols-2" rows={rows} />
      </Panel>
      <Panel
        className="md:col-span-2"
        title={t.graph}
        note={graph && t.asOf + ' ' + adminDate(graph.asOf, lang, true) + '.'}
        action={
          <AdminLink page="adminGraph" more>
            {t.detail}
          </AdminLink>
        }
      >
        <Stats
          className="grid-cols-2"
          rows={
            graph
              ? [
                  {
                    label: t.coverage,
                    note: t.revenue,
                    value: graph.companies.complete + '/' + graph.companies.total,
                    foot: t.remaining(graph.companies.total - graph.companies.complete),
                  },
                  {
                    label: t.edges,
                    note: t.between(graph.nodes),
                    value: graph.edges,
                    foot: t.evidence,
                  },
                  {
                    label: t.checks.NO_EVIDENCE,
                    note: t.zero,
                    value: graph.checks.find((c) => c.kind === 'NO_EVIDENCE')?.count ?? '—',
                    foot: checked,
                  },
                  {
                    label: t.discrepancy,
                    note: t.over,
                    value: graph.checks.find((c) => c.kind === 'REVENUE_OVER_100')?.count ?? '—',
                    foot: checked,
                  },
                ]
              : [t.coverage, t.edges, t.checks.NO_EVIDENCE, t.discrepancy].map(blank)
          }
        />
      </Panel>
    </>
  )
}
