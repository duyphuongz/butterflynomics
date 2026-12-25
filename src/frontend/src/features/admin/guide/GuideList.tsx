import { Go, Title } from '@/components/common/PageHeader'
import { Grid } from '@/components/common/Grid'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { useGuideContent } from './content'
import { changedAt, qualityText } from './format'
import { getGuide, getGuides } from './guideApi'
import { Rules } from './Rules'
import { taskSlugs } from './tasks'

export function GuideList() {
  const t = useGuideContent()
  const language = useLanguage()
  const { SAMPLE_LABEL } = useSiteContent()
  const list = useResource(getGuides)
  // Danh sách không trả luật cố định. Luật giống nhau ở cả ba việc nên đọc từ một việc.
  const detail = useResource(() => getGuide('WRITE_REPORT'))
  const error = list.error ?? detail.error
  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <Title title={t.title} note={t.note} />
      {error !== undefined && (
        <ReadError
          error={error}
          reload={() => {
            list.reload()
            detail.reload()
          }}
        />
      )}
      {list.status === 'loading' && <AdminLoading spans={['xl:col-span-2']} />}
      {list.data && (
        <Panel title={t.listTitle} note={t.listNote}>
          <Grid
            caption={t.listCaption}
            cols={[
              { head: t.columns.task },
              { head: t.columns.does, minor: true },
              { head: t.columns.inUse },
              { head: t.columns.quality, minor: true },
              { head: t.columns.changed, minor: true, end: true },
            ]}
            rows={list.data.map(({ task, version, at, quality }) => {
              const copy = t.tasks[task]
              const measured = qualityText(t, task, quality)
              const changed = changedAt(t, at, language)
              return {
                key: task,
                sub: [copy.about, measured, t.columns.changed + ': ' + changed].join(' · '),
                cells: [
                  <Go to={ROUTES.adminGuide + '/' + taskSlugs[task]}>{copy.name}</Go>,
                  copy.about,
                  <span className="whitespace-nowrap">{t.version(version)}</span>,
                  measured,
                  changed,
                ],
              }
            })}
          />
        </Panel>
      )}
      {detail.data && <Rules rules={detail.data.rules} />}
    </div>
  )
}
