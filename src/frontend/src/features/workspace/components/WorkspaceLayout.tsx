import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import { Outlet } from 'react-router-dom'
import { AppShell } from '@/features/workspace/components/shell/app-shell'
import { ThemeHotkey } from '@/features/workspace/components/shell/theme-provider'

/**
 * Layout chung của mọi trang /workspace/* và /admin/* với phím D và khung sidebar/header.
 * Trang con render vào <Outlet />. Font Geist nạp ở đây nên chỉ tải
 * cùng chunk workspace, landing không tải.
 */
export function WorkspaceLayout() {
  return (
    <>
      <ThemeHotkey />
      <AppShell>
        <Outlet />
      </AppShell>
    </>
  )
}
