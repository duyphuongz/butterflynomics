import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { analysisPath, ROUTES } from '@/config/appConfig'
import { OverviewPage } from '@/features/workspace/components/OverviewPage'
import { workspace } from '@/features/workspace/content'
import { getQuota } from '@/features/workspace/services/overviewApi'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleMockRequest } from '@/mocks/mockApi'
import { WorkspaceAnalysis } from '@/pages/WorkspaceAnalysis'
import { clearTokens, saveTokens } from '@/services/api/tokenStorage'
import { billingContent } from '../content'
import { getBillingSettings } from '../services/billingApi'
import { BillingPage } from './BillingPage'

const t = billingContent.vi
const overview = workspace.overview
const failure = workspace.analysis.failure

/** Câu trả lời thay cho GET /api/me/quota, để thử dữ liệu mà mock không tự sinh ra. */
let quotaOverride: object | undefined
const mockFetch = vi.fn(async (url: string, init: RequestInit) =>
  quotaOverride && url === '/api/me/quota'
    ? new Response(JSON.stringify({ data: quotaOverride }), {
        headers: { 'content-type': 'application/json' },
      })
    : handleMockRequest(url, init),
)

async function show(path: string) {
  const response = handleMockRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_ACCOUNT),
  })
  saveTokens((await response.json()).data, false)
  vi.stubGlobal('fetch', mockFetch)
  const router = createMemoryRouter(
    [
      { path: ROUTES.billing, element: <BillingPage /> },
      { path: ROUTES.workspace, element: <OverviewPage /> },
      { path: ROUTES.workspaceAnalysis, element: <WorkspaceAnalysis /> },
    ],
    { initialEntries: [path] },
  )
  render(
    <TooltipProvider>
      <div className="workspace-scroll">
        <RouterProvider router={router} />
      </div>
    </TooltipProvider>,
  )
  return router
}

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString()

afterEach(() => {
  quotaOverride = undefined
  vi.useRealTimers()
  vi.unstubAllGlobals()
  mockFetch.mockClear()
  clearTokens()
})

it('hết lượt của kỳ: không hứa có lượt mới vào giờ đặt lại của ngày', async () => {
  quotaOverride = {
    limit: 20,
    used: 2,
    resetsAt: tomorrow(),
    cycle: { limit: 150, used: 150, endsAt: '2099-03-01T00:00:00Z' },
    selfLimit: null,
  }
  await show(ROUTES.billing)
  expect(await screen.findByText(t.cycleTitle)).toBeInTheDocument()
  expect(await screen.findByText(t.newFrom('01/03/2099'))).toBeInTheDocument()
  expect(screen.queryByText(new RegExp(t.resetNote('')))).toBeNull()
})

it('lưu giới hạn bằng bàn phím, hiện dải tự giới hạn; lưu lỗi thì giữ cài đặt cũ', async () => {
  const user = userEvent.setup()
  await show(ROUTES.billing)
  const input = await screen.findByRole('textbox', { name: t.limitLabel })
  const used = (await getQuota()).used
  await user.type(input, `${used}{Enter}`)
  expect(await screen.findByText(t.limitSaved(used))).toBeInTheDocument()
  expect(await screen.findByText(t.selfTitle)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: t.changeLimit }))
  expect(input).toHaveFocus()

  localStorage.setItem('bfn.mock.fail', 'billing-settings')
  const box = screen.getByRole('checkbox', { name: t.notifyNear })
  await user.click(box)
  expect(await screen.findByRole('alert')).toHaveTextContent(t.saveFailed)
  expect(box).toBeChecked()
})

it('bấm liền hai ô nhắc nhở khi lần lưu trước chưa xong: cả hai đều được lưu', async () => {
  await show(ROUTES.billing)
  const near = await screen.findByRole('checkbox', { name: t.notifyNear })
  const out = screen.getByRole('checkbox', { name: t.notifyOut })
  act(() => {
    fireEvent.click(near)
  })
  act(() => {
    fireEvent.click(out)
  })
  expect(near).not.toBeChecked()
  expect(out).not.toBeChecked()
  expect(await screen.findByText(t.reminderSaved)).toBeInTheDocument()
  expect(await getBillingSettings()).toMatchObject({ notifyNear: false, notifyOut: false })
  expect(near).not.toBeChecked()
  expect(out).not.toBeChecked()
})

it('một khối lỗi thì các khối khác vẫn hiện, "Thử lại" chỉ tải lại nguồn lỗi', async () => {
  localStorage.setItem('bfn.mock.fail', 'usage')
  await show(ROUTES.billing)
  const retries = await screen.findAllByRole('button', { name: /Thử lại/ })
  expect(screen.getByRole('checkbox', { name: t.notifyNear })).toBeInTheDocument()
  localStorage.removeItem('bfn.mock.fail')
  mockFetch.mockClear()
  for (const retry of retries) await userEvent.click(retry)
  expect(await screen.findByRole('table')).toBeInTheDocument()
  expect(mockFetch.mock.calls.every(([url]) => url.startsWith('/api/me/usage'))).toBe(true)
})

it('gửi lại link đã có báo cáo: mở báo cáo cũ, báo không trừ lượt', async () => {
  vi.useFakeTimers()
  let router!: Awaited<ReturnType<typeof show>>
  await act(async () => {
    router = await show(ROUTES.workspace)
  })
  const send = async () => {
    fireEvent.change(screen.getByRole('textbox', { name: overview.compose }), {
      target: { value: 'https://example.com/old-report' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: overview.submit }))
    })
  }
  await send()
  const first = router.state.location.pathname
  expect(screen.queryByText(t.reused)).toBeNull()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10_000)
  })
  const used = (await getQuota()).used
  await act(async () => {
    await router.navigate(ROUTES.workspace)
  })
  await send()
  expect(router.state.location.pathname).toBe(first)
  expect(screen.getByText(t.reused)).toBeInTheDocument()
  expect((await getQuota()).used).toBe(used)
})

it('bài hỏng được hoàn thì ghi rõ trên trang bài', async () => {
  await show(analysisPath('a-demo-2'))
  expect(await screen.findByText(failure.refunded)).toBeInTheDocument()
})

it('backend chưa trả cycle và selfLimit: Tổng quan vẫn dùng được, không hứa hoàn lượt', async () => {
  quotaOverride = { limit: 5, used: 1, resetsAt: tomorrow() }
  const router = await show(ROUTES.workspace)
  expect(await screen.findByText(overview.quota(4, 5))).toBeInTheDocument()
  const recent = within(await screen.findByRole('region', { name: overview.recent }))
  await userEvent.click(await recent.findByRole('link', { name: /tariff-talks-live/ }))
  expect(router.state.location.pathname).toBe(analysisPath('a-demo-2'))
  expect(await screen.findByRole('button', { name: failure.retryLink })).toBeEnabled()
  expect(screen.queryByText(failure.refunded)).toBeNull()
})
