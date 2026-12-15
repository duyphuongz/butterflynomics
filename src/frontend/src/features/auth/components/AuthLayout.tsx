import type { ReactNode } from 'react'
import '@fontsource-variable/geist'
import { Link } from 'react-router-dom'
import wordmark from '@ds/assets/Logo/butterflynomics-wordmark.svg?url'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { AuthWaves } from './AuthWaves'

type Props = {
  title: string
  subtitle: string
  children: ReactNode
  /** Dòng chuyển qua trang còn lại (đăng nhập ↔ đăng ký). */
  switchTo: { text: string; label: string; href: string }
}

/**
 * Khung chung của trang đăng nhập/đăng ký: form bên trái, sóng bên phải (ẩn dưới 768px).
 * Dùng chung màu sáng/tối với các trang khác.
 */
export function AuthLayout({ title, subtitle, children, switchTo }: Props) {
  const { nav } = useSiteContent()
  return (
    <div className="app-auth grid min-h-dvh md:grid-cols-2">
      <main className="flex items-center justify-center px-6 py-12">
        <section aria-labelledby="auth-title" className="flex w-full max-w-[375px] flex-col gap-6">
          <Link
            to={ROUTES.home}
            aria-label={nav.homeLabel}
            className="mb-3 block self-start rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <img src={wordmark} alt="" className="block h-8 w-auto" />
          </Link>
          <div className="grid gap-1">
            <h1 id="auth-title" className="text-xl font-semibold">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
          <p className="text-center text-sm text-muted-foreground">
            {switchTo.text}{' '}
            <Link
              to={switchTo.href}
              className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {switchTo.label}
            </Link>
          </p>
        </section>
      </main>
      <AuthWaves />
    </div>
  )
}
