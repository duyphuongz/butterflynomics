import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useNavigation } from './app-shared'
import { AppHeader } from '@/features/workspace/components/shell/app-header'
import { AppSidebar } from '@/features/workspace/components/shell/app-sidebar'

/**
 * Khung của workspace và khu quản trị: thanh bên trái + header + vùng nội dung.
 * Đường dẫn hiện tại lấy từ React Router để tô mục menu đang mở và hiện breadcrumb.
 * SidebarInset render thẻ <main>, nên trang con không tự bọc <main> nữa.
 * Class app-workspace bật theme của template (styles/workspace-theme.css).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { page, navGroups } = useNavigation(pathname)
  return (
    <TooltipProvider>
      <div className="app-workspace overflow-hidden">
        <SidebarProvider className="relative h-svh">
          <AppSidebar pathname={page?.path} navGroups={navGroups} />
          <SidebarInset className="min-w-0 md:peer-data-[variant=inset]:ml-0">
            <AppHeader page={page} />
            <div className="workspace-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6 lg:gap-3 lg:py-4">
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </TooltipProvider>
  )
}
