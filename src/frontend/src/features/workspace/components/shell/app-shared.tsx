import type { ReactNode } from 'react'
import {
  ActivityIcon,
  BarChart3Icon,
  HelpCircleIcon,
  HouseIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
  PlugIcon,
  Settings2Icon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'
import { ROUTES } from '@/config/appConfig'
import { workspaceContent } from '@/features/workspace/content'
import { useLanguage } from '@/hooks/useLanguage'

export type SidebarNavItem = {
  title: string
  path?: string
  icon?: ReactNode
  subItems?: SidebarNavItem[]
}

export type SidebarNavGroup = {
  label?: string
  items: SidebarNavItem[]
}

function buildNavigation({ workspace, mock }: typeof workspaceContent.vi) {
  /**
   * Menu của thanh bên. Bản thật chỉ đặt link tới trang đã có;
   * chế độ mock thêm menu mẫu của template (xem templateNavGroups).
   * Thêm trang mới: thêm route trong AppRoutes, rồi thêm một mục ở đây.
   * Mục có `subItems` thành nhóm thu gọn được (xem NavGroup).
   */
  const appNavGroups: SidebarNavGroup[] = [
    {
      items: [{ title: workspace.nav.overview, path: ROUTES.workspace, icon: <LayoutGridIcon /> }],
    },
    {
      label: workspace.nav.personalGroup,
      items: [{ title: workspace.nav.account, path: ROUTES.workspaceAccount, icon: <UserIcon /> }],
    },
  ]

  /**
   * Menu mẫu nguyên bản của template (chưa có trang thật phía sau, link "#/...").
   * Chỉ hiện ở chế độ mock để xem giao diện đầy đủ; khi làm trang thật thì chuyển mục
   * tương ứng lên appNavGroups với đường dẫn thật.
   */
  const templateNavGroups: SidebarNavGroup[] = [
    {
      label: mock.today,
      items: [
        { title: mock.queue, path: '#/queue', icon: <ListChecksIcon /> },
        { title: mock.teamInsights, path: '#/team-insights', icon: <BarChart3Icon /> },
      ],
    },
    {
      label: mock.inbox,
      items: [
        {
          title: mock.conversations,
          icon: <MessageSquareTextIcon />,
          subItems: [
            { title: mock.unassigned, path: '#/inbox/unassigned' },
            { title: mock.assigned, path: '#/inbox/assigned' },
            { title: mock.closed, path: '#/inbox/closed' },
          ],
        },
        { title: mock.customers, path: '#/customers', icon: <UsersIcon /> },
        { title: mock.channels, path: '#/channels', icon: <PlugIcon /> },
      ],
    },
    {
      label: mock.organization,
      items: [
        {
          title: mock.workspace,
          icon: <SettingsIcon />,
          subItems: [
            { title: mock.branding, path: '#/workspace/branding' },
            { title: mock.team, path: '#/workspace/team' },
            { title: mock.apiKeys, path: '#/workspace/api-keys' },
            { title: mock.webhooks, path: '#/workspace/webhooks' },
            { title: mock.billing, path: '#/workspace/billing' },
          ],
        },
        { title: mock.settings, path: '#/settings', icon: <Settings2Icon /> },
      ],
    },
  ]

  const templateFooterLinks: SidebarNavItem[] = [
    { title: mock.help, path: '#/help', icon: <HelpCircleIcon /> },
    { title: mock.status, path: '#/status', icon: <ActivityIcon /> },
  ]

  const navGroups: SidebarNavGroup[] = __MOCK_API__
    ? [...appNavGroups, ...templateNavGroups]
    : appNavGroups

  const footerNavLinks: SidebarNavItem[] = [
    { title: workspace.nav.home, path: ROUTES.home, icon: <HouseIcon /> },
    ...(__MOCK_API__ ? templateFooterLinks : []),
  ]

  /** Danh sách phẳng mọi mục, để header tìm tiêu đề trang hiện tại cho breadcrumb. */
  const navLinks: SidebarNavItem[] = [
    ...navGroups.flatMap((group) =>
      group.items.flatMap((item) => (item.subItems?.length ? [item, ...item.subItems] : [item])),
    ),
    ...footerNavLinks,
  ]
  return { navGroups, footerNavLinks, navLinks }
}

const navigation = {
  vi: buildNavigation(workspaceContent.vi),
  en: buildNavigation(workspaceContent.en),
}

export function useNavigation() {
  return navigation[useLanguage()]
}
