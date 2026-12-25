import { Changes } from '@/components/common/Changes'
import { Modal } from '@/components/common/Modal'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useResource } from '@/hooks/useResource'
import type { Guide, GuideDetail, GuideTask } from '@/types/guide.types'
import { diffGuide, overlapping, rebase } from './changes'
import { useGuideContent } from './content'
import { fieldLabel } from './format'
import { getGuide } from './guideApi'

/** Người khác vừa lưu: giữ bản đang sửa, cho xem khác gì rồi mới ghép lên bản mới. */
export function ConflictDialog({
  task,
  base,
  guide,
  restoring,
  onClose,
  onContinue,
}: {
  task: GuideTask
  /** Phiên bản người dùng bắt đầu sửa. */
  base: Guide
  guide: Guide
  /** Đang lấy lại một phiên bản cũ thì giữ trọn nội dung đó, không ghép. */
  restoring: boolean
  onClose: () => void
  onContinue: (latest: GuideDetail, guide: Guide) => void
}) {
  const t = useGuideContent()
  const { data, error, reload } = useResource(() => getGuide(task))
  const theirs = data?.versions.find((v) => v.version === data.current)?.guide
  const next = theirs && (restoring ? guide : rebase(task, base, guide, theirs))
  const overlap = theirs && !restoring ? overlapping(task, base, guide, theirs) : []
  const mine = theirs && next ? diffGuide(t, task, theirs, next) : []
  return (
    <Modal
      title={t.conflict.title}
      about={t.conflict.about}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t.conflict.later}
          </Button>
          <Button
            type="button"
            disabled={!data || !next}
            onClick={() => data && next && onContinue(data, next)}
          >
            {t.conflict.keep}
          </Button>
        </>
      }
    >
      {data && theirs ? (
        <>
          <section className="flex flex-col gap-1.5">
            <h3 className="font-medium">{t.conflict.theirs(data.current)}</h3>
            <Changes list={diffGuide(t, task, base, theirs)} />
          </section>
          <section className="flex flex-col gap-1.5">
            <h3 className="font-medium">{t.conflict.mine(data.current)}</h3>
            {mine.length > 0 ? <Changes list={mine} /> : <p>{t.conflict.nothing}</p>}
          </section>
          {overlap.length > 0 && (
            <p className="rounded-lg border p-3">
              {t.conflict.overlap(overlap.map((key) => fieldLabel(t, task, key)).join(', '))}
            </p>
          )}
        </>
      ) : error !== undefined ? (
        <ReadError error={error} reload={reload} />
      ) : (
        <div aria-busy="true" className="flex flex-col gap-2">
          <span role="status" className="text-ink-muted">
            {t.conflict.loading}
          </span>
          <Skeleton className="h-24 bg-foreground/10" />
        </div>
      )}
    </Modal>
  )
}
