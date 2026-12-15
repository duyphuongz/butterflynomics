import { Link } from 'react-router-dom'
import { useSiteContent } from '@/config/siteContent'
import { useSession } from '@/features/auth'

export function AccountLink({ className }: { className: string }) {
  const { nav } = useSiteContent()
  const { status } = useSession()
  const target = status === 'authenticated' ? nav.workspace : nav.signup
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
