import { useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Review } from '@/components/common/Review'
import { usd } from '@/features/admin/format'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import type {
  Guide,
  GuideDetail,
  GuidePublishBody,
  GuideTask,
  GuideVersion,
} from '@/types/guide.types'
import { diffGuide } from './changes'
import { useGuideContent } from './content'
import { cleanGuide } from './draft'
import { fieldLabel } from './format'
import { previewGuide, publishGuide } from './guideApi'
import { guideFamilies, taskShape } from './tasks'
import { findWarnings } from './warnings'

/** Số token chênh mỗi lần gọi, trung bình các loại tin, từ đúng lời nhắc máy chủ ghép. */
async function extraTokens(task: GuideTask, from: Guide, to: Guide) {
  const families = taskShape[task].families ? guideFamilies : [null]
  const differences = await Promise.all(
    families.map(async (family) => {
      const [before, after] = await Promise.all([
        previewGuide(task, cleanGuide(from), family),
        previewGuide(task, cleanGuide(to), family),
      ])
      return after.tokens - before.tokens
    }),
  )
  return Math.round(differences.reduce((a, b) => a + b, 0) / differences.length)
}

export function PublishDialog({
  task,
  detail,
  base,
  guide,
  proof,
  onClose,
  onSaved,
  onConflict,
  onUntested,
}: {
  task: GuideTask
  detail: GuideDetail
  base: Guide
  guide: Guide
  /** Lấy lại phiên bản cũ, hoặc mã lần chạy thử của đúng nội dung này. */
  proof: { restoredFrom: number } | { testId: string }
  onClose: () => void
  onSaved: (version: GuideVersion) => void
  onConflict: () => void
  onUntested: () => void
}) {
  const t = useGuideContent()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const tokens = useResource(() => extraTokens(task, base, guide))
  const { usage } = detail
  const next = detail.current + 1
  const name = t.tasks[task].name

  const more = tokens.data
  const notes = [task === 'HOT_SUMMARY' ? t.publish.appliesSummary : t.publish.applies]
  if (tokens.status === 'loading') notes.push(t.publish.estimating)
  else if (more === undefined) notes.push(t.publish.noEstimate)
  else if (more === 0) notes.push(t.publish.sameLength)
  else {
    notes.push(t.publish.length(Math.abs(more), more > 0, taskShape[task].families))
    if (!usage.callsPerMonth) notes.push(t.publish.noCalls)
    else {
      const monthly = (Math.abs(more) * usage.callsPerMonth * usage.inputUsdPerMillion) / 1e6
      const amount = monthly < 0.01 ? t.test.belowCent : t.publish.about2(usd(monthly))
      notes.push(
        t.publish.monthly(amount, more > 0),
        t.publish.method(usage.callsPerMonth, usage.days, usd(usage.inputUsdPerMillion)),
      )
    }
  }
  const warnings = findWarnings(task, guide)

  async function save() {
    if (saving) return
    setSaving(true)
    setFailed(false)
    try {
      const body: GuidePublishBody = {
        baseVersion: detail.current,
        guide: cleanGuide(guide),
        ...proof,
      }
      onSaved(await publishGuide(task, body))
    } catch (error) {
      const code = error instanceof ApiError ? error.code : ''
      if (code === 'VERSION_CHANGED') onConflict()
      else if (code === 'TEST_REQUIRED') onUntested()
      else {
        setFailed(true)
        setSaving(false)
      }
    }
  }

  return (
    <Review
      list={diffGuide(t, task, base, guide)}
      about={
        'restoredFrom' in proof
          ? t.publish.restoreAbout(next, name, proof.restoredFrom)
          : t.publish.about(next, name)
      }
      notes={notes}
      saving={saving}
      disabled={tokens.status === 'loading'}
      onClose={onClose}
      onSave={save}
    >
      {warnings.length > 0 && (
        <div className="rounded-lg border p-3">
          <h3 className="flex items-center gap-1.5 font-medium">
            <CircleAlert aria-hidden className="size-4 dark:text-caution" />
            {t.publish.warnings}
          </h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {warnings.map((warning) => (
              <li key={warning.field + warning.kind}>
                <span className="font-medium">{fieldLabel(t, task, warning.field)}</span>{' '}
                {t.warningPhrase(warning.phrase)} {t.warningKinds[warning.kind]}
              </li>
            ))}
          </ul>
        </div>
      )}
      {failed && (
        <p role="alert">
          <Bad>{t.publish.failed}</Bad>
        </p>
      )}
    </Review>
  )
}
