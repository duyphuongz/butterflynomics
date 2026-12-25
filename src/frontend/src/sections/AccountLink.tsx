import { Link } from 'react-router-dom'
import { useSiteContent } from '@/config/siteContent'
import { useSession } from '@/features/auth'

export function AccountLink({ className }: { className: string }) {
  const { nav } = useSiteContent()
  const session = useSession()
  const { status } = session
  const target =
    session.status !== 'authenticated'
      ? nav.signup
      : session.user.role === 'ADMIN'
        ? nav.admin
        : nav.workspace
  return (
    <Link
      className={className}
      style={{ visibility: status === 'unknown' ? 'hidden' : undefined }}
      to={target.href}
    >
      {target.label}
    </Link>
  )
}
