import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveTokens } from '@/services/api/tokenStorage'
import { setLanguage } from '@/hooks/useLanguage'
import type { Notification } from '@/types/notification.types'
import { notificationText } from './content'
import { NotificationBell } from './NotificationBell'

const item: Notification = {
  id: '1',
  kind: 'REPORT_DONE',
  params: { title: 'Report A' },
  target: { page: 'ANALYSIS', id: 'a' },
  at: '2026-12-25T00:00:00Z',
  read: false,
}
const settings = { REPORT_DONE: true, ANALYSIS_FAILED: true, PROVIDER: true, COST: true }
let notices: Notification[] = []
let fail = false
const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  if (fail && url.includes('/notifications')) throw new Error('offline')
  let data: unknown
  if (url.includes('notification-settings'))
    data = init?.method === 'PUT' ? JSON.parse(String(init.body)) : settings
  else if (url.includes('/read')) data = {}
  else
    data = {
      items: url.includes('after=') ? [] : notices,
      unread: notices.filter((n) => !n.read).length,
    }
  return new Response(JSON.stringify({ success: true, data }), { status: 200 })
})
const mount = () =>
  render(
    <MemoryRouter>
      <NotificationBell admin={false} />
    </MemoryRouter>,
  )
beforeEach(() => {
  notices = [item]
  fail = false
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  setLanguage('en')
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
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
describe('notifications', () => {
  it('shows unread count, link and saves read state', async () => {
    mount()
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    fireEvent.click(bell)
    const link = await screen.findByRole('link', { name: /Report ready.*Report A/ })
    expect(link).toHaveAttribute('href', '/workspace/analyses/a')
    fireEvent.click(link)
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/me/notifications/read',
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ ids: ['1'] }) }),
      ),
    )
  })
  it('shows 9+ and marks all read', async () => {
    notices = Array.from({ length: 10 }, (_, i) => ({ ...item, id: String(i) }))
    mount()
    const bell = await screen.findByRole('button', { name: 'Notifications, 10 unread' })
    expect(bell).toHaveTextContent('9+')
    fireEvent.click(bell)
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/me/notifications/read',
        expect.objectContaining({ body: JSON.stringify({ ids: 'ALL' }) }),
      ),
    )
  })
  it('saves settings and hides admin types', async () => {
    mount()
    fireEvent.click(await screen.findByRole('button', { name: /Notifications, 1/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose notification types' }))
    expect(screen.queryByText('API error or paused')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Report complete'))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/me/notification-settings',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ ...settings, REPORT_DONE: false }),
        }),
      ),
    )
  })
  it('shows empty state', async () => {
    notices = []
    mount()
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications' }))
    expect(await screen.findByText('No notifications yet.')).toBeInTheDocument()
  })
  it('shows error and retries', async () => {
    fail = true
    mount()
    fireEvent.click(await screen.findByRole('button', { name: 'Notifications' }))
    expect(await screen.findByText('Could not load notifications.')).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText(/Report A/)).toBeInTheDocument()
  })
  it('does not show a toast on initial load', async () => {
    mount()
    await screen.findByRole('button', { name: /Notifications, 1/ })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
  it('returns focus to the bell on Escape', async () => {
    mount()
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    fireEvent.click(bell)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    await waitFor(() => expect(bell).toHaveFocus())
  })
  it('restores unread state if saving fails', async () => {
    mount()
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' })
    fireEvent.click(bell)
    fail = true
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }))
    expect(
      await screen.findByRole('button', { name: 'Notifications, 1 unread' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save changes.')
  })
})
it.each(['vi', 'en'] as const)('formats every kind (%s)', (lang) => {
  const cases: Notification[] = [
    item,
    { ...item, kind: 'ANALYSIS_FAILED' },
    { ...item, kind: 'PROVIDER', params: { provider: 'price', state: 'ERROR' } },
    { ...item, kind: 'COST', params: { percent: 80, spentUsd: 8, budgetUsd: 10 } },
    ...['NEAR', 'OUT', 'BEFORE', 'PAST_DUE', 'PAID', 'REFUNDED'].map((event) => ({
      ...item,
      kind: 'BILLING' as const,
      params: { event, amountVnd: 1000, date: '2026-12-25', used: 19, limit: 20 },
    })),
  ]
  for (const value of cases) {
    const text = notificationText(value, lang)
    expect(text.title).toBeTruthy()
    expect(text.detail).toBeTruthy()
  }
  expect(cases.map((value) => notificationText(value, lang).title)).toEqual(
    lang === 'vi'
      ? [
          'Báo cáo đã xong',
          'Phân tích bị lỗi',
          'Nguồn giá cổ phiếu đang lỗi',
          'Chi phí API đã chạm 80% ngân sách',
          'Sắp hết lượt của kỳ',
          'Đã hết lượt',
          'Sắp thu 1.000đ',
          'Chưa thu được 1.000đ',
          'Đã nhận 1.000đ',
          'Đã hoàn 1.000đ',
        ]
      : [
          'Report ready',
          'Analysis failed',
          'Stock price feed is failing',
          'API costs reached 80% of the budget',
          'Almost out of analyses this cycle',
          'No analyses left',
          '1,000 VND will be charged soon',
          'Could not charge 1,000 VND',
          'Received 1,000 VND',
          'Refunded 1,000 VND',
        ],
  )
})
