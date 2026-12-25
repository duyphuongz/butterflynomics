import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import wordmark from '@ds/assets/Logo/butterflynomics-wordmark.svg?url'
import wordmarkInverse from '@ds/assets/Logo/butterflynomics-wordmark-inverse.svg?url'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTheme } from 'next-themes'
import { Languages, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useSession } from '@/features/auth'
import { useLedgerContent } from '@/features/ledger/content'
import { validationContent } from '@/features/validation/content'
import { ThemeHotkey } from './theme-provider'
import { setLanguage, useLanguage } from '@/hooks/useLanguage'

// Nền mục đang mở dùng panel-strong để phân biệt với nền trang.
const NAV_LINK =
  'text-ink-muted aria-[current=page]:bg-(--panel-strong) aria-[current=page]:font-semibold aria-[current=page]:text-foreground'

/**
 * Khung của khách và quản trị viên ở các trang công khai. Tự cấp những thứ AppShell cấp cho trang con:
 * lớp app-workspace, vùng cuộn .workspace-scroll, TooltipProvider, font Geist và thẻ <main>.
 */
export function PublicShell({ children }: { children: ReactNode }) {
  const language = useLanguage()
  const t = useLedgerContent()
  const { pathname, search } = useLocation()
  const { resolvedTheme, setTheme } = useTheme()
  const { nav } = useSiteContent()
  const admin = useSession().status === 'authenticated'
  const pages = [
    [ROUTES.ledger, t.title],
    [ROUTES.validation, validationContent[language].title],
  ]
  return (
    <TooltipProvider>
      <div className="app-workspace flex h-svh flex-col overflow-hidden">
        <ThemeHotkey />
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-b px-4 py-2 md:px-6">
          <Link
            to={ROUTES.home}
            aria-label="Butterflynomics"
            className="shrink-0 rounded-sm py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <img src={wordmark} alt="" className="h-auto w-28 dark:hidden" />
            <img src={wordmarkInverse} alt="" className="hidden h-auto w-28 dark:block" />
          </Link>
          <nav
            aria-label={t.group}
            className="order-last flex w-full gap-1 md:order-none md:w-auto"
          >
            {pages.map(([to, label]) => (
              <Button key={to} variant="ghost" size="sm" asChild className={NAV_LINK}>
                <NavLink to={to}>{label}</NavLink>
              </Button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              aria-label={`${language.toUpperCase()}, ${t.language}`}
              onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
            >
              <Languages aria-hidden />
              {language.toUpperCase()}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label={t.theme}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            >
              {resolvedTheme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
            </Button>
            <Button asChild size="sm">
              {admin ? (
                <Link to={nav.admin.href}>{nav.admin.label}</Link>
              ) : (
                <Link to={`${ROUTES.login}?next=${encodeURIComponent(pathname + search)}`}>
                  {t.login}
                </Link>
              )}
            </Button>
          </div>
        </header>
        {/* Cùng khoảng cách với vùng nội dung của AppShell. */}
        <main className="workspace-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-6 lg:gap-3 lg:py-4">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}
