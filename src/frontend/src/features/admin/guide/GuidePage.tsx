import { None } from '@/components/common/Feedback'
import { Back, Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { useResource } from '@/hooks/useResource'
import type { GuideTask } from '@/types/guide.types'
import { useGuideContent } from './content'
import { getGuide } from './guideApi'
import { GuideEditor } from './GuideEditor'
import { taskFromSlug } from './tasks'

function Missing() {
  const t = useGuideContent()
  return (
    <>
      <Back to={ROUTES.adminGuide}>{t.title}</Back>
      <Title title={t.title} />
      <Panel title={t.missing}>
        <None>{t.unknown}</None>
      </Panel>
    </>
  )
}

function Task({ task }: { task: GuideTask }) {
  const t = useGuideContent()
  const { data, status, error, reload, replace } = useResource(() => getGuide(task))
  if (data) return <GuideEditor task={task} detail={data} replace={replace} />
  return (
    <>
      <Back to={ROUTES.adminGuide}>{t.title}</Back>
      <Title title={t.tasks[task].name} note={t.tasks[task].about} />
      {status === 'loading' && <AdminLoading spans={['', '']} />}
      {error !== undefined && <ReadError error={error} reload={reload} />}
    </>
  )
}

export function GuidePage({ slug }: { slug: string | undefined }) {
  const { SAMPLE_LABEL } = useSiteContent()
  const task = taskFromSlug(slug)
  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      {task ? <Task task={task} /> : <Missing />}
    </div>
  )
}
