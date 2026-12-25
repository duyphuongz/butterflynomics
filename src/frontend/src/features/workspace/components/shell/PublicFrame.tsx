import type { ReactNode } from 'react'
import { useSession } from '@/features/auth'
import { AppShell } from './app-shell'
import { ThemeHotkey } from './theme-provider'
import { SessionPending } from '@/routes/guards'
import { PublicShell } from './PublicShell'

/** Cùng một đường dẫn, khung đổi theo người xem. Chưa biết phiên thì chờ, không nháy khung khách. */
export function PublicFrame({ children }: { children: ReactNode }) {
  const session = useSession()
  if (session.status === 'unknown') return <SessionPending />
  if (session.status === 'authenticated')
    return (
      <>
        <ThemeHotkey />
        <AppShell>{children}</AppShell>
      </>
    )
  return <PublicShell>{children}</PublicShell>
}
