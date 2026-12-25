/**
 * Đi sang cổng thanh toán và nhận ra lúc quay lại. Kết quả luôn đọc từ GET /api/me/billing,
 * không đọc tham số trên URL: trước khi đi chỉ nhớ lần trả tiền gần nhất, quay lại thấy có lần
 * mới hơn thì báo kết quả của lần đó.
 */
const MARK = 'bfn.billing.checkout'

export const browser = {
  /** Rời web sang địa chỉ khác. Tách riêng vì jsdom không điều hướng được. */
  go(url: string) {
    window.location.assign(url)
  },
}

export function leaveForGateway(redirectUrl: string, lastPaymentId: string | undefined) {
  try {
    sessionStorage.setItem(MARK, lastPaymentId ?? '')
  } catch {
    // Không lưu được thì quay lại chỉ thiếu dòng báo kết quả.
  }
  browser.go(redirectUrl)
}

/** null khi không phải vừa đi sang cổng. */
export function paymentMark(): string | null {
  try {
    return sessionStorage.getItem(MARK)
  } catch {
    return null
  }
}

export function clearPaymentMark() {
  try {
    sessionStorage.removeItem(MARK)
  } catch {
    // Bỏ qua.
  }
}

/** Đã chờ xác nhận quá 15 phút. */
export const isOverdue = (since: string, now = Date.now()) => now - Date.parse(since) > 15 * 60_000
