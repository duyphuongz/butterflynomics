import { Changes } from '@/components/common/Changes'
import { None } from '@/components/common/Feedback'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { useSiteContent } from '@/config/siteContent'
import { AdminHeader } from '@/features/admin/components/AdminHeader'
import { AdminLink } from '@/features/admin/components/AdminLink'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { useAdminContent } from '@/features/admin/content'
import { getProviders } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import type { ProviderId } from '@/types/provider.types'
import { groupedNumber } from '@/utils/groupedNumber'
import { useProviderCopy } from './content'
import { logEntry, mask, stamp } from './fields'
import { useResumeRefresh } from './useResumeRefresh'
import { ProviderStatus } from './ProviderStatus'

export function AdminApi() {
  const t = useProviderCopy()
  const admin = useAdminContent()
  const { edit } = useSiteContent()
  const lang = useLanguage()
  const resource = useResource(getProviders)
  const { data, status } = resource
  useResumeRefresh(data?.providers ?? [], resource.reload)
  const link = (id: ProviderId) => (
    <AdminLink page="adminProvider" id={id}>
      {t.names[id]}
    </AdminLink>
  )
  return (
    <>
      <AdminHeader title={admin.api} note={t.note} resource={resource} />
      {status === 'loading' && <AdminLoading spans={['col-span-full', 'col-span-full']} />}
      {data && (
        <div className="grid shrink-0 gap-4">
          <Panel title={t.connected} note={t.hint} className="[&_th]:[overflow-wrap:normal]">
            {data.providers.length ? (
              <Grid
                caption={t.connected}
                cols={[
                  { head: t.api },
                  { head: t.use, minor: true },
                  { head: t.key, minor: true },
                  { head: t.todayLimit, end: true, minor: true },
                  { head: t.last, end: true, minor: true },
                  { head: admin.state },
                ]}
                rows={data.providers.map((p) => {
                  const key = p.key ? (
                    <span className="font-mono whitespace-nowrap">{mask(p.key.last4)}</span>
                  ) : p.keyRequired ? (
                    t.noKey
                  ) : (
                    t.optional
                  )
                  const last = p.lastSuccessAt ? stamp(p.lastSuccessAt, lang) : '—'
                  const calls =
                    groupedNumber(p.callsToday, lang) + ' / ' + groupedNumber(p.perDay, lang)
                  return {
                    key: p.id,
                    cells: [
                      link(p.id),
                      t.uses[p.id],
                      key,
                      <span className="whitespace-nowrap">{calls}</span>,
                      <span className="whitespace-nowrap">{last}</span>,
                      <ProviderStatus provider={p} />,
                    ],
                    sub: (
                      <>
                        {t.uses[p.id]}
                        <br />
                        {t.todayLimit}: <span className="whitespace-nowrap">{calls}</span>
                        <br />
                        {t.key}: {key} · {t.last}: {last}
                      </>
                    ),
                  }
                })}
              />
            ) : (
              <None />
            )}
          </Panel>
          <Panel title={t.recent} note={t.log}>
            {data.changes.length ? (
              <Grid
                caption={t.recent}
                cols={[{ head: admin.at }, { head: t.api, minor: true }, { head: t.change }]}
                rows={data.changes.map((h) => {
                  const entry = logEntry(h, t, lang)
                  return {
                    key: h.id,
                    sub: link(h.provider),
                    cells: [
                      entry.at,
                      link(h.provider),
                      entry.changes ? <Changes list={entry.changes} /> : entry.title,
                    ],
                  }
                })}
              />
            ) : (
              <None>{edit.empty}</None>
            )}
          </Panel>
        </div>
      )}
    </>
  )
}
