import { expect, it, vi } from 'vitest'
import { adminData } from './data'
import { aiFor } from './ai'
import { metricsFor } from './metrics'
import { providerDetail, providerList, providerRequest } from './providers'
import { loadProviders, saveProviders, providerIds } from './providerStore'

const data = adminData('alerts')
const path = '/api/admin/providers/'
const read = () => providerDetail(data, 'gemini', loadProviders(false).gemini)

it('Gemini cộng số lần gọi từ chi phí, số lần thất bại từ lỗi và tách ngày lúc 00:00 UTC', () => {
  const gemini = read()
  const ai = aiFor(data, '7d', 'all')
  const overview = metricsFor(data, '7d')
  expect(gemini.week.calls).toBe(ai.costs.reduce((n, c) => n + c.calls, 0))
  expect(gemini.week.failed).toBe(
    overview.recentErrors.find((e) => e.code === 'LLM_RATE_LIMIT')!.attempts,
  )
  expect(gemini.callsToday).toBe(
    data.charges.filter((c) => c.at.startsWith('2026-12-25')).reduce((n, c) => n + c.calls, 0),
  )
  const sample = structuredClone(data)
  sample.charges.push(
    { ...data.charges[0], at: '2026-12-24T23:59:59.999Z', calls: 9 },
    { ...data.charges[0], at: '2026-12-25T00:00:00.000Z', calls: 4 },
  )
  expect(providerDetail(sample, 'gemini', loadProviders(false).gemini)).toMatchObject({
    callsToday: gemini.callsToday + 4,
    week: { calls: gemini.week.calls + 13 },
  })
})

it('giá, SEC và TinyFish lấy giờ từ đúng job, kịch bản healthy hết lỗi', () => {
  const state = loadProviders(false)
  const { providers } = providerList(data, state)
  for (const [i, job] of ['NEWS_COLLECT', 'SEC_INGEST', 'SCORE'].entries()) {
    expect(providers[i + 1].lastSuccessAt).toBe(
      data.jobs.find((j) => j.type === job)?.lastSucceededAt,
    )
  }
  expect(providers[3].problem).toEqual({ code: 'TIMEOUT', at: data.errors[0].at })
  const healthy = providerList(adminData('healthy'), state)
  expect(healthy.providers.every((p) => p.status === 'RUNNING' && p.problem === null)).toBe(true)
})

it('bộ trống tách biệt, không có lượt gọi, trung vị hay nhật ký', () => {
  providerRequest('POST', path + 'gemini/test', data, false)
  const empty = adminData('empty')
  const state = loadProviders(true)
  for (const id of providerIds) {
    expect(providerDetail(empty, id, state[id])).toMatchObject({
      callsToday: 0,
      lastSuccessAt: null,
      week: { calls: 0, failed: 0, medianMs: null },
    })
  }
  expect(providerList(empty, state).changes).toHaveLength(0)
})

it.each([
  ['paused', 'PAUSED'],
  ['not-configured', 'NOT_CONFIGURED'],
  ['key-rejected', 'ERROR'],
])('cờ %s khớp danh sách, trang chi tiết và kết quả thử', async (flag, status) => {
  localStorage.setItem('bfn.mock.providers', flag)
  const before = read()
  expect(before.status).toBe(status)
  expect(providerList(data, loadProviders(false)).providers[0].status).toBe(status)
  if (status === 'PAUSED') expect(before.pausedUntil).toBeTruthy()
  if (status === 'NOT_CONFIGURED') expect(before.key).toBeNull()
  const response = await providerRequest('POST', path + 'gemini/test', data, false).json()
  expect(response.data).toMatchObject({
    ok: false,
    code: status === 'ERROR' ? 'KEY_REJECTED' : 'UNAVAILABLE',
  })
  expect(read().callsToday).toBe(before.callsToday + Number(status === 'ERROR'))
})

it('lưu cấu hình, lần thử, lịch sử và trạng thái qua lần đọc mới, chỉ giữ đuôi khóa', () => {
  const state = loadProviders(false)
  state.tinyfish.paused = true
  state.tinyfish.config.newsRefreshMinutes = 45
  saveProviders(state, false)
  providerRequest('POST', path + 'gemini/test', data, false)
  const reloaded = loadProviders(false)
  expect(reloaded.tinyfish).toEqual(state.tinyfish)
  expect(reloaded.gemini.checks.calls).toBe(1)
  for (const id of providerIds) {
    const detail = providerDetail(data, id, reloaded[id])
    const summary = providerList(data, reloaded).providers.find((p) => p.id === id)!
    for (const { key } of [detail, summary, reloaded[id]]) {
      if (id === 'sec') expect(key).toBeNull()
      else {
        expect(Object.keys(key!).sort()).toEqual(['last4', 'setAt', 'source'])
        expect(key!.last4).toHaveLength(4)
      }
    }
    expect(detail.history.every((h) => h.keyLast4 === null && h.by.indexOf('@') === -1)).toBe(true)
  }
})
it('khôi phục mặc định khi dữ liệu cũ, hỏng hoặc sai kiểu ở sâu bên trong', () => {
  const state = loadProviders(false)
  state.gemini.version = 99
  const key = 'bfn.mock.providerState'
  for (const value of [
    '{',
    JSON.stringify({ schema: 0, state }),
    JSON.stringify({ schema: 1, state: { ...state, sec: {} } }),
  ]) {
    localStorage.setItem(key, value)
    expect(read().version).toBe(7)
  }
  state.gemini.config.tasks!.WRITE.maxOutputTokens = 99999
  saveProviders(state, false)
  expect(read().version).toBe(7)
})
it('gộp lịch sử mới nhất trước, giới hạn 20 dòng không cắt lịch sử riêng', () => {
  const state = loadProviders(false)
  const example = state.gemini.history[0]
  state.gemini.history = Array.from({ length: 25 }, (_, i) => ({
    ...example,
    id: 'v' + i,
    at: new Date(Date.UTC(2026, 11, i + 1)).toISOString(),
  }))
  const { changes } = providerList(data, state)
  expect(changes).toHaveLength(20)
  expect(changes[0].id).toBe('v24')
  expect(changes.some((c) => c.provider === 'tinyfish')).toBe(true)
  expect(changes.map((c) => c.at)).toEqual(
    changes
      .map((c) => c.at)
      .sort()
      .reverse(),
  )
  expect(providerDetail(data, 'gemini', state.gemini).history).toHaveLength(25)
})

it('PUT kiểm tra version, từ chối giới hạn và model sai đúng trường, không ghi một phần', async () => {
  const p = read()
  const put = (version: number) =>
    providerRequest('PUT', path + 'gemini/config', data, false, { config: p.config, version })
  expect(put(6).status).toBe(409)
  p.config.limits.perDay = 2.5
  p.config.tasks!.WRITE.backupModel = p.config.tasks!.WRITE.model
  p.config.tasks!.EXTRACT.model = 'missing'
  p.config.tasks!.NEWS_FILTER.maxOutputTokens = 63
  const res = put(7)
  expect(res.status).toBe(422)
  expect((await res.json()).error.details.map((d: { field: string }) => d.field)).toEqual([
    'limits.perDay',
    'tasks.WRITE.backupModel',
    'tasks.EXTRACT.model',
    'tasks.NEWS_FILTER.maxOutputTokens',
  ])
  expect(read().version).toBe(7)
  expect(read().config.limits.perDay).toBe(500)
})
it('409 một lần, lưu sau khi lấy bản mới, khôi phục tạo phiên bản riêng và giữ nhật ký', async () => {
  const p = read()
  const put = (version: number, config = p.config) =>
    providerRequest('PUT', path + 'gemini/config', data, false, { config, version })
  localStorage.setItem('bfn.mock.providers', 'conflict')
  expect((await put(p.version).json()).error.code).toBe('CONFIG_CHANGED')
  const latest = read()
  expect(latest.version).toBe(8)
  latest.config.limits.perDay = p.callsToday
  expect(put(8, latest.config).status).toBe(200)
  const saved = read()
  expect(saved).toMatchObject({ version: 9, status: 'ERROR', problem: { code: 'DAILY_LIMIT' } })
  expect(providerList(data, loadProviders(false)).changes[0]).toEqual(saved.history[0])
  expect(put(9, saved.history[0].before!).status).toBe(200)
  expect(read()).toMatchObject({ version: 10, status: 'RUNNING', config: saved.history[0].before })
  expect(read().history.slice(1)).toEqual(saved.history)
})

it('hết hạn ghi AUTO_RESUME một lần vào đúng thời điểm, dừng vô hạn chỉ bật thủ công', () => {
  vi.useFakeTimers()
  try {
    const until = new Date(Date.now() + 3600000).toISOString()
    const pause = (until: string | null) =>
      providerRequest('POST', path + 'gemini/pause', data, false, { until })
    pause(until)
    vi.advanceTimersByTime(3599999)
    expect(read().status).toBe('PAUSED')
    vi.advanceTimersByTime(1)
    expect(read().status).toBe('RUNNING')
    expect(read().history[0]).toMatchObject({ kind: 'AUTO_RESUME', at: until })
    expect(read().history.filter((h) => h.kind === 'AUTO_RESUME')).toHaveLength(1)
    pause(null)
    vi.advanceTimersByTime(86400000)
    expect(read().status).toBe('PAUSED')
    providerRequest('POST', path + 'gemini/resume', data, false)
    expect(read().history[0].kind).toBe('RESUME')
  } finally {
    vi.useRealTimers()
  }
})
