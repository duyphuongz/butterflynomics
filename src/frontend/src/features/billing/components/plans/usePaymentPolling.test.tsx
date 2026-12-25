import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Billing } from '@/types/billing.types'
import { usePaymentPolling } from './usePaymentPolling'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('chỉ hỏi lại khi tab hiện và dừng sau khi rời trang', () => {
  vi.useFakeTimers()
  let visible = true
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() =>
    visible ? 'visible' : 'hidden',
  )
  const reload = vi.fn()
  const { unmount } = renderHook(() =>
    usePaymentPolling({ status: 'PENDING' } as Billing, reload, vi.fn()),
  )
  act(() => vi.advanceTimersByTime(10000))
  expect(reload).toHaveBeenCalledTimes(2)
  visible = false
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(10000)
  })
  expect(reload).toHaveBeenCalledTimes(2)
  visible = true
  act(() => document.dispatchEvent(new Event('visibilitychange')))
  expect(reload).toHaveBeenCalledTimes(3)
  unmount()
  act(() => vi.advanceTimersByTime(10000))
  expect(reload).toHaveBeenCalledTimes(3)
})
