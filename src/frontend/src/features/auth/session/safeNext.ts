/**
 * Chỉ nhận `next` là đường dẫn nội bộ, để trang đăng nhập không thành công cụ
 * chuyển hướng sang site khác (open redirect).
 * - Phải bắt đầu bằng "/".
 * - Không bắt đầu bằng "//" (trình duyệt hiểu là "https://<host khác>").
 * - Không bắt đầu bằng "/\" (trình duyệt đổi "\" thành "/", thành "//").
 * - Không chứa tab, xuống dòng (trình duyệt xóa chúng, "/\t/x.com" thành "//x.com").
 */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/')) return null
  if (value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\t\n\r]/.test(value)) return null
  return value
}
