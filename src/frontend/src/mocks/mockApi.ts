import { handleAdminRequest } from './adminMock'
import { handleLedgerRequest } from './ledgerMock'
import { handleValidationRequest } from './validationMock'
import type { Me, TokenResponse } from '@/types/auth.types'
import { ADMIN_ACCOUNT, DEMO_ACCOUNT } from './demoAccount'
import { fail, json, ok, unauthorized, type MockFieldIssue } from './responses'
import { handleNotificationRequest } from './notifications'
import { handleScenarioRequest } from './scenarioMock'
import { handleWorkspaceRequest } from './workspaceMock'

/**
 * Backend giả cho chế độ mock (`pnpm dev:mock`): chặn mọi fetch tới /api/* và trả lời
 * đúng hợp đồng API của backend thật, nên toàn bộ code frontend
 * (client.ts, refresh token, sessionStore, guard) chạy y như khi có backend.
 *
 * Dữ liệu sống trong localStorage của trình duyệt (key bfn.mock.*). Mật khẩu lưu dạng
 * chữ thường: chỉ chấp nhận được vì đây là dữ liệu giả, không bao giờ chạy ở bản build thật.
 */

const USERS_KEY = 'bfn.mock.users'
const REFRESH_KEY = 'bfn.mock.refreshTokens'
const ACCESS_TTL_SECONDS = 1800
const REFRESH_TTL_SECONDS = 1_209_600
/** Trễ giả lập để thấy trạng thái "đang xử lý" của nút. */
const DELAY_MS = 400

type MockUser = Me & { password: string }
type StoredRefresh = Record<string, { email: string; expiresAt: number }>
type FieldIssue = MockFieldIssue

/** Access token chỉ trong bộ nhớ (như server thật quên nó khi khởi động lại). */
const accessTokens = new Map<string, { email: string; expiresAt: number }>()

/* ── Lưu trữ ── */

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage lỗi: dữ liệu mock chỉ sống trong phiên này */
  }
}

function readUsers(): MockUser[] {
  // Tài khoản cũ không có role, kể cả khi trùng email mẫu.
  const users = load<MockUser[]>(USERS_KEY, []).map((user): MockUser => ({
    ...user,
    role: user.userId === 'admin-user' && user.role === 'ADMIN' ? 'ADMIN' : 'USER',
  }))
  const samples: MockUser[] = [
    { userId: 'demo-user', ...DEMO_ACCOUNT, role: 'USER' },
    { userId: 'admin-user', ...ADMIN_ACCOUNT, role: 'ADMIN' },
  ]
  for (const sample of samples) {
    if (!users.some((user) => user.email.toLowerCase() === sample.email)) users.push(sample)
  }
  return users
}

const findUser = (email: string) =>
  readUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase())

/* ── Token ── */

function issueTokens(email: string): TokenResponse {
  const now = Date.now()
  const accessToken = `mock-access-${crypto.randomUUID()}`
  const refreshToken = `mock-refresh-${crypto.randomUUID()}`
  accessTokens.set(accessToken, { email, expiresAt: now + ACCESS_TTL_SECONDS * 1000 })
  const refresh = load<StoredRefresh>(REFRESH_KEY, {})
  refresh[refreshToken] = { email, expiresAt: now + REFRESH_TTL_SECONDS * 1000 }
  save(REFRESH_KEY, refresh)
  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: ACCESS_TTL_SECONDS,
    refreshToken,
    refreshExpiresIn: REFRESH_TTL_SECONDS,
  }
}

function authenticatedUser(init?: RequestInit): MockUser | null {
  const header = new Headers(init?.headers).get('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const entry = accessTokens.get(token)
  if (!entry || entry.expiresAt < Date.now()) return null
  return findUser(entry.email) ?? null
}

function readBody(init?: RequestInit): Record<string, string> {
  try {
    return typeof init?.body === 'string' ? JSON.parse(init.body) : {}
  } catch {
    return {}
  }
}

function missingFields(body: Record<string, string>, fields: string[]): FieldIssue[] {
  return fields.filter((f) => !body[f]).map((field) => ({ field, message: 'must not be blank' }))
}

/* ── Xử lý từng endpoint ── */

/** Bài, lượt dùng, gói và hóa đơn: chỉ vai trò USER. */
const USER_ONLY =
  /^\/api\/(analyses|me\/(quota|analyses|ledger-results|milestones|usage|billing|invoices))(\/|$)/

/**
 * Trả lời một request tới /api/* như backend thật. Tách riêng để test không cần fetch.
 * `target` là đường dẫn, có thể kèm query (vd /api/me/analyses?limit=5).
 */
export function handleMockRequest(target: string, init: RequestInit = {}): Response {
  const url = new URL(target, 'http://mock.local')
  const path = url.pathname
  const method = (init.method ?? 'GET').toUpperCase()
  if (path === '/api/admin' || path.startsWith('/api/admin/')) {
    return handleAdminRequest(method, url, authenticatedUser(init), readBody(init))
  }
  const ledger = handleLedgerRequest(method, url)
  if (ledger) return ledger
  const validation = handleValidationRequest(method, url)
  if (validation) return validation
  const body = readBody(init)
  const notifications = handleNotificationRequest(method, url, body, authenticatedUser(init))
  if (notifications) return notifications

  if (method === 'POST' && path === '/api/auth/login') {
    const missing = missingFields(body, ['email', 'password'])
    if (missing.length) return fail(400, 'VALIDATION_FAILED', 'Invalid data', missing)
    const user = findUser(body.email)
    if (!user || user.password !== body.password) {
      return fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
    }
    return ok(issueTokens(user.email))
  }

  if (method === 'POST' && path === '/api/auth/register') {
    const missing = missingFields(body, ['email', 'password', 'confirmPassword'])
    if (missing.length) return fail(400, 'VALIDATION_FAILED', 'Invalid data', missing)
    if (findUser(body.email)) return fail(409, 'EMAIL_ALREADY_USED', 'Email is already used')
    if (body.password !== body.confirmPassword) {
      return fail(400, 'PASSWORD_CONFIRMATION_MISMATCH', 'Passwords do not match')
    }
    const user: MockUser = {
      userId: crypto.randomUUID(),
      role: 'USER',
      email: body.email.trim(),
      password: body.password,
    }
    save(USERS_KEY, [...readUsers(), user])
    return ok(issueTokens(user.email), 201)
  }

  if (method === 'POST' && path === '/api/auth/refresh') {
    if (!body.refreshToken) {
      return fail(400, 'VALIDATION_FAILED', 'Invalid data', missingFields(body, ['refreshToken']))
    }
    const refresh = load<StoredRefresh>(REFRESH_KEY, {})
    const entry = refresh[body.refreshToken]
    if (!entry || entry.expiresAt < Date.now()) {
      return fail(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid')
    }
    // Xoay vòng: refresh token cũ hết hiệu lực ngay khi đổi lấy cặp mới.
    delete refresh[body.refreshToken]
    save(REFRESH_KEY, refresh)
    return ok(issueTokens(entry.email))
  }

  if (method === 'GET' && path === '/api/me') {
    const user = authenticatedUser(init)
    // /api/me trả object trần, không bọc ApiResponse (giống backend thật).
    return user
      ? json(200, { userId: user.userId, email: user.email, role: user.role })
      : unauthorized()
  }

  if (method === 'POST' && path === '/api/auth/change-password') {
    const user = authenticatedUser(init)
    if (!user) return unauthorized()
    const missing = missingFields(body, ['oldPassword', 'newPassword', 'confirmNewPassword'])
    if (missing.length) return fail(400, 'VALIDATION_FAILED', 'Invalid data', missing)
    if (body.oldPassword !== user.password) {
      return fail(400, 'CURRENT_PASSWORD_INCORRECT', 'Current password is incorrect')
    }
    if (body.newPassword !== body.confirmNewPassword) {
      return fail(400, 'PASSWORD_CONFIRMATION_MISMATCH', 'Passwords do not match')
    }
    save(
      USERS_KEY,
      readUsers().map((u) => (u.email === user.email ? { ...u, password: body.newPassword } : u)),
    )
    return ok(null)
  }

  // Quản trị viên không dùng chức năng của người dùng (spec 020). Backend thật cũng phải chặn.
  if (USER_ONLY.test(path) && authenticatedUser(init)?.role === 'ADMIN') {
    return fail(403, 'FORBIDDEN', 'Access denied')
  }

  // Trang Tổng quan: quota, phân tích, tin nóng, sổ dự đoán, mốc sắp tới.
  const workspace = handleWorkspaceRequest(
    method,
    path,
    url.searchParams,
    body,
    authenticatedUser(init),
  )
  if (workspace) return workspace

  return fail(404, 'NOT_FOUND', `No mock handler for ${method} ${path}`)
}

/** Như handleMockRequest, thêm endpoint phải đọc lại phản hồi khác nên trả bất đồng bộ. */
export async function handleMockFetch(target: string, init: RequestInit = {}): Promise<Response> {
  const scenario = await handleScenarioRequest(target, init, handleMockRequest)
  return scenario ?? handleMockRequest(target, init)
}

/** Thay window.fetch: request tới /api/* đi vào backend giả, còn lại đi mạng như thường. */
export function installMockApi() {
  const realFetch = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const target = new URL(url, window.location.origin)
    if (!target.pathname.startsWith('/api/')) return realFetch(input, init)
    await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
    return handleMockFetch(target.pathname + target.search, init)
  }
  console.info('[mock] Backend giả đang bật.')
}
