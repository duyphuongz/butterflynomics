import { Navigate, Outlet, useLocation, useMatch, useSearchParams } from 'react-router-dom'
import { NotFound } from '@/pages/NotFound'
import { ROUTES } from '@/config/appConfig'
import { safeNext, getAuthContent, useSession } from '@/features/auth'
import { useLanguage } from '@/hooks/useLanguage'

/** Khung chờ khi chưa biết đã đăng nhập hay chưa: không nháy sang trang khác. */
export function SessionPending() {
  const { session } = getAuthContent(useLanguage())
  return (
    <main aria-busy="true" className="px-ds-5 py-ds-8">
      <p className="body m-0 text-center text-ink-muted">{session.pending}</p>
    </main>
  )
}

/**
 * Bọc các route cần đăng nhập. Phiên hết hạn giữa chừng (refresh hỏng) cũng đi qua đây:
 * khu quản trị luôn trả trang không tìm thấy cho người không có quyền.
 * Các trang riêng khác chuyển sang đăng nhập kèm `next`.
 */
export function RequireAuth() {
  const session = useSession()
  const location = useLocation()
  const admin = useMatch(ROUTES.admin + '/*')

  if (session.status === 'unknown') return <SessionPending />
  if (admin && (session.status !== 'authenticated' || session.user.role !== 'ADMIN'))
    return <NotFound />
  if (session.status === 'anonymous') {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${ROUTES.login}?next=${next}`} replace />
  }
  return <Outlet />
}

/**
 * Bọc trang đăng nhập/đăng ký. Đã đăng nhập (kể cả vừa đăng nhập xong trên chính trang này)
 * thì chuyển tới `next` hợp lệ, không có thì tới workspace.
 */
export function GuestOnly() {
  const session = useSession()
  const [params] = useSearchParams()

  if (session.status === 'unknown') return <SessionPending />
  if (session.status === 'authenticated') {
    return <Navigate to={safeNext(params.get('next')) ?? ROUTES.workspace} replace />
  }
  return <Outlet />
}
