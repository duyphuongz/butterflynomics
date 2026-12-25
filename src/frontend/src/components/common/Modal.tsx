import { useRef, type ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function Modal({
  title,
  about,
  onClose,
  children,
  footer,
  busy = false,
}: {
  title: ReactNode
  about: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  busy?: boolean
}) {
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className="[overflow-wrap:anywhere]"
        onOpenAutoFocus={() => {
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (document.activeElement === document.body || !document.activeElement?.isConnected)
            opener.current?.focus({ preventScroll: true })
        }}
      >
        <DialogHeader>
          <DialogTitle className="pr-8">{title}</DialogTitle>
          <DialogDescription className="text-ink-muted">{about}</DialogDescription>
        </DialogHeader>
        <div
          className={
            'flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-1' +
            (footer ? ' -mb-1 pb-1' : ' pb-4')
          }
        >
          {children}
        </div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-4 pb-4">{footer}</div>}
      </DialogContent>
    </Dialog>
  )
}
