import { beforeEach, expect, it } from 'vitest'
import type { AdminLive, LiveEvent, LiveRun } from '@/types/live.types'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'
import { handleAdminRequest } from '@/mocks/adminMock'
import { handleWorkspaceRequest, MOCK_PROCESSING_MS } from '@/mocks/workspaceMock'
import { liveRequest } from './live'
import { readControl } from './liveStore'
import { loadProviders, saveProviders } from './providerStore'

const start = Date.parse('2026-12-15T12:00:00Z')
const s = 1000
const admin = { userId: 'admin', email: 'admin@example.com', role: 'ADMIN' as const }
const demoUser = { userId: 'demo-user', email: DEMO_ACCOUNT.email }

const call = (method: string, path: string, at = start, body: Record<string, unknown> = {}) =>
  liveRequest(method, new URL(`http://localhost/api/admin/live${path}`), body, admin, at)
const read = async (at = start): Promise<AdminLive> => (await call('GET', '', at).json()).data
const post = async (path: string, at: number, body?: Record<string, unknown>) => {
  const response = call('POST', path, at, body)
  expect(response.status).toBe(200)
  return (await response.json()).data as AdminLive
}
const events = async (id: string, at: number, after = 0): Promise<LiveEvent[]> =>
  (await call('GET', `/${id}/events?after=${after}`, at).json()).data.items
const error = async (response: Response) => [response.status, (await response.json()).error.code]
const all = (live: AdminLive): LiveRun[] => [...live.running, ...live.waiting, ...live.ended]
const ids = (runs: LiveRun[]) => runs.map((run) => run.id)

const workspace = (method: string, path: string, at: number, body: Record<string, string> = {}) =>
  handleWorkspaceRequest(method, path, new URLSearchParams(), body, demoUser, at)!
const used = async (at: number) => (await workspace('GET', '/api/me/quota', at).json()).data.used
async function submit(at: number, url = 'https://example.com/unique-policy-article') {
  const response = workspace('POST', '/api/me/analyses', at, { type: 'URL', url })
  return (await response.json()).data.id as string
}

beforeEach(() => localStorage.clear())

it('lần mở đầu có đủ loại bài, có bài đã quá 88 giây', async () => {
  const live = await read()
  expect([live.running.length, live.waiting.length, live.maxConcurrent]).toEqual([3, 3, 3])
  expect(new Set(live.ended.map((run) => run.status))).toEqual(
    new Set(['DONE', 'FAILED', 'STOPPED']),
  )
  expect(live.running.some((run) => run.durationMs! > 88 * s)).toBe(true)
  expect(new Set(all(live).map((run) => run.origin))).toEqual(new Set(['USER', 'SYSTEM']))
})

it('nhật ký hỏi tiếp bằng after không lặp, không mất', async () => {
  await read()
  const got: LiveEvent[] = []
  for (const at of [0, 5, 10, 40]) got.push(...(await events('live-1', start + at * s, got.length)))
  expect(got.map((event) => event.seq)).toEqual(got.map((_, i) => i + 1))
  expect(got).toEqual(await events('live-1', start + 40 * s))
  expect(got.at(-1)!.code).toBe('REPORT_LOCKED')
})

it('nghỉ lâu rồi mở lại cho cùng kết quả như hỏi đều, và kho không phình', async () => {
  await read()
  const saved = JSON.stringify(localStorage)
  for (let at = 0; at <= 600; at += 2) await read(start + at * s)
  const polled = await read(start + 600 * s)
  localStorage.clear()
  for (const [key, value] of Object.entries(JSON.parse(saved)))
    localStorage.setItem(key, `${value}`)
  expect(await read(start + 600 * s)).toEqual(polled)
  const day = await read(start + 86_400 * s)
  expect(day.running).toHaveLength(3)
  expect(day.ended).toHaveLength(10)
  expect(localStorage.getItem('bfn.mock.liveState')!.length).toBeLessThan(60_000)
})

it('chi phí mỗi bài bằng tổng nhật ký, ở mọi thời điểm', async () => {
  for (const at of [0, 30, 95, 300])
    for (const run of all(await read(start + at * s))) {
      const items = await events(run.id, start + at * s)
      expect(run.costUsd).toBeCloseTo(
        items.reduce((sum, event) => sum + (event.costUsd ?? 0), 0),
        6,
      )
    }
})

it('giữ hàng chờ: bài đang chạy vẫn xong, không bài nào bắt đầu thêm; mở lại thì chạy tiếp', async () => {
  const before = await read()
  expect((await post('/hold', start, { holding: true })).holding).toBe(true)
  const held = await read(start + 300 * s)
  expect(held.running).toEqual([])
  expect(ids(held.waiting)).toEqual(ids(before.waiting))
  const open = await post('/hold', start + 300 * s, { holding: false })
  expect(ids(open.running)).toEqual(ids(before.waiting))
  expect(open.running.every((run) => run.durationMs === 0)).toBe(true)
  expect((await error(call('POST', '/hold', start, { holding: 'x' })))[0]).toBe(400)
})

it('chạy trước đưa bài lên đầu hàng', async () => {
  const last = (await read()).waiting.at(-1)!.id
  expect((await post(`/${last}/move-first`, start)).waiting[0].id).toBe(last)
})

it('dừng bài đang chạy và bỏ bài đang chờ; làm lần nữa thì 409', async () => {
  await read()
  const stopped = await post('/live-1/stop', start + 2 * s)
  expect(stopped.ended[0]).toMatchObject({ id: 'live-1', status: 'STOPPED', step: 'WRITE' })
  expect(stopped.running).toHaveLength(3)
  expect((await events('live-1', start + 90 * s)).at(-1)).toMatchObject({
    code: 'STOPPED_BY_ADMIN',
    actor: 'ADMIN',
  })
  const removed = await post('/live-5/stop', start + 2 * s)
  expect(removed.ended.find((run) => run.id === 'live-5')).toMatchObject({
    status: 'STOPPED',
    costUsd: 0,
  })
  for (const path of ['stop', 'use-backup', 'move-first'])
    expect(await error(call('POST', `/live-1/${path}`, start + 3 * s))).toEqual([
      409,
      'RUN_FINISHED',
    ])
})

it('dùng model dự phòng: viết lại từ đầu bước, dòng cũ giữ nguyên, tiền cũ không mất', async () => {
  const before = (await read()).running.find((run) => run.id === 'live-1')!
  expect(before.canUseBackup).toBe(true)
  const old = await events('live-1', start)
  const after = (await post('/live-1/use-backup', start)).running.find((r) => r.id === 'live-1')!
  expect(after).toMatchObject({ canUseBackup: false, costUsd: before.costUsd, step: 'WRITE' })
  const later = await events('live-1', start + 100 * s)
  expect(later.slice(0, old.length)).toEqual(old)
  expect(later[old.length].code).toBe('BACKUP_BY_ADMIN')
  const backup = loadProviders(false).gemini.config.tasks!.WRITE.backupModel
  expect(later.find((event) => event.seq > old.length + 1 && event.model)!.model).toBe(backup)
  expect(later.at(-1)!.code).toBe('REPORT_LOCKED')
})

it('không đặt model dự phòng thì không bài nào đổi được', async () => {
  const providers = loadProviders(false)
  providers.gemini.config.tasks!.WRITE.backupModel = null
  saveProviders(providers, false)
  expect(all(await read()).some((run) => run.canUseBackup)).toBe(false)
})

it('bài demo gửi thật hiện ở đây, dừng thì hoàn lượt và không tự chuyển thành xong', async () => {
  const before = await used(start)
  const id = await submit(start)
  expect((await read(start + 100)).waiting.map((run) => run.id)).toContain(id)
  const running = (await read(start + 5 * s)).running.find((run) => run.id === id)!
  expect(running).toMatchObject({ origin: 'USER', status: 'RUNNING' })
  const items = await events(id, start + 5 * s)
  expect(items.at(-1)!.step).toBe(running.step)

  const stopped = await post(`/${id}/stop`, start + 5 * s)
  expect(stopped.ended[0]).toMatchObject({ id, status: 'STOPPED', step: running.step })
  expect((await events(id, start + 60 * s)).slice(0, items.length)).toEqual(items)
  expect((await events(id, start + 60 * s)).at(-1)!.code).toBe('STOPPED_BY_ADMIN')
  expect(await used(start + 6 * s)).toBe(before)
  const mine = await workspace('GET', '/api/me/analyses', start + MOCK_PROCESSING_MS * 2).json()
  expect(mine.data.items.find((item: { id: string }) => item.id === id)).toMatchObject({
    status: 'FAILED',
    failure: 'STOPPED',
  })
  expect((await error(call('POST', `/${id}/stop`, start + 7 * s)))[1]).toBe('RUN_FINISHED')
})

it('bài demo chạy xong có nhật ký đủ, bỏ lúc đang chờ thì chưa tốn tiền', async () => {
  const first = await submit(start)
  const done = (await read(start + 20 * s)).ended.find((run) => run.id === first)!
  expect(done.status).toBe('DONE')
  expect((await events(first, start + 20 * s)).at(-1)!.code).toBe('REPORT_LOCKED')
  const second = await submit(start + 30 * s, 'https://example.com/another-unique-policy')
  const removed = await post(`/${second}/stop`, start + 30 * s + 100)
  expect(removed.ended.find((run) => run.id === second)).toMatchObject({
    status: 'STOPPED',
    costUsd: 0,
    startedAt: null,
  })
  expect((await events(second, start + 60 * s)).map((event) => event.code)).toEqual([
    'REMOVED_BY_ADMIN',
  ])
})

it('bài người dùng không lộ nội dung ở bất kỳ response nào', async () => {
  const id = await submit(start)
  for (const at of [0, 5, 60, 200]) {
    const response = JSON.stringify(await read(start + at * s))
    expect(response).not.toMatch(/https?:|unique-policy|title|query|names/)
    for (const run of all(await read(start + at * s)).filter((item) => item.origin === 'USER')) {
      const params = (await events(run.id, start + at * s)).flatMap((e) => Object.values(e.params))
      expect(params.every((value) => typeof value === 'number')).toBe(true)
    }
  }
  expect(await events(id, start + 60 * s)).not.toHaveLength(0)
})

it('mọi can thiệp ghi nhật ký quản trị; mã lạ 404, người thường 403, lỗi tải tách với lỗi can thiệp', async () => {
  await read()
  await post('/live-1/use-backup', start)
  await post('/live-5/move-first', start)
  await post('/live-1/stop', start)
  await post('/live-6/stop', start)
  await post('/hold', start, { holding: true })
  await post('/hold', start, { holding: false })
  expect(readControl().log.map(({ action, by }) => [action, by])).toEqual(
    ['BACKUP', 'MOVE_FIRST', 'STOP', 'REMOVE', 'HOLD', 'RELEASE'].map((a) => [a, admin.email]),
  )
  expect(await error(call('GET', '/unknown/events'))).toEqual([404, 'NOT_FOUND'])
  const url = new URL('http://localhost/api/admin/live')
  expect(handleAdminRequest('GET', url, { ...demoUser, role: 'USER' }).status).toBe(403)
  localStorage.setItem('bfn.mock.fail', 'live-action')
  expect([call('GET', '').status, call('POST', '/live-2/stop').status]).toEqual([200, 503])
  localStorage.setItem('bfn.mock.fail', 'live')
  expect([call('GET', '').status, call('POST', '/live-2/stop').status]).toEqual([503, 200])
})
