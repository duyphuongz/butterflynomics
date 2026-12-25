import { useSession } from '@/features/auth'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { Badge } from '@/components/ui/badge'
import { useSidebar } from '@/components/ui/sidebar'
import { useWorkspaceContent } from '@/features/workspace/content'
import { AppBreadcrumbs, type AppBreadcrumbPage } from './app-breadcrumbs'
import { CustomSidebarTrigger } from '@/features/workspace/components/shell/custom-sidebar-trigger'
import { NavUser } from '@/features/workspace/components/shell/nav-user'

export function AppHeader({ page }: { page?: AppBreadcrumbPage }) {
  const { workspace } = useWorkspaceContent()
  const session = useSession()
  const { isMobile } = useSidebar()
  return (
    <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4 md:px-6">
      <div className="flex items-center gap-1.5 sm:gap-3">
        {isMobile && <CustomSidebarTrigger />}
        <AppBreadcrumbs page={page} />
        {__MOCK_API__ && (
          <Badge className="hidden sm:inline-flex" variant="outline">
            {workspace.mockBadge}
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-1.5 sm:gap-3">
        {session.status === 'authenticated' && (
          <NotificationBell key={session.user.userId} admin={session.user.role === 'ADMIN'} />
        )}
        <NavUser />
      </div>
    </header>
  )
}
