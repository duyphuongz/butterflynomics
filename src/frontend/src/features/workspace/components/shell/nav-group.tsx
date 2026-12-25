import {
  useSidebar,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { ROUTES } from '@/config/appConfig'
import { adminRange } from '@/features/admin/format'
import { Link, useSearchParams } from 'react-router-dom'
import type { SidebarNavGroup } from '@/features/workspace/components/shell/app-shared'

export function NavGroup({ label, items, pathname }: SidebarNavGroup & { pathname?: string }) {
  const [params] = useSearchParams()
  const periodLink = (path?: string) => path === ROUTES.admin || path === ROUTES.adminAi
  const suffix = periodLink(pathname) && params.has('range') ? '?range=' + adminRange(params) : ''
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarGroup className="lg:py-1">
      {label && (
        <SidebarGroupLabel className="lg:h-6 group-data-[collapsible=icon]:hidden">
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton asChild tooltip={item.title} isActive={item.path === pathname}>
              <Link
                to={periodLink(item.path) ? item.path + suffix : (item.path ?? '#')}
                aria-current={item.path === pathname ? 'page' : undefined}
                onClick={() => setOpenMobile(false)}
              >
                {item.icon}
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
