/** Response giống backend thật, dùng chung cho các backend giả trong src/mocks. */

export type MockFieldIssue = { field: string; message: string }

export function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

/** Bọc ApiResponse thành công. */
export const ok = (data: unknown, status = 200) =>
  json(status, { success: true, statusCode: status, data, error: null })

/** Bọc ApiResponse lỗi. */
export const fail = (
  status: number,
  code: string,
  message: string,
  details: MockFieldIssue[] = [],
  headers: Record<string, string> = {},
) =>
  json(
    status,
    { success: false, statusCode: status, data: null, error: { code, message, details } },
    headers,
  )

export const unavailable = () => fail(503, 'SERVICE_UNAVAILABLE', 'Mock: service unavailable')

/** 401 của Spring Security khi Bearer token sai/hết hạn: body rỗng. */
export const unauthorized = () => new Response(null, { status: 401 })
