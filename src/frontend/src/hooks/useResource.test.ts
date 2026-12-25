import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useResource } from './useResource'

describe('useResource', () => {
  it('loading rồi success', async () => {
    const { result } = renderHook(() => useResource(() => Promise.resolve(42)))
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.data).toBe(42)
  })

  it('lỗi khi chưa có dữ liệu thì status error; reload thành công thì hết lỗi', async () => {
    let fail = true
    const load = vi.fn(() => (fail ? Promise.reject(new Error('x')) : Promise.resolve('ok')))
    const { result } = renderHook(() => useResource(load))
    await waitFor(() => expect(result.current.status).toBe('error'))
    fail = false
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.error).toBeUndefined()
  })

  it('tải lại giữ dữ liệu cũ (refreshing) và tự làm mới theo chu kỳ', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let n = 0
    const { result } = renderHook(() =>
      useResource(() => Promise.resolve(++n), { refreshEveryMs: 1000 }),
    )
    await waitFor(() => expect(result.current.data).toBe(1))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(result.current.refreshing).toBe(true)
    expect(result.current.data).toBe(1)
    await waitFor(() => expect(result.current.data).toBe(2))
    vi.useRealTimers()
  })
})

it('phản hồi ghi thay dữ liệu, GET đang chạy không được ghi đè khi trả muộn', async () => {
  let resolve!: (value: number) => void
  const load = vi
    .fn()
    .mockResolvedValueOnce(1)
    .mockImplementationOnce(
      () =>
        new Promise<number>((done) => {
          resolve = done
        }),
    )
  const { result } = renderHook(() => useResource<number>(load))
  await waitFor(() => expect(result.current.data).toBe(1))
  const apply = result.current.replace
  act(() => result.current.reload())
  act(() => apply(3))
  await act(async () => resolve(2))
  expect(result.current.data).toBe(3)
  expect(result.current.refreshing).toBe(false)
})
