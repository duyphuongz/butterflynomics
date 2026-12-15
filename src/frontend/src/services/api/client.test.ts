import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TokenResponse } from '@/types/auth.types'
import { onSessionExpired, request } from './client'
import { ApiError } from './errors'
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from './tokenStorage'

/* ── Công cụ giả lập backend ── */

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
const ok = (data: unknown) => json(200, { success: true, statusCode: 200, data, error: null })
const fail = (status: number, code: string) =>
  json(status, {
    success: false,
    statusCode: status,
    data: null,
    error: { code, message: code, details: [] },
  })
/** 401 của Spring Security khi Bearer token hết hạn: body rỗng. */
const empty401 = () => new Response(null, { status: 401 })

function tokens(n: number, expiresIn = 1800): TokenResponse {
  return {
    accessToken: `access-${n}`,
    tokenType: 'Bearer',
    expiresIn,
    refreshToken: `refresh-${n}`,
    refreshExpiresIn: 1_209_600,
  }
}

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>
function mockFetch(handler: Handler) {
  const fn = vi.fn((url: string, init: RequestInit) => Promise.resolve(handler(url, init)))
  vi.stubGlobal('fetch', fn)
  return fn
}
const authHeader = (init: RequestInit) => (init.headers as Record<string, string>).Authorization
const callsTo = (fn: ReturnType<typeof mockFetch>, url: string) =>
  fn.mock.calls.filter(([u]) => u === url)

beforeEach(() => clearTokens())
afterEach(() => vi.unstubAllGlobals())

/* ── Bước 2: bóc ApiResponse và lớp lỗi ── */

describe('request: bóc response và lỗi', () => {
  it('thành công: trả về data đã bóc', async () => {
    mockFetch(() => ok({ hello: 'world' }))
    await expect(request('/x')).resolves.toEqual({ hello: 'world' })
  })

  it('lỗi có body chuẩn: lấy code từ error.code', async () => {
    mockFetch(() => fail(409, 'EMAIL_ALREADY_USED'))
    await expect(request('/x')).rejects.toMatchObject({ status: 409, code: 'EMAIL_ALREADY_USED' })
  })

  it('401 body rỗng: code là HTTP_401, không vỡ JSON.parse', async () => {
    mockFetch(() => empty401())
    await expect(request('/x')).rejects.toMatchObject({ status: 401, code: 'HTTP_401' })
  })

  it('lỗi mạng: code là NETWORK', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )
    const error = await request('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, code: 'NETWORK' })
  })

  it('raw: trả nguyên body (GET /api/me)', async () => {
    mockFetch(() => json(200, { userId: 'u1', email: 'a@b.c' }))
    await expect(request('/me', { raw: true })).resolves.toEqual({ userId: 'u1', email: 'a@b.c' })
  })
})

/* ── Bước 5: tự làm mới token ── */

describe('request auth: tự làm mới token', () => {
  it('1. gặp 401 → refresh → gửi lại đúng một lần với token mới', async () => {
    saveTokens(tokens(1), true)
    const fetch = mockFetch((url, init) => {
      if (url === '/api/auth/refresh') return ok(tokens(2))
      return authHeader(init) === 'Bearer access-2' ? json(200, { email: 'a@b.c' }) : empty401()
    })

    await expect(request('/me', { auth: true, raw: true })).resolves.toEqual({ email: 'a@b.c' })
    expect(callsTo(fetch, '/api/me')).toHaveLength(2)
    expect(callsTo(fetch, '/api/auth/refresh')).toHaveLength(1)
    expect(getRefreshToken()).toBe('refresh-2')
  })

  it('2. ba request cùng gặp 401 → chỉ một lời gọi /auth/refresh', async () => {
    saveTokens(tokens(1), true) // token còn xa hạn: cả ba đi tới nhánh 401, không refresh trước
    const fetch = mockFetch((url, init) => {
      if (url === '/api/auth/refresh') return ok(tokens(2))
      return authHeader(init) === 'Bearer access-2' ? ok('done') : empty401()
    })

    const results = await Promise.all([
      request('/a', { auth: true }),
      request('/b', { auth: true }),
      request('/c', { auth: true }),
    ])
    expect(results).toEqual(['done', 'done', 'done'])
    expect(callsTo(fetch, '/api/auth/refresh')).toHaveLength(1)
  })

  it('3. refresh trả INVALID_REFRESH_TOKEN → xóa token, gọi listener', async () => {
    saveTokens(tokens(1), true)
    mockFetch((url) =>
      url === '/api/auth/refresh' ? fail(401, 'INVALID_REFRESH_TOKEN') : empty401(),
    )
    const listener = vi.fn()
    const unsubscribe = onSessionExpired(listener)

    await expect(request('/me', { auth: true })).rejects.toMatchObject({
      code: 'INVALID_REFRESH_TOKEN',
    })
    expect(getRefreshToken()).toBeNull()
    expect(getAccessToken()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('4. access token còn 10 giây → refresh trước khi gửi', async () => {
    saveTokens(tokens(1, 10), true)
    const fetch = mockFetch((url) => (url === '/api/auth/refresh' ? ok(tokens(2)) : ok('done')))

    await request('/me', { auth: true })
    expect(fetch.mock.calls.map(([u]) => u)).toEqual(['/api/auth/refresh', '/api/me'])
    expect(authHeader(fetch.mock.calls[1][1])).toBe('Bearer access-2')
  })

  it('5. login sai mật khẩu → không có lời gọi refresh, không gắn Authorization', async () => {
    saveTokens(tokens(1), true)
    const fetch = mockFetch(() => fail(401, 'INVALID_CREDENTIALS'))

    await expect(
      request('/auth/login', { method: 'POST', body: { email: 'a@b.c', password: 'x' } }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(authHeader(fetch.mock.calls[0][1])).toBeUndefined()
  })

  it('6. lỗi mạng khi refresh → không xóa phiên', async () => {
    saveTokens(tokens(1, 10), true)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )

    await expect(request('/me', { auth: true })).rejects.toMatchObject({ code: 'NETWORK' })
    expect(getRefreshToken()).toBe('refresh-1')
  })
})
