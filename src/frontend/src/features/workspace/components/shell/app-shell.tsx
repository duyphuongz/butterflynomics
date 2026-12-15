import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppHeader } from '@/features/workspace/components/shell/app-header'
import { AppSidebar } from '@/features/workspace/components/shell/app-sidebar'

/**
 * Khung của workspace: thanh bên trái + header + vùng nội dung.
 * Đường dẫn hiện tại lấy từ React Router để tô mục menu đang mở và hiện breadcrumb.
 * SidebarInset render thẻ <main>, nên trang con không tự bọc <main> nữa.
 * Class app-workspace bật theme của template (styles/workspace-theme.css).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <TooltipProvider>
      <div className="app-workspace overflow-hidden">
        <SidebarProvider className="relative h-svh">
          <AppSidebar pathname={pathname} />
          <SidebarInset className="md:peer-data-[variant=inset]:ml-0">
            <AppHeader pathname={pathname} />
            <div className="workspace-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6 lg:gap-3 lg:py-4">
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </TooltipProvider>
  )
}
