import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { NotFound } from '@/pages/NotFound'
import { homeOf, ROUTES } from '@/config/appConfig'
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
 * Bọc khu quản trị. Người không có quyền, kể cả chưa đăng nhập hay vừa mất quyền giữa chừng,
 * luôn thấy trang không tìm thấy.
 */
export function RequireAdmin() {
  const session = useSession()

  if (session.status === 'unknown') return <SessionPending />
  if (session.status !== 'authenticated' || session.user.role !== 'ADMIN') return <NotFound />
  return <Outlet />
}

/**
 * Bọc khu của người dùng. Chưa đăng nhập, hoặc phiên hết hạn giữa chừng (refresh hỏng), thì
 * chuyển sang đăng nhập kèm `next`. Quản trị viên không dùng khu này nên về khu quản trị.
 */
export function RequireUser() {
  const session = useSession()
  const location = useLocation()

  if (session.status === 'unknown') return <SessionPending />
  if (session.status === 'anonymous') {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${ROUTES.login}?next=${next}`} replace />
  }
  if (session.user.role === 'ADMIN') return <Navigate to={ROUTES.admin} replace />
  return <Outlet />
}

/**
 * Bọc trang đăng nhập/đăng ký. Đã đăng nhập (kể cả vừa đăng nhập xong trên chính trang này)
 * thì chuyển tới `next` hợp lệ, không có thì tới trang đầu của vai trò.
 */
export function GuestOnly() {
  const session = useSession()
  const [params] = useSearchParams()

  if (session.status === 'unknown') return <SessionPending />
  if (session.status === 'authenticated') {
    return <Navigate to={safeNext(params.get('next')) ?? homeOf(session.user.role)} replace />
  }
  return <Outlet />
}
