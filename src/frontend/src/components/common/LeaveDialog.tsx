import type { Blocker } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { Modal } from './Modal'

export function LeaveDialog({ blocker }: { blocker: Blocker }) {
  const { edit } = useSiteContent()
  if (blocker.state !== 'blocked') return null
  return (
    <Modal title={edit.leave} about={edit.lose} onClose={blocker.reset}>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={blocker.reset}>
          {edit.stay}
        </Button>
        <Button variant="destructive" onClick={blocker.proceed}>
          {edit.reset}
        </Button>
      </div>
    </Modal>
  )
}
