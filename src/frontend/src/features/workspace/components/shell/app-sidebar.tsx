import { PlusIcon, SearchIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import mark from '@ds/assets/Logo/butterflynomics-mark.svg?url'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { ROUTES } from '@/config/appConfig'
import { CustomSidebarTrigger } from '@/features/workspace/components/shell/custom-sidebar-trigger'
import { LatestChange } from '@/features/workspace/components/shell/latest-change'
import { NavGroup } from '@/features/workspace/components/shell/nav-group'
import { useNavigation } from '@/features/workspace/components/shell/app-shared'
import { useWorkspaceContent } from '@/features/workspace/content'

// Nút "New Conversation", ô tìm kiếm và thẻ "Latest change" của template chưa có chức năng
// thật phía sau: chỉ hiện ở chế độ mock (pnpm dev:mock) để xem giao diện đầy đủ.
export function AppSidebar({ pathname }: { pathname?: string }) {
  const { workspace, mock } = useWorkspaceContent()
  const { footerNavLinks, navGroups } = useNavigation()
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="h-14 flex-row items-center justify-end">
        <SidebarMenuButton asChild className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <Link to={ROUTES.home} aria-label={workspace.brandLabel}>
            {/* Logo dùng đúng file SVG của Design System (không vẽ lại). */}
            <img src={mark} alt="" className="size-5 shrink-0" />
            <span className="font-medium">{workspace.brand}</span>
          </Link>
        </SidebarMenuButton>
        <CustomSidebarTrigger />
      </SidebarHeader>
      <SidebarContent className="workspace-scroll overscroll-contain">
        {__MOCK_API__ && (
          <SidebarGroup>
            <SidebarMenuItem className="flex items-center gap-2">
              <SidebarMenuButton
                variant={pathname === ROUTES.workspace ? 'outline' : 'default'}
                className={
                  pathname === ROUTES.workspace
                    ? 'min-w-8'
                    : 'min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground'
                }
                tooltip={mock.quickCreate}
              >
                <PlusIcon />
                <span>{mock.newConversation}</span>
              </SidebarMenuButton>
              <Button
                aria-label={mock.search}
                className="size-8 group-data-[collapsible=icon]:opacity-0"
                size="icon"
                variant="outline"
              >
                <SearchIcon />
              </Button>
            </SidebarMenuItem>
          </SidebarGroup>
        )}
        {navGroups.map((group, index) => (
          <NavGroup key={`sidebar-group-${index}`} {...group} pathname={pathname} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        {__MOCK_API__ && <LatestChange />}
        <SidebarMenu className={__MOCK_API__ ? 'mt-2' : undefined}>
          {footerNavLinks.map((item) => (
            <SidebarMenuItem key={item.path}>
              <SidebarMenuButton
                asChild
                className="text-muted-foreground"
                isActive={item.path === pathname}
                size="sm"
              >
                <Link to={item.path ?? ROUTES.home}>
                  {item.icon}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
