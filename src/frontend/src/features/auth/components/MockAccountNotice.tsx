import { getAuthContent } from '@/features/auth/content'
import { useLanguage } from '@/hooks/useLanguage'
import { DEMO_ACCOUNT, ADMIN_ACCOUNT } from '@/mocks/demoAccount'

/** Hộp tài khoản thử trên trang đăng nhập. Chỉ render ở chế độ mock (xem pages/Login). */
export function MockAccountNotice() {
  const { mockNotice } = getAuthContent(useLanguage())
  return (
    <div role="note" className="rounded-lg border border-dashed bg-muted/50 px-4 py-3 text-sm">
      <p className="font-medium">{mockNotice.title}</p>
      <p className="text-ink-muted">{mockNotice.body}</p>
      {[DEMO_ACCOUNT, ADMIN_ACCOUNT].map((account) => (
        <dl key={account.email} className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-ink-muted">
            {account === ADMIN_ACCOUNT ? mockNotice.admin : mockNotice.user}
          </dt>
          <dd className="font-mono select-all [overflow-wrap:anywhere]">{account.email}</dd>
          <dt className="text-ink-muted">{mockNotice.passwordLabel}</dt>
          <dd className="font-mono select-all">{account.password}</dd>
        </dl>
      ))}
    </div>
  )
}
