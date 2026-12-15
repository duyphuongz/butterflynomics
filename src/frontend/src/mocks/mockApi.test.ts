import { describe, expect, it } from 'vitest'
import { DEMO_ACCOUNT } from './demoAccount'
import { handleMockRequest } from './mockApi'

const post = (path: string, body: unknown, token?: string) =>
  handleMockRequest(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
const login = async (password = DEMO_ACCOUNT.password) =>
  (await post('/api/auth/login', { email: DEMO_ACCOUNT.email, password }).json()).data

describe('mockApi', () => {
  it('đăng nhập bằng tài khoản demo ra đủ 5 trường token', async () => {
    const tokens = await login()
    expect(Object.keys(tokens).sort()).toEqual(
      ['accessToken', 'expiresIn', 'refreshExpiresIn', 'refreshToken', 'tokenType'].sort(),
    )
  })

  it('sai mật khẩu: 401 INVALID_CREDENTIALS', async () => {
    const res = post('/api/auth/login', { email: DEMO_ACCOUNT.email, password: 'sai' })
    expect(res.status).toBe(401)
    expect((await res.json()).error.code).toBe('INVALID_CREDENTIALS')
  })

  it('/api/me: có token thì trả email (object trần), không có thì 401 body rỗng', async () => {
    const { accessToken } = await login()
    const me = handleMockRequest('/api/me', { headers: { Authorization: `Bearer ${accessToken}` } })
    expect(await me.json()).toMatchObject({ email: DEMO_ACCOUNT.email })
    const anon = handleMockRequest('/api/me')
    expect(anon.status).toBe(401)
    expect(await anon.text()).toBe('')
  })

  it('refresh xoay vòng: token cũ dùng lại bị từ chối', async () => {
    const { refreshToken } = await login()
    expect(post('/api/auth/refresh', { refreshToken }).status).toBe(200)
    const reused = post('/api/auth/refresh', { refreshToken })
    expect(reused.status).toBe(401)
    expect((await reused.json()).error.code).toBe('INVALID_REFRESH_TOKEN')
  })

  it('đăng ký email đã có: 409 EMAIL_ALREADY_USED', async () => {
    const res = post('/api/auth/register', {
      email: DEMO_ACCOUNT.email,
      password: 'Abc!2345',
      confirmPassword: 'Abc!2345',
    })
    expect((await res.json()).error.code).toBe('EMAIL_ALREADY_USED')
  })

  it('đổi mật khẩu: sai mật khẩu cũ bị từ chối, đúng thì đăng nhập được bằng mật khẩu mới', async () => {
    const { accessToken } = await login()
    const wrong = post(
      '/api/auth/change-password',
      { oldPassword: 'sai', newPassword: 'Moi!2345', confirmNewPassword: 'Moi!2345' },
      accessToken,
    )
    expect((await wrong.json()).error.code).toBe('CURRENT_PASSWORD_INCORRECT')
    const right = post(
      '/api/auth/change-password',
      {
        oldPassword: DEMO_ACCOUNT.password,
        newPassword: 'Moi!2345',
        confirmNewPassword: 'Moi!2345',
      },
      accessToken,
    )
    expect(right.status).toBe(200)
    expect(await login('Moi!2345')).toHaveProperty('accessToken')
  })
})
