import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import type { Notification } from '@/types/notification.types'
import { NotificationToast } from './NotificationToast'

const notice: Notification = {
  id: 'a',
  kind: 'REPORT_DONE',
  params: { title: 'A' },
  target: { page: 'ANALYSIS', id: 'a' },
  at: '2026-12-25T00:00:00Z',
  read: false,
}
afterEach(() => vi.useRealTimers())
it('waits six seconds, pauses on focus and resets for a new notice', () => {
  vi.useFakeTimers()
  const close = vi.fn()
  const view = render(
    <MemoryRouter>
      <NotificationToast notice={notice} close={close} read={vi.fn()} />
    </MemoryRouter>,
  )
  act(() => vi.advanceTimersByTime(3000))
  fireEvent.focus(screen.getByRole('link'))
  act(() => vi.advanceTimersByTime(9000))
  expect(close).not.toHaveBeenCalled()
  fireEvent.blur(screen.getByRole('link'))
  act(() => vi.advanceTimersByTime(2000))
  expect(close).not.toHaveBeenCalled()
  view.rerender(
    <MemoryRouter>
      <NotificationToast
        notice={{ ...notice, id: 'b', params: { title: 'B' } }}
        close={close}
        read={vi.fn()}
      />
    </MemoryRouter>,
  )
  act(() => vi.advanceTimersByTime(5999))
  expect(close).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(close).toHaveBeenCalledTimes(1)
})
