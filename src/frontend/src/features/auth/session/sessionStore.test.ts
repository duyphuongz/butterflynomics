import { afterEach, describe, expect, it, vi } from 'vitest'
import { bootstrapSession, getSession, signOut } from './sessionStore'

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

afterEach(() => {
  vi.unstubAllGlobals()
  signOut()
})

describe('bootstrapSession', () => {
  it('không có refresh token: anonymous, không gọi mạng', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await bootstrapSession()
    expect(getSession()).toEqual({ status: 'anonymous' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('có refresh token hợp lệ: refresh → /me → authenticated kèm email', async () => {
    localStorage.setItem('bfn.refreshToken', 'r1')
    const fetch = vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/auth/refresh'
          ? respond({
              success: true,
              statusCode: 200,
              error: null,
              data: {
                accessToken: 'a2',
                tokenType: 'Bearer',
                expiresIn: 1800,
                refreshToken: 'r2',
                refreshExpiresIn: 1_209_600,
              },
            })
          : respond({ userId: 'u1', email: 'a@b.c' }),
      ),
    )
    vi.stubGlobal('fetch', fetch)

    await bootstrapSession()
    expect(getSession()).toEqual({
      status: 'authenticated',
      user: { role: 'USER', userId: 'u1', email: 'a@b.c' },
    })
    expect(fetch.mock.calls.map(([u]) => u)).toEqual(['/api/auth/refresh', '/api/me'])
    expect(localStorage.getItem('bfn.refreshToken')).toBe('r2')
  })

  it('refresh token hỏng: anonymous và token bị xóa', async () => {
    localStorage.setItem('bfn.refreshToken', 'old')
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          respond(
            {
              success: false,
              statusCode: 401,
              data: null,
              error: { code: 'INVALID_REFRESH_TOKEN', message: 'x', details: [] },
            },
            401,
          ),
        ),
      ),
    )
    await bootstrapSession()
    expect(getSession()).toEqual({ status: 'anonymous' })
    expect(localStorage.getItem('bfn.refreshToken')).toBeNull()
  })
})
