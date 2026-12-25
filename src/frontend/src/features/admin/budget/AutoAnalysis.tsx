import { useState } from 'react'
import { LoaderCircle, Pause, Play } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { setAutoAnalysis } from '@/features/admin/services/adminApi'
import type { BudgetState } from '@/types/budget.types'
import { useBudgetCopy } from './content'

/** Ngừng cần xác nhận; bật lại làm luôn. Cả hai có tác dụng ngay, không qua thanh lưu. */
export function AutoAnalysis({
  paused,
  onDone,
}: {
  paused: boolean
  onDone: (state: BudgetState) => void
}) {
  const { t } = useBudgetCopy()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function change(enabled: boolean) {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const state = await setAutoAnalysis(enabled)
      setAsking(false)
      onDone(state)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const error = failed && (
    <p role="alert" className="text-sm">
      <Bad>{t.toggleFailed}</Bad>
    </p>
  )

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={paused ? 'default' : 'outline'}
        disabled={busy}
        onClick={() => {
          setFailed(false)
          if (paused) void change(true)
          else setAsking(true)
        }}
      >
        {busy ? (
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
        ) : paused ? (
          <Play aria-hidden />
        ) : (
          <Pause aria-hidden />
        )}
        {paused ? t.resume : t.pause}
      </Button>
      {!asking && error}
      {asking && (
        <Modal
          busy={busy}
          title={t.pauseQuestion}
          about={t.pauseAbout}
          onClose={() => setAsking(false)}
          footer={
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setAsking(false)}
              >
                {t.cancel}
              </Button>
              <Button type="button" disabled={busy} onClick={() => void change(false)}>
                {t.pauseConfirm}
              </Button>
            </>
          }
        >
          <p>{t.pauseEffect}</p>
          {error}
        </Modal>
      )}
    </div>
  )
}
