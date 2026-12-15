import type { TokenResponse } from '@/types/auth.types'
import { ApiError, NETWORK, type FieldIssue } from './errors'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isAccessExpiringSoon,
  rotateTokens,
} from './tokenStorage'

/** Đường dẫn tương đối: Vite proxy chuyển /api sang backend. */
const API_BASE = '/api'

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type RequestOptions = {
  method?: Method
  body?: unknown
  /** true: request cần đăng nhập. Gắn Bearer token, tự refresh khi cần. */
  auth?: boolean
  /** true: trả nguyên body, không bóc ApiResponse (chỉ dành cho GET /api/me). */
  raw?: boolean
}

/** Khớp record ApiResponse của backend. */
type ApiEnvelope<T> = {
  success: boolean
  statusCode: number
  data: T
  error: { code: string; message: string; details: FieldIssue[] } | null
}

/* ───────────────────────── Phát sự kiện "phiên hết hạn" ───────────────────────── */

const sessionExpiredListeners = new Set<() => void>()

/** Tầng React (sessionStore) đăng ký ở đây để chuyển sang 'anonymous'. Trả hàm hủy. */
export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener)
  return () => {
    sessionExpiredListeners.delete(listener)
  }
}

function expireSession() {
  clearTokens()
  sessionExpiredListeners.forEach((listener) => listener())
}

/* ───────────────────────── Làm mới token (single-flight) ───────────────────────── */

let inflight: Promise<void> | null = null

/**
 * Nhiều request cùng cần refresh thì chỉ một lời gọi /auth/refresh được gửi;
 * các request còn lại chờ chung Promise `inflight`. Xong (thành công hay lỗi) thì
 * reset về null để lần hết hạn sau refresh được tiếp.
 */
export function refreshOnce(): Promise<void> {
  if (!inflight) {
    inflight = doRefresh().finally(() => {
      inflight = null
    })
  }
  return inflight
}

async function doRefresh(): Promise<void> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    expireSession()
    throw new ApiError(401, 'NO_REFRESH_TOKEN', 'No refresh token')
  }
  try {
    // Đi thẳng send(), không qua nhánh auth: không gắn Authorization, không có
    // nhánh "401 thì refresh" → không thể tự gọi lại chính nó.
    const tokens = await send<TokenResponse>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    })
    rotateTokens(tokens)
  } catch (error) {
    // 4xx (INVALID_REFRESH_TOKEN, VALIDATION_FAILED…): refresh token hỏng → xóa phiên.
    // NETWORK hoặc 5xx: lỗi tạm thời → giữ phiên, chỉ ném lỗi lên.
    if (error instanceof ApiError && error.status >= 400 && error.status < 500) expireSession()
    throw error
  }
}

/* ───────────────────────── Gửi request ───────────────────────── */

/**
 * Điểm vào duy nhất để gọi API.
 * - auth: false (mặc định) → gửi thẳng, không bao giờ gắn token, không bao giờ refresh.
 * - auth: true → refresh trước nếu token sắp hết hạn; gặp 401 thì refresh rồi gửi lại đúng một lần.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!options.auth) return send<T>(path, options)

  // 1. Chủ động: chưa có access token hoặc còn dưới 30 giây thì refresh trước.
  if (isAccessExpiringSoon()) await refreshOnce()

  const usedToken = getAccessToken()
  try {
    // 2. Gửi kèm Bearer token.
    return await send<T>(path, options, usedToken)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    // 3. Bị động: gặp 401. Nếu trong lúc chờ response đã có request khác refresh xong
    //    (token hiện tại khác token đã dùng) thì không refresh nữa, chỉ gửi lại.
    if (getAccessToken() === usedToken) await refreshOnce()
    // Gửi lại đúng một lần: lời gọi này không nằm trong try, 401 lần nữa thì ném thẳng.
    return send<T>(path, options, getAccessToken())
  }
}

/** Một lượt fetch: gửi JSON, đọc body, đổi lỗi thành ApiError. Không biết gì về refresh. */
async function send<T>(
  path: string,
  { method = 'GET', body, raw = false }: RequestOptions,
  accessToken?: string | null,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let res: Response
  let text: string
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    text = await res.text()
  } catch {
    throw new ApiError(0, NETWORK, 'Cannot reach server')
  }

  // 401 của Spring Security (token hết hạn/sai) có body RỖNG: không JSON.parse chuỗi rỗng.
  let json: unknown = null
  if (text) {
    try {
      json = JSON.parse(text)
    } catch {
      json = null
    }
  }

  if (!res.ok) {
    const err = (json as Partial<ApiEnvelope<unknown>> | null)?.error
    throw new ApiError(
      res.status,
      err?.code ?? `HTTP_${res.status}`,
      err?.message ?? res.statusText,
      err?.details ?? [],
    )
  }
  return raw ? (json as T) : (json as ApiEnvelope<T>).data
}
