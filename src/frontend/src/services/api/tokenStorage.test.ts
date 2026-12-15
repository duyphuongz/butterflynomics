import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TokenResponse } from '@/types/auth.types'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isAccessExpiringSoon,
  rotateTokens,
  saveTokens,
} from './tokenStorage'

const KEY = 'bfn.refreshToken'

function tokens(n: number, expiresIn = 1800): TokenResponse {
  return {
    accessToken: `access-${n}`,
    tokenType: 'Bearer',
    expiresIn,
    refreshToken: `refresh-${n}`,
    refreshExpiresIn: 1_209_600,
  }
}

describe('tokenStorage', () => {
  beforeEach(() => clearTokens())
  afterEach(() => vi.restoreAllMocks())

  it('ghi nhớ đăng nhập: refresh token vào localStorage, access chỉ trong bộ nhớ', () => {
    saveTokens(tokens(1), true)
    expect(localStorage.getItem(KEY)).toBe('refresh-1')
    expect(sessionStorage.getItem(KEY)).toBeNull()
    expect(getAccessToken()).toBe('access-1')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('access-1')
  })

  it('không ghi nhớ: vào sessionStorage và xóa bản cũ ở localStorage', () => {
    saveTokens(tokens(1), true)
    saveTokens(tokens(2), false)
    expect(sessionStorage.getItem(KEY)).toBe('refresh-2')
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('xoay token giữ đúng storage đang dùng', () => {
    saveTokens(tokens(1), false)
    rotateTokens(tokens(2))
    expect(sessionStorage.getItem(KEY)).toBe('refresh-2')
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(getAccessToken()).toBe('access-2')
  })

  it('clearTokens xóa cả hai storage lẫn bộ nhớ', () => {
    saveTokens(tokens(1), true)
    sessionStorage.setItem(KEY, 'stale')
    clearTokens()
    expect(getRefreshToken()).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('isAccessExpiringSoon: còn dưới 30 giây thì true', () => {
    expect(isAccessExpiringSoon()).toBe(true) // chưa có token
    saveTokens(tokens(1, 1800), true)
    expect(isAccessExpiringSoon()).toBe(false)
    saveTokens(tokens(2, 10), true)
    expect(isAccessExpiringSoon()).toBe(true)
  })

  it('storage ném lỗi thì không làm hỏng app', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveTokens(tokens(1), true)).not.toThrow()
    expect(getAccessToken()).toBe('access-1')
  })
})
