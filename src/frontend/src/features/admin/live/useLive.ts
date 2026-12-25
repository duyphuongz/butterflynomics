import { useCallback, useEffect, useRef, useState } from 'react'
import { adminRequest } from '@/features/admin/services/adminApi'
import { ApiError } from '@/services/api/errors'
import type { AdminLive, LiveEvent } from '@/types/live.types'

export function useLive(selected: string | null) {
  const [data, setData] = useState<AdminLive>()
  // undefined: bài đang chọn chưa tải xong nhật ký lần nào.
  const [events, setEvents] = useState<LiveEvent[] | undefined>()
  const [error, setError] = useState<unknown>()
  const [actionError, setActionError] = useState<'failed' | 'finished'>()
  const [actionPath, setActionPath] = useState('')
  const [sending, setSending] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [revision, setRevision] = useState(0)
  const cursor = useRef(0)
  const busy = useRef(false)
  const actionBusy = useRef(false)
  const selectedRef = useRef(selected)
  const mounted = useRef(false)
  const reload = useCallback(() => setRevision((n) => n + 1), [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    selectedRef.current = selected
    cursor.current = 0
    // Không trộn sự kiện của hai bài khi URL đổi.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEvents(undefined)
    reload()
  }, [selected, reload])

  useEffect(() => {
    let active = true
    let timer: number | undefined
    const poll = async () => {
      if (!active || document.hidden) return
      if (busy.current || actionBusy.current) {
        timer = window.setTimeout(poll, 200)
        return
      }
      busy.current = true
      try {
        const next = await adminRequest<AdminLive>('live')
        if (!active) return
        const id = selectedRef.current
        const exists =
          id && [...next.running, ...next.waiting, ...next.ended].some((run) => run.id === id)
        const result = exists
          ? await adminRequest<{ items: LiveEvent[] }>(
              `live/${encodeURIComponent(id)}/events?after=${cursor.current}`,
            )
          : undefined
        if (!active) return
        setData(next)
        if (id === selectedRef.current && result) {
          setEvents((previous = []) => {
            const seen = new Set(previous.map((event) => event.seq))
            return [...previous, ...result.items.filter((event) => !seen.has(event.seq))]
          })
          cursor.current = Math.max(cursor.current, ...result.items.map((event) => event.seq))
        }
        setError(undefined)
        setElapsed(0)
      } catch (reason) {
        if (active) setError(reason)
      } finally {
        busy.current = false
        if (active && !document.hidden) timer = window.setTimeout(poll, 2000)
      }
    }
    const visibility = () => {
      window.clearTimeout(timer)
      if (!document.hidden) void poll()
    }
    document.addEventListener('visibilitychange', visibility)
    void poll()
    return () => {
      active = false
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [revision])

  useEffect(() => {
    if (error !== undefined || !data) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setElapsed((n) => n + 1000)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [error, data])

  const act = async (path: string, body?: object) => {
    if (actionBusy.current) return false
    actionBusy.current = true
    setSending(true)
    setActionPath(path)
    setActionError(undefined)
    try {
      const next = await adminRequest<AdminLive>(path, { method: 'POST', body })
      if (mounted.current) {
        setData(next)
        setElapsed(0)
        reload()
      }
      return true
    } catch (reason) {
      if (mounted.current) {
        setActionError(reason instanceof ApiError && reason.status === 409 ? 'finished' : 'failed')
        if (reason instanceof ApiError && reason.status === 409) reload()
      }
      return false
    } finally {
      actionBusy.current = false
      if (mounted.current) setSending(false)
    }
  }
  const clearActionError = useCallback(() => setActionError(undefined), [])
  return {
    clearActionError,
    data,
    events,
    error,
    actionError,
    actionPath,
    sending,
    elapsed,
    act,
    reload,
  }
}
