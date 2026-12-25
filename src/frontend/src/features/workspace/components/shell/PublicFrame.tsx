import type { ReactNode } from 'react'
import { useSession } from '@/features/auth'
import { AppShell } from './app-shell'
import { ThemeHotkey } from './theme-provider'
import { SessionPending } from '@/routes/guards'
import { PublicShell } from './PublicShell'

/**
 * Cùng một đường dẫn, khung đổi theo người xem. Chưa biết phiên thì chờ, không nháy khung khách.
 * Quản trị viên xem như khách: các trang này không thuộc khu quản trị.
 */
export function PublicFrame({ children }: { children: ReactNode }) {
  const session = useSession()
  if (session.status === 'unknown') return <SessionPending />
  if (session.status === 'authenticated' && session.user.role === 'USER')
    return (
      <>
        <ThemeHotkey />
        <AppShell>{children}</AppShell>
      </>
    )
  return <PublicShell>{children}</PublicShell>
}
