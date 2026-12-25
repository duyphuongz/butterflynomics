import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Modal } from '@/components/common/Modal'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useResource } from '@/hooks/useResource'
import type { Guide, GuideFamily, GuideTask } from '@/types/guide.types'
import { useGuideContent } from './content'
import { cleanGuide, overLimit, type FieldKey } from './draft'
import { FamilyButtons } from './FamilyButtons'
import { fieldLabel } from './format'
import { previewGuide } from './guideApi'
import { taskShape } from './tasks'

export function PromptDialog({
  task,
  guide,
  initialFamily,
  onClose,
  onGoTo,
}: {
  task: GuideTask
  guide: Guide
  initialFamily: GuideFamily
  onClose: () => void
  onGoTo: (field: FieldKey) => void
}) {
  const t = useGuideContent()
  const [picked, setPicked] = useState(initialFamily)
  const [copied, setCopied] = useState<'done' | 'failed'>()
  const family = taskShape[task].families ? picked : null
  const over = overLimit(task, guide)
  const { data, status, refreshing, error, reload } = useResource(
    // Quá giới hạn thì máy chủ trả 400 và thử lại cũng vậy, nên không gửi.
    () =>
      over.length ? Promise.resolve(undefined) : previewGuide(task, cleanGuide(guide), family),
    { key: family ?? '' },
  )
  // useResource giữ dữ liệu cũ khi đổi loại tin: không hiện lời nhắc của loại trước.
  const loading = status === 'loading' || refreshing
  const result = !loading && error === undefined ? data : undefined

  async function copy() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.text)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <Modal
      title={t.promptTitle}
      about={family ? t.promptAboutFamily(t.familyNames[family]) : t.promptAbout}
      onClose={onClose}
      footer={
        <>
          <p role="status" className="me-auto self-center text-xs">
            {copied === 'done' && t.copied}
            {copied === 'failed' && <Bad>{t.copyFailed}</Bad>}
          </p>
          <Button type="button" disabled={!result} onClick={copy}>
            {copied === 'done' ? <Check aria-hidden /> : <Copy aria-hidden />}
            {t.copy}
          </Button>
        </>
      }
    >
      {family && (
        <FamilyButtons
          value={family}
          onChange={(next) => {
            setPicked(next)
            setCopied(undefined)
          }}
        />
      )}
      {over.length > 0 ? (
        <div className="flex flex-col items-start gap-2">
          <p role="alert">
            <Bad>{t.promptOver}</Bad>
          </p>
          {over.map((field) => (
            <Button
              key={field}
              type="button"
              size="sm"
              variant="outline"
              className="h-auto py-1 whitespace-normal"
              onClick={() => onGoTo(field)}
            >
              {t.goTo(fieldLabel(t, task, field))}
            </Button>
          ))}
        </div>
      ) : loading ? (
        <div aria-busy="true" className="flex flex-col gap-2">
          <span role="status" className="text-ink-muted">
            {t.promptLoading}
          </span>
          <Skeleton className="h-48 bg-foreground/10" />
        </div>
      ) : result ? (
        <>
          <p className="text-ink-muted">{t.promptTokens(result.tokens)}</p>
          <pre
            lang="vi"
            tabIndex={0}
            role="region"
            aria-label={t.promptText}
            className="workspace-scroll max-h-[40dvh] shrink-0 overflow-y-auto rounded-lg border p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring"
          >
            {result.text}
          </pre>
        </>
      ) : (
        <ReadError error={error} reload={reload} />
      )}
    </Modal>
  )
}
