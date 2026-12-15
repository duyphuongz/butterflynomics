import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react'
import { useTheme } from 'next-themes'
import logo from '@ds/assets/Logo/butterflynomics-wordmark.svg?url'
import { useSiteContent } from '@/config/siteContent'
import { useSession } from '@/features/auth'
import { AccountLink } from '@/sections/AccountLink'
import { useLandingContent } from '@/features/landing/privyContent'
import menusVI from './menu-data.json'
import menusEN from './menu-data.en.json'

export default function HeaderNavigation() {
  const { nav } = useSiteContent()
  const { intro, language } = useLandingContent()
  const menus = language === 'en' ? menusEN : menusVI
  const [active, setActive] = useState<number | null>(null)
  const [mobile, setMobile] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const { status } = useSession()
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  const ThemeIcon = dark ? Sun : Moon
  const themeLabel = dark ? intro.switchToLight : intro.switchToDark
  const close = () => {
    setActive(null)
    setMobile(false)
  }
  return (
    <header
      className={'site-header ' + (active !== null ? 'is-open' : '')}
      onMouseLeave={() => {
        if (!mobile) setActive(null)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (active !== null) {
            tabs.current[active]?.focus()
            setActive(null)
          } else if (mobile) {
            trigger.current?.focus()
            close()
          }
        }
      }}
    >
      <div className="topbar">
        <a
          className="logo"
          href="#top"
          aria-label={nav.brandLabel}
          onClick={close}
          onMouseEnter={() => setActive(null)}
        >
          <img src={logo} alt="" />
        </a>
        <button
          type="button"
          className="hamburger"
          ref={trigger}
          aria-label={nav.ariaLabel}
          aria-controls="landing-nav"
          aria-expanded={mobile}
          onClick={() => {
            setMobile(!mobile)
            setActive(null)
          }}
        >
          {mobile ? <X /> : <Menu />}
        </button>
        <nav id="landing-nav" aria-label={nav.ariaLabel} className={mobile ? 'mobile-open' : ''}>
          {menus.map(({ title, links }, i) => (
            <div
              className="nav-item"
              key={title}
              onMouseEnter={(e) => {
                if (
                  !mobile &&
                  window.matchMedia?.('(hover:hover)').matches &&
                  !e.currentTarget.contains(document.activeElement)
                )
                  setActive(i)
              }}
            >
              <button
                ref={(el) => {
                  tabs.current[i] = el
                }}
                type="button"
                aria-expanded={active === i}
                aria-controls={'panel-' + i}
                className={active === i ? 'active' : ''}
                onClick={(e) =>
                  setActive(
                    active === i &&
                      (mobile || e.detail === 0 || !window.matchMedia?.('(hover:hover)').matches)
                      ? null
                      : i,
                  )
                }
              >
                {title}
                <ChevronDown />
              </button>
              <div className="panel" id={'panel-' + i} hidden={active !== i}>
                {links.map(([label, href, desc]) => (
                  <a href={href} key={href} className="menu-link" onClick={close}>
                    <span className="title">{label}</span>
                    <p>{desc}</p>
                  </a>
                ))}
              </div>
            </div>
          ))}
          <a href="#bao-cao" onClick={close} onMouseEnter={() => setActive(null)}>
            {intro.reportLink}
          </a>
        </nav>
        <div className="actions" onMouseEnter={() => setActive(null)}>
          <button
            type="button"
            className="theme-toggle"
            aria-label={themeLabel}
            title={themeLabel}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            <ThemeIcon size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
          {status === 'anonymous' && (
            <Link className="docs" to={nav.login.href}>
              {nav.login.label}
            </Link>
          )}
          <AccountLink className="login" />
        </div>
      </div>
    </header>
  )
}
