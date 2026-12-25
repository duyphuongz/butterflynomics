import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { useAdminContent } from '@/features/admin/content'
import { adminDate } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { AdminNode } from '@/types/admin.types'
import { AdminLink } from './AdminLink'

type Edge = AdminNode['edges'][number]
const limit = 20

function Evidence({ evidence: { quote, document, url } }: { evidence: Edge['evidence'] }) {
  return (
    <blockquote className="border-l-2 pl-3">
      {quote}
      <footer className="mt-1 text-xs text-ink-muted">
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm text-(--link) underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring dark:text-chart-3"
          >
            {document}
          </a>
        ) : (
          document
        )}
      </footer>
    </blockquote>
  )
}

export function NodeRelationships({ name, edges }: { name: string; edges: Edge[] }) {
  const t = useAdminContent()
  const lang = useLanguage()
  const [open, setOpen] = useState<string>()
  const [all, setAll] = useState(false)
  return (
    <Panel title={t.relationships} note={edges.length ? t.edgeHint : undefined}>
      {!edges.length ? (
        <None />
      ) : (
        <Grid
          caption={t.edgeCaption(name)}
          cols={[
            { head: t.edge },
            { head: t.withNode },
            { head: t.weight, end: true },
            { head: t.channel, minor: true },
            { head: t.validFrom, minor: true },
            { head: t.published, minor: true },
            { head: t.extractor, minor: true },
            { head: t.confidence, end: true, minor: true },
          ]}
          rows={(all ? edges : edges.slice(0, limit)).map((edge) => {
            const { id, type, direction, channel, sign, extractor, other, evidence } = edge
            const expanded = open === id
            const incoming = direction === 'IN'
            const source = extractor === 'MANUAL' ? t.byHand : extractor
            const route = channel
              ? channel + (sign === null ? '' : sign === 1 ? ' (+)' : ' (−)')
              : '—'
            const valid = adminDate(edge.validFrom, lang, true)
            const known = adminDate(edge.knownAt, lang, true)
            const confidence = edge.confidence?.toFixed(2) ?? '—'
            return {
              key: id,
              sub: (
                <div className="space-y-0.5">
                  <div>
                    {incoming ? t.incoming : t.outgoing} · {route}
                  </div>
                  <div>
                    {t.validFrom} {valid}
                  </div>
                  <div>
                    {t.published} {known}
                  </div>
                  <div>
                    {source} · {t.confidence} {confidence}
                  </div>
                </div>
              ),
              cells: [
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? undefined : id)}
                  className="flex items-center gap-1 rounded-sm text-left font-medium focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span>
                    <span className="sr-only">{incoming ? t.incoming : t.outgoing} </span>
                    {incoming && <span aria-hidden>← </span>}
                    {t.edgeTypes[type]}
                    <span className="sr-only"> {other.name}</span>
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={'size-3.5 shrink-0 ' + (expanded ? 'rotate-180' : '')}
                  />
                </button>,
                <span className="block max-w-[28cqw] @[512px]:max-w-[18cqw]">
                  <AdminLink page="adminNode" id={other.id}>
                    {other.name}
                  </AdminLink>
                </span>,
                edge.weight?.toFixed(2) ?? '—',
                route,
                valid,
                known,
                source,
                confidence,
              ],
              detail: expanded ? <Evidence evidence={evidence} /> : null,
            }
          })}
        />
      )}
      {edges.length > limit && (
        <div className="border-t p-2 text-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={all}
            onClick={() => {
              setAll(!all)
              if (all) setOpen(undefined)
            }}
          >
            {all ? t.collapse : t.expand + ' ' + edges.length}
          </Button>
        </div>
      )}
    </Panel>
  )
}
