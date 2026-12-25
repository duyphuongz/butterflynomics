import { Bad, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Stats, ShareBars } from '@/components/common/Metrics'
import { Panel } from '@/components/common/Panel'
import { useAdminContent } from '@/features/admin/content'
import { adminDate, claims, duration, modelName, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminAi, Range } from '@/types/admin.types'

export function Pipeline({ data }: { data: AdminAi }) {
  const t = useAdminContent()
  return (
    <Panel
      title={t.pipeline}
      note={data.runs.total ? t.summary(data.runs) : undefined}
      className="xl:col-span-2 [&_th]:[overflow-wrap:normal]"
    >
      {data.runs.total ? (
        <Grid
          caption={t.pipelineCaption}
          cols={[
            { head: t.step },
            { head: t.by, minor: true },
            { head: t.inputs, end: true, minor: true },
            { head: t.errors, end: true },
            { head: t.retries, end: true, minor: true },
            { head: t.time, end: true },
            { head: t.fee, end: true, minor: true },
          ]}
          rows={data.steps.map((p, i) => {
            const by = p.model
              ? modelName(t.models, p.model)
              : p.step === 'READ'
                ? t.noLlm
                : t.algorithm
            const cost = p.model ? usd(p.costUsd) : '—'
            return {
              key: p.step,
              sub: [by, t.articles(p.in), t.retryCount(p.retries), ...(p.model ? [cost] : [])].join(
                ' · ',
              ),
              cells: [
                i + 1 + '. ' + t.steps[p.step],
                by,
                p.in,
                p.failed ? <Bad>{p.failed}</Bad> : 0,
                p.retries,
                <span className="whitespace-nowrap">{duration(p.medianMs, t.seconds)}</span>,
                cost,
              ],
            }
          })}
        />
      ) : (
        <None />
      )}
    </Panel>
  )
}

export function Outcomes({ data, range }: { data: AdminAi; range: Range }) {
  const t = useAdminContent()
  const totals = data.citationSeries.reduce(
    (sum, c) => ({
      cited: sum.cited + c.cited,
      speculative: sum.speculative + c.speculative,
      dropped: sum.dropped + c.dropped,
    }),
    { cited: 0, speculative: 0, dropped: 0 },
  )
  const count = claims(totals)
  const tasks = {
    WRITE: t.steps.WRITE,
    EXTRACT: t.steps.EXTRACT,
    NEWS_SUMMARY: t.summaryTask,
    NEWS_FILTER: t.filterTask,
  }
  const total = data.costs.reduce((sum, c) => sum + c.costUsd, 0)
  const calls = data.costs.reduce((sum, c) => sum + c.calls, 0)
  return (
    <div className="grid min-w-0 content-start gap-4">
      <Panel title={count ? count + ' ' + t.breakdown : t.claimTitle} note={t.afterVerify}>
        {count ? (
          <ShareBars
            label={t.verification}
            rows={(
              [
                [t.valid, totals.cited],
                [t.speculative, totals.speculative],
                [t.dropped, totals.dropped],
              ] as const
            ).map(([label, n]) => ({ label, value: (n / count) * 100, text: String(n) }))}
          />
        ) : (
          <None />
        )}
      </Panel>
      <Panel
        id="cost"
        title={t.byStep}
        note={calls ? t.costNote(usd(total), t.calls(calls), t.ranges[range]) : undefined}
      >
        {calls ? (
          <ShareBars
            label={t.byStep}
            rows={data.costs.map((c) => ({
              key: c.task + '-' + c.model,
              label: tasks[c.task],
              note:
                (Object.hasOwn(t.models, c.model)
                  ? modelName(t.models, c.model).toLowerCase()
                  : c.model) +
                ' · ' +
                t.calls(c.calls),
              value: total ? (c.costUsd / total) * 100 : 0,
              text: usd(c.costUsd),
            }))}
          />
        ) : (
          <None />
        )}
      </Panel>
    </div>
  )
}

const percent = (n: number) => Number((n * 100).toFixed(1)) + '%'
export function Evaluations({ rows }: { rows: AdminAi['evaluations'] }) {
  const t = useAdminContent()
  const lang = useLanguage()
  return (
    <Panel title={t.evaluations} note={t.evalNote} className="xl:col-span-2">
      {rows.length ? (
        <Stats
          className="@[480px]:grid-cols-2 @4xl:grid-cols-4"
          rows={rows.map(({ target, result }) => {
            const measures = []
            if (result?.accuracy != null) measures.push(percent(result.accuracy) + ' ' + t.accuracy)
            if (result?.precision != null)
              measures.push(t.precision + ' ' + percent(result.precision))
            if (result?.recall != null) measures.push(t.recall + ' ' + percent(result.recall))
            return {
              label: t.targets[target],
              note: result
                ? t.articles(result.sample) +
                  ', ' +
                  t.sampleDate +
                  ' ' +
                  adminDate(result.at, lang, true)
                : t.needLabels,
              value: <span className="text-base">{measures.join(', ') || t.unmeasured}</span>,
            }
          })}
        />
      ) : (
        <None />
      )}
    </Panel>
  )
}
