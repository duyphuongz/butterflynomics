import { onSessionExpired, refreshOnce } from '@/services/api/client'
import { clearTokens, getRefreshToken, saveTokens } from '@/services/api/tokenStorage'
import * as authApi from '@/features/auth/services/authApi'
import type { Me } from '@/types/auth.types'

/**
 * Trạng thái phiên đăng nhập, sống ngoài React (như một singleton).
 * - unknown: vừa mở app, đang thử đăng nhập im lặng. Chưa được kết luận gì.
 * - anonymous: chắc chắn chưa đăng nhập.
 * - authenticated: đã đăng nhập, có thông tin người dùng.
 */
export type Session =
  { status: 'unknown' } | { status: 'anonymous' } | { status: 'authenticated'; user: Me }

const ANONYMOUS: Session = { status: 'anonymous' }

let session: Session = { status: 'unknown' }
const listeners = new Set<() => void>()

function setSession(next: Session) {
  session = next
  listeners.forEach((listener) => listener())
}

/* ── Hai hàm cho useSyncExternalStore ── */

/** React gọi để đăng ký nghe thay đổi. Trả hàm hủy. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * React gọi mỗi lần render để đọc state. Phải trả CÙNG một object khi state không đổi:
 * trả object mới mỗi lần thì React tưởng state đổi liên tục và render vô tận.
 * Ở đây chỉ setSession() mới thay object, nên điều kiện này luôn đúng.
 */
export function getSession(): Session {
  return session
}

/* ── Hành động ── */

/** Gọi /me rồi chuyển sang authenticated. Lỗi thì xóa token để không kẹt nửa vời. */
async function loadUser() {
  try {
    const user = await authApi.me()
    setSession({ status: 'authenticated', user })
  } catch (error) {
    clearTokens()
    setSession(ANONYMOUS)
    throw error
  }
}

export async function signIn(email: string, password: string, remember: boolean) {
  const tokens = await authApi.login(email, password)
  saveTokens(tokens, remember)
  await loadUser()
}

/** Form đăng ký không có ô ghi nhớ: refresh token vào sessionStorage. */
export async function signUp(email: string, password: string, confirmPassword: string) {
  const tokens = await authApi.register(email, password, confirmPassword)
  saveTokens(tokens, false)
  await loadUser()
}

/** Chỉ thu hồi quyền của chính phiên đã gửi yêu cầu bị từ chối. */
export function revokeAdminAccess(source: Session) {
  if (session === source && session.status === 'authenticated' && session.user.role === 'ADMIN') {
    setSession({ ...session, user: { ...session.user, role: 'USER' } })
  }
}

/** Backend không có endpoint đăng xuất: xóa token phía client là xong. */
export function signOut() {
  clearTokens()
  setSession(ANONYMOUS)
}

export function changePassword(oldPassword: string, newPassword: string, confirm: string) {
  return authApi.changePassword(oldPassword, newPassword, confirm)
}

/**
 * Đăng nhập im lặng khi mở app hoặc tải lại trang. Gọi một lần trong main.tsx.
 * Access token nằm trong bộ nhớ nên đã mất; chỉ còn refresh token trong storage.
 */
export async function bootstrapSession() {
  if (!getRefreshToken()) {
    setSession(ANONYMOUS)
    return
  }
  try {
    await refreshOnce() // đổi refresh token lấy cặp token mới
    await loadUser() // biết người dùng là ai
  } catch {
    setSession(ANONYMOUS)
  }
}

// Tầng API báo refresh token hỏng (ở bất kỳ request nào) → về anonymous.
// RequireAuth thấy state đổi sẽ tự chuyển sang trang đăng nhập.
onSessionExpired(() => setSession(ANONYMOUS))
