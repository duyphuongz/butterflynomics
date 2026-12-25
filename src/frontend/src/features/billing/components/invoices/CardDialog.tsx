import { useRef, useState } from 'react'
import { Bad } from '@/components/common/Feedback'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { changeCard } from '../../services/billingApi'
import { browser } from '../plans/redirect'
import { useInvoicesContent } from './content'

export function CardDialog({ onClose }: { onClose: () => void }) {
  const t = useInvoicesContent()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const sending = useRef(false)
  async function go() {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setFailed(false)
    try {
      const result = await changeCard()
      browser.go(result.redirectUrl)
    } catch {
      setFailed(true)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  return (
    <Modal
      title={t.changeCard}
      about={t.cardAbout}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t.back}
          </Button>
          <Button disabled={busy} onClick={() => void go()}>
            {t.gateway}
          </Button>
        </>
      }
    >
      <p>{t.cardNote}</p>
      {failed && (
        <p role="alert">
          <Bad>{t.actionError}</Bad>
        </p>
      )}
    </Modal>
  )
}
