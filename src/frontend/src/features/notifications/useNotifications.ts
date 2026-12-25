import { useCallback, useEffect, useRef, useState } from 'react'
import type { Notification, NotificationSettings } from '@/types/notification.types'
import {
  getNotifications,
  getNotificationSettings,
  readNotifications,
  saveNotificationSettings,
} from './services/notificationApi'

const defaults: NotificationSettings = {
  REPORT_DONE: true,
  ANALYSIS_FAILED: true,
  JOB: true,
  PROVIDER: true,
  COST: true,
}
export function useNotifications() {
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const [settings, setSettings] = useState(defaults)
  const [toast, setToast] = useState<Notification | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const state = useRef({
    items: [] as Notification[],
    unread: 0,
    cursor: undefined as string | undefined,
    loaded: false,
    active: false,
    busy: false,
    pending: false,
    refresh: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  })
  const apply = useCallback((list: Notification[], count: number) => {
    state.current.items = list
    state.current.unread = count
    setItems(list)
    setUnread(count)
  }, [])
  const pollRef = useRef<() => Promise<void>>(async () => {})
  const poll = useCallback(async () => {
    const s = state.current
    if (!s.active || document.visibilityState === 'hidden') return
    if (s.busy) {
      s.pending = true
      return
    }
    clearTimeout(s.timer)
    s.busy = true
    try {
      const refreshing = s.refresh
      const page = await getNotifications(refreshing ? undefined : s.cursor)
      if (!s.active) return
      const existing = new Set((refreshing ? [] : s.items).map((item) => item.id))
      const incoming = page.items.filter((item) => {
        if (existing.has(item.id)) return false
        existing.add(item.id)
        return true
      })
      if (!refreshing && s.loaded && incoming.length) setToast(incoming[0])
      if (page.items.length || refreshing) s.cursor = page.items[0]?.id
      apply([...incoming, ...(refreshing ? [] : s.items)].slice(0, 20), page.unread)
      if (refreshing) s.refresh = false
      s.loaded = true
      setError(false)
    } catch {
      if (s.active) setError(true)
    } finally {
      s.busy = false
      if (s.active) {
        setLoading(false)
        if (s.pending) {
          s.pending = false
          void pollRef.current()
        } else s.timer = setTimeout(() => void pollRef.current(), 30000)
      }
    }
  }, [apply])
  useEffect(() => {
    pollRef.current = poll
    const s = state.current
    s.active = true
    void poll()
    void getNotificationSettings()
      .then((value) => {
        if (s.active) setSettings(value)
      })
      .catch(() => {
        if (s.active) setSaveError(true)
      })
    const visible = () => {
      if (document.visibilityState === 'visible') void poll()
      else clearTimeout(s.timer)
    }
    document.addEventListener('visibilitychange', visible)
    return () => {
      s.active = false
      clearTimeout(s.timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [poll])
  const read = useCallback(
    async (ids: string[] | 'ALL') => {
      const s = state.current
      const previous = s.items
      const count = s.unread
      const selected = previous.filter((n) => !n.read && (ids === 'ALL' || ids.includes(n.id)))
      apply(
        previous.map((n) => (ids === 'ALL' || ids.includes(n.id) ? { ...n, read: true } : n)),
        ids === 'ALL' ? 0 : Math.max(0, count - selected.length),
      )
      setToast(null)
      setSaveError(false)
      try {
        await readNotifications(ids)
      } catch {
        if (s.active) {
          apply(previous, count)
          setSaveError(true)
        }
      }
    },
    [apply],
  )
  const updateSettings = useCallback(
    async (next: NotificationSettings) => {
      const old = settings
      setSettings(next)
      setSaveError(false)
      try {
        await saveNotificationSettings(next)
        if (state.current.active) {
          state.current.refresh = true
          await poll()
        }
      } catch {
        if (state.current.active) {
          setSettings(old)
          setSaveError(true)
        }
      }
    },
    [settings, poll],
  )
  return {
    items,
    unread,
    settings,
    toast,
    setToast,
    loading,
    error,
    saveError,
    poll,
    read,
    updateSettings,
  }
}
