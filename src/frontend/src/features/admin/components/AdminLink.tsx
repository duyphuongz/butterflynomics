import type { ReactNode } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import { Back, Go, More } from '@/components/common/PageHeader'
import { ROUTES } from '@/config/appConfig'
import { useAdminContent } from '@/features/admin/content'
import { nodeState } from '@/features/admin/navigation'
import { costsContent } from '@/features/admin/costsContent'
import { useLanguage } from '@/hooks/useLanguage'

export function AdminBack({ page }: { page: 'adminAnalysis' | 'adminNode' | 'adminProvider' }) {
  const { state } = useLocation()
  const t = useAdminContent()
  const language = useLanguage()
  const { pathname = '', search = '' } = state ?? {}
  if (pathname === ROUTES.admin) return <Back to={{ pathname, search }}>{t.overview}</Back>
  if (pathname === ROUTES.adminCosts)
    return <Back to={{ pathname, search }}>{costsContent[language].title}</Back>
  if (page === 'adminProvider') return <Back to={ROUTES.adminApi}>{t.api}</Back>
  if (page === 'adminNode') {
    const run = matchPath(ROUTES.adminAnalysis, pathname)
    if (run)
      return (
        <Back to={{ pathname, search }} state={state.analysis}>
          {t.jobTypes.ANALYZE} {run.params.analysisId}
        </Back>
      )
    return <Back to={ROUTES.adminGraph}>{t.graph}</Back>
  }
  if (matchPath(ROUTES.adminNode, pathname)) return <Back to={pathname}>{t.entity}</Back>
  return (
    <Back to={{ pathname: ROUTES.adminAi, search: pathname === ROUTES.adminAi ? search : '' }}>
      {t.ai}
    </Back>
  )
}

// Bật khi đã có trang đích trong AppRoutes.
export const adminPages = {
  admin: true,
  adminAi: true,
  adminLive: true,
  adminGuide: true,
  adminGuideTask: true,
  adminAnalysis: true,
  adminGraph: true,
  adminNode: true,
  adminApi: true,
  adminProvider: true,
  adminCosts: true,
  adminBudget: true,
  adminPrices: true,
  adminAccount: true,
  adminSettings: true,
} satisfies Record<Extract<keyof typeof ROUTES, `admin${string}`>, boolean>

function DetailLink({ to, node, children }: { to: string; node: boolean; children: ReactNode }) {
  const location = useLocation()
  const { pathname, search, state } = location
  const back = node
    ? nodeState(location)
    : state?.pathname === to
      ? state.analysis
      : { pathname, search }
  return (
    <Go to={to} state={back}>
      {children}
    </Go>
  )
}

export function AdminLink({
  page,
  id,
  suffix = '',
  more,
  children,
}: {
  page: keyof typeof adminPages
  id?: string
  suffix?: string
  more?: boolean
  children: ReactNode
}) {
  if (!adminPages[page]) return <span className="text-ink-muted">{children}</span>
  const to = ROUTES[page].replace(/:\w+/, encodeURIComponent(id ?? '')) + suffix
  if (page === 'adminNode' || page === 'adminAnalysis' || page === 'adminProvider')
    return (
      <DetailLink to={to} node={page === 'adminNode'}>
        {children}
      </DetailLink>
    )
  const Link = more ? More : Go
  return <Link to={to}>{children}</Link>
}
