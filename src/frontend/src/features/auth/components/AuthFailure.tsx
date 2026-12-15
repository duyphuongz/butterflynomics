/** Thông báo chung dưới nút gửi khi máy chủ từ chối hoặc không kết nối được. */
export function AuthFailure({ title, message }: { title: string; message: string }) {
  return (
    <div role="status" className="rounded-lg border px-4 py-3 text-sm">
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground">{message}</p>
    </div>
  )
}
