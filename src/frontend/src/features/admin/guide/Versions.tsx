import { CircleCheck } from 'lucide-react'
import type { Change } from '@/components/common/Changes'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { useLanguage } from '@/hooks/useLanguage'
import type { GuideTask, GuideVersion } from '@/types/guide.types'
import { diffGuide } from './changes'
import { useGuideContent, type GuideCopy } from './content'
import { changedFields } from './draft'
import { changedAt, qualityText } from './format'

/** Như bản mẫu: chỗ thêm chỉ hiện chữ mới, chỗ bỏ ghi "đã bỏ". */
function Diff({ t, list }: { t: GuideCopy; list: Change[] }) {
  const { edit } = useSiteContent()
  return (
    <ul className="space-y-1">
      {list.map(({ label, from, to }) => (
        <li key={label}>
          <span className="font-medium">{label}:</span>{' '}
          {from !== t.none && (
            <>
              <span className="text-ink-muted line-through">{from}</span>{' '}
            </>
          )}
          {to === t.none ? (
            <span className="text-ink-muted">{t.versions.removed}</span>
          ) : (
            <>
              <span className="sr-only">{from === t.none ? t.versions.added : edit.to} </span>
              {to}
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Mới nhất trước. Lịch sử chỉ ghi thêm nên chỉ có "Dùng lại", không có xóa hay sửa. */
export function Versions({
  task,
  current,
  versions,
  onReuse,
}: {
  task: GuideTask
  current: number
  versions: GuideVersion[]
  onReuse: (version: GuideVersion) => void
}) {
  const t = useGuideContent()
  const language = useLanguage()
  const live = versions.find((v) => v.version === current) ?? versions[0]
  return (
    <Panel title={t.versions.title} note={t.versions.note}>
      <ol className="divide-y">
        {versions.map((v, i) => {
          const previous = versions[i + 1]
          const changes = previous ? diffGuide(t, task, previous.guide, v.guide) : []
          const same = changedFields(task, live.guide, v.guide).length === 0
          return (
            <li
              key={v.version}
              aria-label={t.version(v.version)}
              className="flex flex-col gap-1 px-4 py-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="flex flex-wrap items-center gap-x-2">
                    <span className="font-medium">{t.version(v.version)}</span>
                    {v.version === current && (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <CircleCheck aria-hidden className="size-3.5 dark:text-positive" />
                        {t.versions.live}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {changedAt(t, v.at, language) + ' · ' + qualityText(t, task, v.quality)}
                  </p>
                  {v.restoredFrom !== null && (
                    <p className="text-xs text-ink-muted">
                      {t.versions.restoredFrom(v.restoredFrom)}
                    </p>
                  )}
                </div>
                {v.version !== current &&
                  (same ? (
                    <span className="text-xs text-ink-muted">{t.versions.sameAsLive}</span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={t.versions.reuseLabel(v.version)}
                      onClick={() => onReuse(v)}
                    >
                      {t.versions.reuse}
                    </Button>
                  ))}
              </div>
              {changes.length > 0 && <Diff t={t} list={changes} />}
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}
