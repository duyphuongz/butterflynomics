import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/hooks/useLanguage'
import type { Notification } from '@/types/notification.types'
import { notificationContent, notificationText } from './content'
import { NotificationIcon } from './NotificationIcon'
import { notificationPath } from './notificationPath'

export function NotificationToast({
  notice,
  close,
  read,
}: {
  notice: Notification | null
  close: () => void
  read: (ids: string[]) => void
}) {
  const lang = useLanguage()
  const t = notificationContent[lang]
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const remaining = useRef(6000)
  useEffect(() => {
    remaining.current = 6000
  }, [notice])
  useEffect(() => {
    if (!notice || hover || focus) return
    const start = Date.now()
    const timer = setTimeout(close, remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (Date.now() - start))
    }
  }, [notice, hover, focus, close])
  const text = notice && notificationText(notice, lang)
  const path = notice && notificationPath(notice.target)
  const body = notice && text && (
    <>
      <NotificationIcon kind={notice.kind} bad={text.bad} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{text.title}</span>
        <span className="block text-xs text-ink-muted">{text.detail}</span>
      </span>
    </>
  )
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-3 bottom-20 z-40 flex justify-end sm:right-5 sm:bottom-5"
    >
      {notice && text && (
        <div
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocus={() => setFocus(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false)
          }}
          className="pointer-events-auto flex w-full max-w-88 items-start gap-1 rounded-xl bg-popover p-1.5 text-sm shadow-lg ring-1 ring-foreground/15 motion-safe:animate-in motion-safe:slide-in-from-bottom-2"
        >
          {path ? (
            <Link
              to={path}
              onClick={() => read([notice.id])}
              className="flex min-w-0 flex-1 gap-2.5 rounded-lg px-2.5 py-2 hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring"
            >
              {body}
            </Link>
          ) : (
            <span className="flex min-w-0 flex-1 gap-2.5 px-2.5 py-2">{body}</span>
          )}
          <Button variant="ghost" size="icon-sm" aria-label={t.close} onClick={close}>
            <X />
          </Button>
        </div>
      )}
    </div>
  )
}
