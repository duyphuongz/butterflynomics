import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { saveTokens } from '@/services/api/tokenStorage'
import { useNotifications } from './useNotifications'

function View() {
  const n = useNotifications()
  return <span>{n.items.map((item) => item.id).join(',')}</span>
}
function ToastView() {
  const n = useNotifications()
  return <span>{n.toast?.id ?? 'none'}</span>
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('polls only when visible, fetches immediately on return and stops after unmount', async () => {
  vi.useFakeTimers()
  let visible: DocumentVisibilityState = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visible)
  saveTokens(
    {
      accessToken: 'token',
      refreshToken: 'refresh',
      expiresIn: 3600,
      tokenType: 'Bearer',
      refreshExpiresIn: 7200,
    },
    false,
  )
  const fetcher = vi.fn(
    async (url: RequestInfo | URL) =>
      new Response(
        JSON.stringify({
          data: String(url).includes('notification-settings')
            ? { REPORT_DONE: true, ANALYSIS_FAILED: true, PROVIDER: true, COST: true }
            : {
                items: [
                  {
                    id: 'old',
                    kind: 'REPORT_DONE',
                    params: { title: 'A' },
                    target: null,
                    at: '2026-12-25T00:00:00Z',
                    read: false,
                  },
                ],
                unread: 1,
              },
        }),
        { status: 200 },
      ),
  )
  vi.stubGlobal('fetch', fetcher)
  const view = render(<View />)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(screen.getByText('old')).toBeInTheDocument()
  visible = 'hidden'
  act(() => document.dispatchEvent(new Event('visibilitychange')))
  const count = fetcher.mock.calls.length
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(fetcher).toHaveBeenCalledTimes(count)
  visible = 'visible'
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(fetcher.mock.calls.some(([url]) => String(url).includes('after=old'))).toBe(true)
  view.unmount()
  const finalCount = fetcher.mock.calls.length
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(fetcher).toHaveBeenCalledTimes(finalCount)
})
it('starts with an empty list when the account changes', async () => {
  saveTokens(
    {
      accessToken: 'token',
      refreshToken: 'refresh',
      expiresIn: 3600,
      tokenType: 'Bearer',
      refreshExpiresIn: 7200,
    },
    false,
  )
  let pending = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      pending
        ? new Promise<Response>(() => {})
        : new Response(
            JSON.stringify({
              data: {
                items: [
                  { id: 'old', kind: 'REPORT_DONE', params: {}, target: null, at: '', read: false },
                ],
                unread: 1,
              },
            }),
            { status: 200 },
          ),
    ),
  )
  const view = render(<View key="account-a" />)
  expect(await screen.findByText('old')).toBeInTheDocument()
  pending = true
  view.rerender(<View key="account-b" />)
  expect(screen.queryByText('old')).not.toBeInTheDocument()
})

it('shows only new events in the toast and replaces it on the next poll', async () => {
  vi.useFakeTimers()
  saveTokens(
    {
      accessToken: 'token',
      refreshToken: 'refresh',
      expiresIn: 3600,
      tokenType: 'Bearer',
      refreshExpiresIn: 7200,
    },
    false,
  )
  let sequence = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('notification-settings'))
        return new Response(
          JSON.stringify({
            data: { REPORT_DONE: true, ANALYSIS_FAILED: true, PROVIDER: true, COST: true },
          }),
        )
      const id = String(++sequence)
      return new Response(
        JSON.stringify({
          data: {
            items: [{ id, kind: 'REPORT_DONE', params: {}, target: null, at: '', read: false }],
            unread: sequence,
          },
        }),
      )
    }),
  )
  render(<ToastView />)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(screen.getByText('none')).toBeInTheDocument()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30000)
  })
  expect(screen.getByText('2')).toBeInTheDocument()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30000)
  })
  expect(screen.getByText('3')).toBeInTheDocument()
})
