import { Bad } from '@/components/common/Feedback'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/hooks/useLanguage'
import type { LiveRun } from '@/types/live.types'
import { liveContent } from './content'
import { money } from './format'

type Props = {
  run: LiveRun
  sending: boolean
  errorText?: string
  onClose: () => void
  onConfirm: () => void
}

export function StopDialog({ run, sending, errorText, onClose, onConfirm }: Props) {
  const t = liveContent[useLanguage()]
  const waiting = run.status === 'WAITING'
  return (
    <Modal
      title={waiting ? t.removeTitle(run.id) : t.stopTitle(run.id)}
      about={waiting ? t.notSpent : t.spent(money(run.costUsd))}
      onClose={onClose}
      busy={sending}
      footer={
        <>
          <Button variant="outline" disabled={sending} onClick={onClose}>
            {waiting ? t.keepWaiting : t.keepRunning}
          </Button>
          <Button variant="destructive" disabled={sending} onClick={onConfirm}>
            {waiting ? t.confirmRemove : t.stop}
          </Button>
        </>
      }
    >
      <p>
        {run.origin === 'USER' ? t.userEffect : t.systemEffect} {t.noUndo}
      </p>
      {errorText && (
        <p role="alert">
          <Bad>{errorText}</Bad>
        </p>
      )}
    </Modal>
  )
}
