import { getAuthContent } from '@/features/auth/content'
import { useLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT } from '@/mocks/demoAccount'

/** Hộp tài khoản thử trên trang đăng nhập. Chỉ render ở chế độ mock (xem pages/Login). */
export function MockAccountNotice() {
  const { mockNotice } = getAuthContent(useLanguage())
  return (
    <div role="note" className="rounded-lg border border-dashed bg-muted/50 px-4 py-3 text-sm">
      <p className="font-medium">{mockNotice.title}</p>
      <p className="text-muted-foreground">{mockNotice.body}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">{mockNotice.emailLabel}</dt>
        <dd className="font-mono select-all">{DEMO_ACCOUNT.email}</dd>
        <dt className="text-muted-foreground">{mockNotice.passwordLabel}</dt>
        <dd className="font-mono select-all">{DEMO_ACCOUNT.password}</dd>
      </dl>
    </div>
  )
}
