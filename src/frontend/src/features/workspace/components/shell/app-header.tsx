import { BellIcon, SendIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useSidebar } from '@/components/ui/sidebar'
import { useWorkspaceContent } from '@/features/workspace/content'
import { AppBreadcrumbs } from '@/features/workspace/components/shell/app-breadcrumbs'
import { CustomSidebarTrigger } from '@/features/workspace/components/shell/custom-sidebar-trigger'
import { useNavigation } from '@/features/workspace/components/shell/app-shared'
import { NavUser } from '@/features/workspace/components/shell/nav-user'

// Nút "Send" và "Notifications" của template chưa có chức năng thật: chỉ hiện ở chế độ mock.
export function AppHeader({ pathname }: { pathname?: string }) {
  const { workspace, mock } = useWorkspaceContent()
  const { isMobile } = useSidebar()
  const { navLinks } = useNavigation()
  const activeItem = navLinks.find((item) => item.path === pathname)
  return (
    <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4 md:px-6">
      <div className="flex items-center gap-1.5 sm:gap-3">
        {isMobile && <CustomSidebarTrigger />}
        <AppBreadcrumbs page={activeItem} />
        {__MOCK_API__ && <Badge variant="outline">{workspace.mockBadge}</Badge>}
      </div>
      <div className="flex items-center gap-1.5 sm:gap-3">
        {__MOCK_API__ && (
          <>
            <Button aria-label={mock.send} size="icon-sm" variant="outline">
              <SendIcon />
            </Button>
            <Button aria-label={mock.notifications} size="icon-sm" variant="outline">
              <BellIcon />
            </Button>
            <Separator
              className="hidden h-4 data-[orientation=vertical]:self-center sm:block"
              orientation="vertical"
            />
          </>
        )}
        <NavUser />
      </div>
    </header>
  )
}
