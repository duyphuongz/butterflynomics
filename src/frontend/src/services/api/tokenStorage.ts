import type { TokenResponse } from '@/types/auth.types'

/**
 * Nơi giữ token.
 * - Access token: chỉ trong biến module (bộ nhớ). Tải lại trang là mất, và script lạ
 *   không đọc được qua localStorage/sessionStorage.
 * - Refresh token: localStorage nếu "Ghi nhớ đăng nhập", không thì sessionStorage.
 */
const REFRESH_KEY = 'bfn.refreshToken'

type StoreName = 'localStorage' | 'sessionStorage'

let accessToken: string | null = null
/** Mốc hết hạn theo đồng hồ của trình duyệt (ms). */
let accessExpiresAt = 0

// Storage có thể ném lỗi (ẩn danh, bị chặn cookie). Mọi truy cập đều bọc try/catch:
// lỗi thì coi như không có, app vẫn chạy (chỉ mất khả năng nhớ phiên).
function readKey(name: StoreName): string | null {
  try {
    return window[name].getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

function writeKey(name: StoreName, value: string) {
  try {
    window[name].setItem(REFRESH_KEY, value)
  } catch {
    /* storage lỗi: refresh token chỉ mất khi tải lại trang */
  }
}

function removeKey(name: StoreName) {
  try {
    window[name].removeItem(REFRESH_KEY)
  } catch {
    /* bỏ qua */
  }
}

function setAccess(tokens: TokenResponse) {
  accessToken = tokens.accessToken
  // Dùng expiresIn (tương đối) thay vì đọc exp trong JWT: không phụ thuộc
  // đồng hồ máy người dùng có lệch so với máy chủ hay không.
  accessExpiresAt = Date.now() + tokens.expiresIn * 1000
}

/** Sau đăng nhập/đăng ký: chọn nơi lưu theo `remember`, xóa bản ở nơi còn lại. */
export function saveTokens(tokens: TokenResponse, remember: boolean) {
  setAccess(tokens)
  const target: StoreName = remember ? 'localStorage' : 'sessionStorage'
  const other: StoreName = remember ? 'sessionStorage' : 'localStorage'
  writeKey(target, tokens.refreshToken)
  removeKey(other)
}

/** Sau refresh: ghi đè vào đúng storage đang giữ token, không đổi chỗ. */
export function rotateTokens(tokens: TokenResponse) {
  setAccess(tokens)
  const where: StoreName = readKey('localStorage') !== null ? 'localStorage' : 'sessionStorage'
  writeKey(where, tokens.refreshToken)
}

export function getAccessToken(): string | null {
  return accessToken
}

/** true khi chưa có access token hoặc token còn sống dưới `ms` mili giây. */
export function isAccessExpiringSoon(ms = 30_000): boolean {
  return accessToken === null || Date.now() + ms >= accessExpiresAt
}

export function getRefreshToken(): string | null {
  return readKey('localStorage') ?? readKey('sessionStorage')
}

export function clearTokens() {
  accessToken = null
  accessExpiresAt = 0
  removeKey('localStorage')
  removeKey('sessionStorage')
}
