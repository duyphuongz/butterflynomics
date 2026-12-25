import { adminData } from '@/mocks/admin/data'
import { graphNodes } from '@/mocks/admin/graphRecords'
import { expect, it } from 'vitest'
import { adminScenario } from './adminMock'
import { ADMIN_ACCOUNT, DEMO_ACCOUNT } from './demoAccount'
import { handleMockRequest } from './mockApi'

async function authenticate(account: typeof DEMO_ACCOUNT, register = false) {
  const body = register ? { ...account, confirmPassword: account.password, role: 'ADMIN' } : account
  const res = handleMockRequest(register ? '/api/auth/register' : '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  const { data } = await res.json()
  const headers = { Authorization: 'Bearer ' + data.accessToken }
  const me = await handleMockRequest('/api/me', { headers }).json()
  return { headers, me }
}

it('giữ tài khoản cũ, tài khoản mới không thể tự cấp quyền', async () => {
  const old = { ...DEMO_ACCOUNT, email: 'legacy@example.com' }
  localStorage.setItem('bfn.mock.users', JSON.stringify([{ ...old, userId: 'old' }]))
  const fresh = await authenticate({ ...old, email: 'fresh@example.com' }, true)
  expect(fresh.me.role).toBe('USER')
  expect((await authenticate(old)).me).toEqual({ email: old.email, userId: 'old', role: 'USER' })
  expect((await authenticate(ADMIN_ACCOUNT)).me.role).toBe('ADMIN')
})

it('chặn mọi đường dẫn và phương thức trước khi xét cờ lỗi hay endpoint', async () => {
  const demo = await authenticate(DEMO_ACCOUNT)
  expect(demo.me.role).toBe('USER')
  const admin = await authenticate(ADMIN_ACCOUNT)
  localStorage.setItem('bfn.mock.fail', 'news, admin')
  for (const path of [
    'metrics?range=7d',
    'ai',
    'analyses/x',
    'graph',
    'graph/nodes',
    'graph/nodes/a',
    'providers',
    'providers/gemini',
    'providers/gemini/test',
    'unknown',
  ]) {
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
      const url = '/api/admin/' + path
      expect(handleMockRequest(url, { method }).status).toBe(401)
      expect(handleMockRequest(url, { method, headers: demo.headers }).status).toBe(403)
      expect(handleMockRequest(url, { method, headers: admin.headers }).status).toBe(503)
    }
  }
  localStorage.removeItem('bfn.mock.fail')
  expect(handleMockRequest('/api/admin/unknown', { headers: admin.headers }).status).toBe(404)
})

it('chỉ nhận ba kịch bản đã chốt và mặc định có cảnh báo', () => {
  expect(adminScenario()).toBe('alerts')
  for (const value of ['empty', 'healthy', 'no-budget', 'other']) {
    localStorage.setItem('bfn.mock.admin', value)
    expect(adminScenario()).toBe(value === 'other' ? 'alerts' : value)
  }
})

it('chỉ trả danh sách, chi tiết và kết quả thử cho đúng đường dẫn, từ chối mã lạ', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const call = (path: string, method = 'GET') =>
    handleMockRequest('/api/admin/providers' + path, { headers, method })
  expect(call('/unknown').status).toBe(404)
  expect(call('/unknown/test', 'POST').status).toBe(404)
  expect(call('/gemini/test').status).toBe(404)
  expect(call('/gemini', 'POST').status).toBe(404)
  const read = async () => (await call('/gemini').json()).data
  const before = await read()
  expect((await call('/gemini/test', 'POST').json()).data).toEqual({
    ok: true,
    latencyMs: 380,
    code: null,
  })
  expect(await read()).toMatchObject({
    callsToday: before.callsToday + 1,
    week: { calls: before.week.calls + 1 },
    history: before.history,
  })
  const list = (await call('').json()).data
  expect(list.providers).toHaveLength(4)
  expect(list.providers[0].callsToday).toBe(before.callsToday + 1)
  expect(list.providers[0]).not.toHaveProperty('config')
  expect((await call('/price/test', 'POST').json()).data).toMatchObject({
    ok: false,
    code: 'TIMEOUT',
  })
  expect((await call('/price').json()).data).toMatchObject({ callsToday: 7, week: { failed: 7 } })
})

it('chỉ đọc AI qua GET, lọc sau khi xác định kịch bản và khoảng thời gian', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const path = '/api/admin/ai'
  expect(handleMockRequest(path, { method: 'POST', headers }).status).toBe(404)
  expect(handleMockRequest(path + '?filter=other', { headers }).status).toBe(400)
  expect(handleMockRequest(path + '?range=other', { headers }).status).toBe(400)
  const query = path + '?range=24h&filter=failed'
  const result = await handleMockRequest(query, { headers }).json()
  expect(result.data.analyses).toMatchObject([{ id: 'an-7fd', status: 'FAILED' }])
  localStorage.setItem('bfn.mock.admin', 'healthy')
  expect((await handleMockRequest(query, { headers }).json()).data.analyses).toEqual([])
})

it('chỉ đọc metrics qua GET và lấy kịch bản mới ở mỗi lần tải', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const path = '/api/admin/metrics'
  expect(handleMockRequest(path, { headers, method: 'POST' }).status).toBe(404)
  expect(handleMockRequest(path + '?range=1y', { headers }).status).toBe(400)
  const first = await handleMockRequest(path, { headers }).json()
  expect(first.data.costSeries).toHaveLength(7)
  localStorage.setItem('bfn.mock.admin', 'empty')
  const next = await handleMockRequest(path + '?range=24h', { headers }).json()
  expect(next.data.costSeries).toHaveLength(24)
  expect(next.data.graph).toBeNull()
  expect(next.data.costUsd).toBe(0)
})

it('tra cả lượt cũ, trả 404 khi không có mã và không trả nội dung người dùng trong JSON', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const path = '/api/admin/analyses/'
  const get = (id: string) => handleMockRequest(path + id, { headers })
  const runs = adminData('alerts').runs
  const oldest = runs.at(-1)!
  expect((await get(oldest.id).json()).data.id).toBe(oldest.id)
  expect(get('unknown').status).toBe(404)
  const forbidden = [
    'Notice of modification',
    'Revised export controls',
    'Central bank',
    'Nhà cung cấp có nhà máy',
    'Chi phí vận chuyển',
    'Các hãng lắp ráp',
    'Công ty K',
    ...Object.values(graphNodes).flatMap((n) => [n.id, n.name]),
  ]
  for (const run of runs.filter((r) => r.origin === 'USER')) {
    const json = await get(run.id).text()
    expect(JSON.parse(json).data).toMatchObject({ id: run.id, content: null })
    expect(json).not.toMatch(/"(title|links|topNodes|uncited|mention|text|prompt|response)":/)
    for (const fragment of forbidden) expect(json).not.toContain(fragment)
  }
  localStorage.setItem('bfn.mock.admin', 'empty')
  expect(get(oldest.id).status).toBe(404)
})

it('GET Đồ thị kiểm tra quyền và trả đúng hợp đồng cả khi chưa nhập dữ liệu', async () => {
  const path = '/api/admin/graph'
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const demo = await authenticate(DEMO_ACCOUNT)
  expect(handleMockRequest(path, { headers: demo.headers }).status).toBe(403)
  expect(handleMockRequest(path, { headers, method: 'POST' }).status).toBe(404)
  const read = async () => (await handleMockRequest(path, { headers }).json()).data
  const graph = await read()
  expect(graph).toMatchObject({ nodes: 200, edges: 892, companies: { complete: 71, total: 80 } })
  expect(graph.weakest).toHaveLength(10)
  expect(graph).not.toHaveProperty('records')
  localStorage.setItem('bfn.mock.admin', 'empty')
  expect(await read()).toMatchObject({
    nodes: 0,
    edges: 0,
    companies: { complete: 0, total: 0 },
    nodesByKind: [],
    edgesByType: [],
    coverage: [],
    confidence: [],
    weakest: [],
    missing: [],
  })
})

it('đối tượng và ô tìm đều cần quyền, trả 404 cho mã lạ hoặc đồ thị trống', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const user = await authenticate(DEMO_ACCOUNT)
  const path = '/api/admin/graph/nodes'
  for (const suffix of ['?q=CTYC', '/cong-ty-c']) {
    expect(handleMockRequest(path + suffix, { headers: user.headers }).status).toBe(403)
    expect(handleMockRequest(path + suffix, { headers, method: 'POST' }).status).toBe(404)
  }
  const get = (suffix: string) => handleMockRequest(path + suffix, { headers })
  expect(get('/unknown').status).toBe(404)
  expect((await get('/cong-ty-c').json()).data).toMatchObject({
    id: 'cong-ty-c',
    revenueShare: 1.04,
  })
  expect((await get('?q=ctYc').json()).data).toEqual([
    { ...graphNodes['cong-ty-c'], kind: 'COMPANY' },
  ])
  localStorage.setItem('bfn.mock.admin', 'empty')
  expect(get('/cong-ty-c').status).toBe(404)
  expect((await get('?q=ctyc').json()).data).toEqual([])
})

it.each([
  ['GET', ''],
  ['GET', '/gemini'],
  ['POST', '/gemini/test'],
  ['PUT', '/gemini/config'],
  ['PUT', '/gemini/key'],
  ['POST', '/gemini/pause'],
  ['POST', '/gemini/resume'],
])('403 cho tài khoản thường ở %s providers%s', async (method, suffix) => {
  const { headers } = await authenticate(DEMO_ACCOUNT)
  expect(handleMockRequest('/api/admin/providers' + suffix, { method, headers }).status).toBe(403)
})
it('PUT kiểm tra lại khóa, không ghi khóa bị từ chối hay mật khẩu sai, chỉ lưu đuôi', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const path = '/api/admin/providers/gemini'
  const read = async () => (await handleMockRequest(path, { headers }).json()).data
  const save = (key: string, password = ADMIN_ACCOUNT.password) =>
    handleMockRequest(path + '/key', {
      headers,
      method: 'PUT',
      body: JSON.stringify({ key, password }),
    })
  const key = crypto.randomUUID()
  const before = await read()
  const rejected = save('sai' + key)
  expect(rejected.status).toBe(422)
  expect((await rejected.json()).error.code).toBe('KEY_REJECTED')
  const wrong = save(key, '')
  expect(wrong.status).toBe(403)
  expect((await wrong.json()).error.code).toBe('WRONG_PASSWORD')
  expect(await read()).toEqual(before)
  const response = await save(key).text()
  expect(response.includes(key)).toBe(false)
  expect(JSON.stringify(localStorage).includes(key)).toBe(false)
  expect((await read()).key).toMatchObject({ last4: key.slice(-4), source: 'STORED' })
})
it('Gemini ngừng nhận bài trả 503, bật lại gửi được và TinyFish chỉ chặn link', async () => {
  const { headers } = await authenticate(ADMIN_ACCOUNT)
  const demo = await authenticate(DEMO_ACCOUNT)
  const action = (path: string) =>
    handleMockRequest('/api/admin/providers/' + path, {
      method: 'POST',
      headers,
      body: JSON.stringify({ until: null }),
    })
  const submit = (text = false) =>
    handleMockRequest('/api/me/analyses', {
      method: 'POST',
      headers: demo.headers,
      body: JSON.stringify(
        text
          ? { type: 'TEXT', text: 'x'.repeat(220) }
          : { type: 'URL', url: 'https://example.com/a' },
      ),
    })
  const quota = async () =>
    (await handleMockRequest('/api/me/quota', { headers: demo.headers }).json()).data.used
  const before = await quota()
  action('gemini/pause')
  for (const text of [true, false]) {
    const res = submit(text)
    expect(res.status).toBe(503)
    expect((await res.json()).error.code).toBe('SERVICE_PAUSED')
  }
  expect(await quota()).toBe(before)
  action('gemini/resume')
  expect(submit().status).toBe(202)
  action('tinyfish/pause')
  expect(submit().status).toBe(503)
  expect(submit(true).status).toBe(202)
  expect(await quota()).toBe(before + 2)
})
