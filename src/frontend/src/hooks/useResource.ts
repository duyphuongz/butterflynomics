import { useCallback, useEffect, useEffectEvent, useState } from 'react'

export type ResourceState<T> = {
  /** loading: chưa có dữ liệu lần nào. error: lần tải gần nhất lỗi và chưa có dữ liệu. */
  status: 'loading' | 'success' | 'error'
  /** Dữ liệu của lần tải thành công gần nhất. Giữ nguyên trong lúc tải lại. */
  data: T | undefined
  /** Lỗi của lần tải gần nhất, kể cả khi vẫn còn dữ liệu cũ. */
  error: unknown
  /** true khi đang tải lại mà vẫn có dữ liệu cũ để hiện. */
  refreshing: boolean
  /** Tải lại ngay. */
  reload: () => void
}

type Settled<T> = { requestKey: string; data: T | undefined; error: unknown }

export type ResourceOptions = {
  /** Đổi key thì tải lại (vd khi đổi tham số). */
  key?: string
  /** Tự tải lại sau mỗi khoảng này (ms). false hoặc bỏ trống: không tự tải. */
  refreshEveryMs?: number | false
}

/**
 * Tải dữ liệu bất đồng bộ cho một khối giao diện: trạng thái tải, lỗi, tải lại, tự làm mới.
 * Mỗi khối dùng một useResource riêng, nên một khối lỗi không ảnh hưởng khối khác.
 *
 *   const recent = useResource(() => getRecentAnalyses(5), { refreshEveryMs: hasProcessing && 5000 })
 */
export function useResource<T>(
  load: () => Promise<T>,
  options: ResourceOptions = {},
): ResourceState<T> {
  const { key = '', refreshEveryMs = false } = options
  const [nonce, setNonce] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const requestKey = `${key}#${nonce}`

  const run = useEffectEvent(() => load())

  useEffect(() => {
    let active = true
    run().then(
      (data) => {
        if (active) setSettled({ requestKey, data, error: undefined })
      },
      (error: unknown) => {
        if (active) setSettled((prev) => ({ requestKey, data: prev?.data, error }))
      },
    )
    return () => {
      active = false
    }
  }, [requestKey])

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    if (!refreshEveryMs) return
    const timer = window.setInterval(reload, refreshEveryMs)
    return () => window.clearInterval(timer)
  }, [refreshEveryMs, reload])

  const current = settled?.requestKey === requestKey
  const data = settled?.data
  const error = current ? settled?.error : undefined
  const status =
    data !== undefined ? 'success' : current && error !== undefined ? 'error' : 'loading'
  return { status, data, error, refreshing: !current && data !== undefined, reload }
}
