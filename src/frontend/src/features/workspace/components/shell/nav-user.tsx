import {
  BellIcon,
  CommandIcon,
  CreditCardIcon,
  GraduationCapIcon,
  LifeBuoyIcon,
  LogOutIcon,
  UserIcon,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROUTES } from '@/config/appConfig'
import { signOut, useSession } from '@/features/auth'
import { useWorkspaceContent } from '@/features/workspace/content'

/**
 * Menu người dùng ở góc phải header: email thật từ phiên đăng nhập.
 * Các mục Notifications, Help center, Subscription… của template chưa có chức năng thật:
 * chỉ hiện ở chế độ mock.
 */
export function NavUser() {
  const { workspace, mock } = useWorkspaceContent()
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const email = session.status === 'authenticated' ? session.user.email : ''
  const admin = session.status === 'authenticated' && session.user.role === 'ADMIN'

  // Về trang chủ trước rồi mới xóa phiên: nếu xóa trước, RequireAuth sẽ kịp
  // chuyển sang trang đăng nhập (kèm next) thay vì về trang chủ.
  const onLogout = async () => {
    // Trang công khai thì ở lại, khung đổi sang khung khách.
    const publicPage = [ROUTES.ledger, ROUTES.validation].some(
      (path) => location.pathname === path || location.pathname.startsWith(`${path}/`),
    )
    if (!publicPage) await navigate(ROUTES.home, { flushSync: true })
    signOut()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={workspace.userMenu.label}
      >
        <Avatar className="size-8">
          <AvatarFallback>{email.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pointer-events-none flex flex-col gap-0.5">
            <span className="text-xs font-normal text-muted-foreground">
              {workspace.userMenu.signedInAs}
            </span>
            <span className="truncate font-medium text-foreground">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link to={admin ? ROUTES.adminAccount : ROUTES.workspaceAccount}>
              <UserIcon />
              {workspace.userMenu.account}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {__MOCK_API__ && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <BellIcon />
                {mock.notifications}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CommandIcon />
                {mock.shortcuts}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <LifeBuoyIcon />
                {mock.help}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <GraduationCapIcon />
                {mock.training}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            {!admin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <CreditCardIcon />
                    {mock.subscription}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            )}
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={onLogout}>
            <LogOutIcon />
            {workspace.userMenu.logout}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
