import { Sidebar, SidebarContent, SidebarHeader } from '@/components/ui/sidebar'
import { CustomSidebarTrigger } from '@/features/workspace/components/shell/custom-sidebar-trigger'
import { NavGroup } from '@/features/workspace/components/shell/nav-group'
import type { SidebarNavGroup } from './app-shared'

export function AppSidebar({
  pathname,
  navGroups,
}: {
  pathname?: string
  navGroups: SidebarNavGroup[]
}) {
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="h-14 flex-row items-center justify-end">
        <CustomSidebarTrigger />
      </SidebarHeader>
      <SidebarContent className="workspace-scroll overscroll-contain">
        {navGroups.map((group, index) => (
          <NavGroup key={`sidebar-group-${index}`} {...group} pathname={pathname} />
        ))}
      </SidebarContent>
    </Sidebar>
  )
}
