import { request } from '@/services/api/client'
import type { Me, TokenResponse } from '@/types/auth.types'

// Ba hàm đầu chưa có phiên nên đi đường auth: false (mặc định).
// 401 của login là sai mật khẩu, không phải token hết hạn: không được kích hoạt refresh.

export function login(email: string, password: string) {
  return request<TokenResponse>('/auth/login', { method: 'POST', body: { email, password } })
}

export function register(email: string, password: string, confirmPassword: string) {
  return request<TokenResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, confirmPassword },
  })
}

export function refreshTokens(refreshToken: string) {
  return request<TokenResponse>('/auth/refresh', { method: 'POST', body: { refreshToken } })
}

// Hai hàm sau cần đăng nhập: auth: true.

export async function me(): Promise<Me> {
  const user = await request<Omit<Me, 'role'> & { role?: unknown }>('/me', {
    auth: true,
    raw: true,
  })
  return { ...user, role: user.role === 'ADMIN' ? 'ADMIN' : 'USER' }
}

export function changePassword(
  oldPassword: string,
  newPassword: string,
  confirmNewPassword: string,
) {
  return request<null>('/auth/change-password', {
    method: 'POST',
    body: { oldPassword, newPassword, confirmNewPassword },
    auth: true,
  })
}
