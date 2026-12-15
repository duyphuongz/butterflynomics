/** Khớp record FieldIssue của backend: lỗi gắn với một trường cụ thể. */
export type FieldIssue = { field: string; message: string }

/** Mã lỗi phía client, không đến từ backend. */
export const NETWORK = 'NETWORK'

/**
 * Mọi lỗi của tầng gọi API đều là ApiError, để nơi gọi chỉ cần xét `code`.
 * - Lỗi từ backend: code lấy từ body.error.code (VALIDATION_FAILED, INVALID_CREDENTIALS…).
 * - Response lỗi không có body chuẩn (vd 401 của Spring Security): code = HTTP_<status>.
 * - Không tới được máy chủ: status = 0, code = NETWORK.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: FieldIssue[]

  constructor(status: number, code: string, message: string, details: FieldIssue[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/** Mã lỗi của một giá trị bất kỳ bị bắt trong catch: ApiError thì lấy code, còn lại là UNKNOWN. */
export function errorCode(error: unknown): string {
  return error instanceof ApiError ? error.code : 'UNKNOWN'
}
