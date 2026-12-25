import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Settings2 } from 'lucide-react'
import { Bad } from '@/components/common/Feedback'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RelativeTime } from '@/components/common/RelativeTime'
import { ROUTES } from '@/config/appConfig'
import { useLanguage } from '@/hooks/useLanguage'
import type { NotificationKind } from '@/types/notification.types'
import { notificationContent, notificationText } from './content'
import { notificationPath } from './notificationPath'
import { NotificationIcon } from './NotificationIcon'
import { NotificationToast } from './NotificationToast'
import { useNotifications } from './useNotifications'

export function NotificationBell({ admin }: { admin: boolean }) {
  const [open, setOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const n = useNotifications()
  const lang = useLanguage()
  const t = notificationContent[lang]
  const { setToast } = n
  const closeToast = useCallback(() => setToast(null), [setToast])
  const kinds: Exclude<NotificationKind, 'BILLING'>[] = admin
    ? ['ANALYSIS_FAILED', 'JOB', 'PROVIDER', 'COST']
    : ['REPORT_DONE', 'ANALYSIS_FAILED']
  return (
    <>
      <Popover
        open={open}
        onOpenChange={(value) => {
          setOpen(value)
          setShowSettings(false)
          if (value) closeToast()
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon-sm"
            className="relative"
            aria-label={n.unread ? t.unread(n.unread) : t.title}
          >
            <Bell />
            {n.unread > 0 && (
              <span
                aria-hidden
                className="absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold text-primary-foreground tabular-nums"
              >
                {n.unread > 9 ? '9+' : n.unread}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label={t.title}
          className="flex max-h-[min(28rem,80svh)] w-[calc(100vw-1.5rem)] max-w-88 flex-col text-sm"
        >
          <div className="flex items-center justify-between gap-2 border-b py-2 pr-2 pl-4">
            <h2 className="font-medium">{showSettings ? t.settingsTitle : t.title}</h2>
            <div className="flex gap-1">
              {!showSettings && n.unread > 0 && (
                <Button variant="ghost" size="sm" onClick={() => void n.read('ALL')}>
                  {t.readAll}
                </Button>
              )}
              <Button
                variant="ghost"
                size={showSettings ? 'sm' : 'icon-sm'}
                aria-label={showSettings ? undefined : t.settings}
                onClick={() => setShowSettings(!showSettings)}
              >
                {showSettings ? t.done : <Settings2 />}
              </Button>
            </div>
          </div>
          {n.saveError && (
            <p role="alert" className="px-4 py-2">
              <Bad>{t.saveError}</Bad>
            </p>
          )}
          {showSettings ? (
            <div className="grid gap-1 p-2">
              {kinds.map((kind) => (
                <label
                  key={kind}
                  className="flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-foreground/5"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-(--primary)"
                    checked={n.settings[kind] ?? true}
                    onChange={(e) =>
                      void n.updateSettings({ ...n.settings, [kind]: e.target.checked })
                    }
                  />
                  {t.kinds[kind]}
                </label>
              ))}
              {!admin && (
                <div className="px-2 py-2">
                  {t.kinds.BILLING}
                  <p className="text-xs text-ink-muted">
                    <Link
                      className="text-(--link) dark:text-chart-3 underline"
                      to={ROUTES.billing}
                      onClick={() => setOpen(false)}
                    >
                      {t.billingLink}
                    </Link>
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              {n.loading && <p className="p-6 text-center text-ink-muted">{t.loading}</p>}
              {n.error && (
                <div role="alert" className="flex items-center justify-between gap-2 px-4 py-2">
                  <Bad>{t.error}</Bad>
                  <Button variant="ghost" size="sm" onClick={() => void n.poll()}>
                    {t.retry}
                  </Button>
                </div>
              )}
              {!n.loading && !n.error && !n.items.length && (
                <p className="p-6 text-center text-ink-muted">{t.empty}</p>
              )}
              <ul className="overflow-y-auto p-1">
                {n.items.map((item) => {
                  const text = notificationText(item, lang)
                  const path = notificationPath(item.target)
                  const body = (
                    <>
                      <NotificationIcon kind={item.kind} bad={text.bad} />
                      <span className="min-w-0 flex-1">
                        <span className={`block ${item.read ? '' : 'font-semibold'}`}>
                          {text.title}
                        </span>
                        <span className="block text-xs text-ink-muted">
                          {text.detail} · <RelativeTime iso={item.at} />
                        </span>
                      </span>
                      {!item.read && (
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary">
                          <span className="sr-only">{t.notRead}</span>
                        </span>
                      )}
                    </>
                  )
                  const className =
                    'flex w-full gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring'
                  const click = () => {
                    void n.read([item.id])
                    setOpen(false)
                  }
                  return (
                    <li key={item.id}>
                      {path ? (
                        <Link className={className} to={path} onClick={click}>
                          {body}
                        </Link>
                      ) : (
                        <button type="button" className={className} onClick={click}>
                          {body}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </PopoverContent>
      </Popover>
      <NotificationToast notice={n.toast} close={closeToast} read={(ids) => void n.read(ids)} />
    </>
  )
}
