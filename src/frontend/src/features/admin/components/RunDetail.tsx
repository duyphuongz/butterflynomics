import { Fragment, type ReactNode } from 'react'
import { CircleAlert, LockKeyhole } from 'lucide-react'
import { Chip, None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { useAdminContent } from '@/features/admin/content'
import { adminDate, claims, modelName } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import { groupedNumber } from '@/utils/groupedNumber'
import type { AdminRun } from '@/types/admin.types'
import { AdminLink } from './AdminLink'

type Step = AdminRun['steps'][number]
type Content = NonNullable<AdminRun['content']>
type Fact = [string, ReactNode]

function Facts({ rows }: { rows: Fact[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 p-4 @md:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="font-medium">{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

function Measurements({
  item,
  run,
  content,
}: {
  item: Step
  run: AdminRun
  content: Content | null
}) {
  const t = useAdminContent()
  const lang = useLanguage()
  const { step, counts: c, model, tokens, promptVersion, calls } = item
  const { citations, graphAsOf } = run
  if (step === 'READ')
    return (
      <Facts
        rows={[
          ...(content ? [[t.origin, t.source(content.clusterSize)] as Fact] : []),
          [
            t.length,
            c.characters != null ? groupedNumber(c.characters, lang) + ' ' + t.characters : null,
          ],
          [t.by, t.noLlm],
        ]}
      />
    )
  if (step === 'PROPAGATE')
    return (
      <Facts
        rows={[
          [t.by, t.automatic],
          [t.graphDate, graphAsOf && adminDate(graphAsOf, lang, true)],
          [t.configuration, run.configVersion],
          [
            t.iterations,
            c.iterations == null
              ? null
              : c.iterations +
                (c.converged == null ? '' : ', ' + (c.converged ? t.converged : t.notConverged)),
          ],
          [t.impacted, c.nodes],
          [t.traversed, c.edges],
        ]}
      />
    )
  if (step === 'VERIFY')
    return (
      <Facts
        rows={[
          [t.by, t.automatic],
          [
            t.valid,
            citations ? citations.cited + '/' + claims(citations) + ' ' + t.sentences : null,
          ],
          [t.speculative, citations?.speculative],
          [t.removed, citations?.dropped],
        ]}
      />
    )
  const rows: Fact[] = [
    [t.model, model && modelName(t.models, model)],
    [t.prompt, promptVersion && t.steps[step] + ' ' + promptVersion],
    [
      t.callCount,
      calls +
        (item.status === 'RUNNING'
          ? t.pending
          : item.error?.code === 'LLM_RATE_LIMIT'
            ? t.rejected
            : ''),
    ],
    [t.tokens, tokens && groupedNumber(tokens.in, lang) + ' / ' + groupedNumber(tokens.out, lang)],
  ]
  if (step === 'EXTRACT') {
    rows.push(
      [
        t.format,
        c.validAttempt == null
          ? null
          : c.validAttempt === 1
            ? t.firstTry
            : t.attempt + ' ' + c.validAttempt,
      ],
      [
        t.linked,
        c.linked != null && c.mentions != null ? [c.linked, t.outOf, c.mentions].join(' ') : null,
      ],
    )
  } else rows.push([t.excerpts, c.evidence])
  return <Facts rows={rows} />
}

function ArticleData({ step, content }: { step: Step['step']; content: Content }) {
  const t = useAdminContent()
  if (step === 'EXTRACT' && content.links.length)
    return (
      <div className="border-t">
        <Grid
          caption={t.mapping}
          cols={[{ head: t.mention }, { head: t.node }, { head: t.score, end: true }]}
          rows={content.links.map(({ mention, node, score }, i) => ({
            key: String(i),
            cells: [
              mention,
              node ? (
                <AdminLink page="adminNode" id={node.id}>
                  {node.name}
                </AdminLink>
              ) : (
                t.missingNode
              ),
              score?.toFixed(2) ?? '—',
            ],
          }))}
        />
      </div>
    )
  if (step === 'PROPAGATE' && content.topNodes.length)
    return (
      <p className="border-t p-4">
        {t.top}:{' '}
        {content.topNodes.map(({ id, name }, i) => (
          <Fragment key={id}>
            {i > 0 ? ', ' : ''}
            <AdminLink page="adminNode" id={id}>
              {name}
            </AdminLink>
          </Fragment>
        ))}
        .
      </p>
    )
  if (step === 'VERIFY' && content.uncited.length)
    return (
      <div className="border-t p-4">
        <h3 className="font-medium">{t.uncited}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {content.uncited.map(({ text, dropped }, i) => (
            <li key={i}>
              {text}{' '}
              <span className="text-xs text-ink-muted">
                ({dropped ? t.removed : t.speculation})
              </span>
            </li>
          ))}
        </ul>
      </div>
    )
  return null
}

export function RunDetail({ run, item }: { run: AdminRun; item: Step }) {
  const t = useAdminContent()
  const content = run.origin === 'SYSTEM' ? run.content : null
  const { status, error } = item
  return (
    <>
      {error && (
        <p role="alert" className="flex items-start gap-2 border-b p-4">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 dark:text-destructive" />
          <span>
            <Chip>{error.code}</Chip>
            <br />
            {error.message} {t.tried(item.retries + 1)}
          </span>
        </p>
      )}
      {status === 'WAITING' || status === 'SKIPPED' ? (
        <None>{status === 'SKIPPED' ? t.stopped : t.waiting}</None>
      ) : (
        <>
          <Measurements item={item} run={run} content={content} />
          {content && <ArticleData step={item.step} content={content} />}
        </>
      )}
      {run.origin === 'USER' && (
        <p className="flex items-start gap-2 border-t p-4 text-ink-muted">
          <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t.privateNote}
        </p>
      )}
    </>
  )
}
