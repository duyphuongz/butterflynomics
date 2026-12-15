import logo from '@ds/assets/Logo/butterflynomics-wordmark.svg?url'
import { Button } from '@/components/common/Button'
import { setLanguage, useLanguage } from '@/hooks/useLanguage'
import { useSiteContent } from '@/config/siteContent'
import { hero } from '@/features/landing/content'
import linksVI from './links.json'
import linksEN from './links.en.json'
export default function Footer() {
  const language = useLanguage()
  const { footer, nav, LIMIT_STATEMENT } = useSiteContent()
  const links = language === 'en' ? linksEN : linksVI
  return (
    <footer id="footer">
      <div className="footer-grid">
        {links.map((column) => (
          <nav className="link-column" key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(([label, href]) => (
                <li key={href}>
                  <a className="footer-link" href={href}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav className="link-column" aria-label={footer.contactLabel}>
          <h2>{footer.contactLabel}</h2>
          <ul>
            {footer.contact.map(({ label, href }) => (
              <li key={href}>
                <a className="footer-link" href={href}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="brand-column">
          <div className="brand-top">
            <a className="wordmark" href="#top" aria-label={nav.brandLabel}>
              <img src={logo} alt="" />
            </a>
            <p className="manifesto" lang="en">
              {hero.slogan}
            </p>
          </div>
        </div>
      </div>
      <div id="gioi-han">
        <p>{LIMIT_STATEMENT}</p>
        <div>
          <p className="copyright">{footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-ds-2">
            <span className="bn-label">{footer.languageLabel}</span>
            <div className="bn-btn-group" role="group" aria-label={footer.languageLabel}>
              <Button
                lang="vi"
                size="sm"
                aria-pressed={language === 'vi'}
                onClick={() => setLanguage('vi')}
              >
                Tiếng Việt
              </Button>
              <Button
                lang="en"
                size="sm"
                aria-pressed={language === 'en'}
                onClick={() => setLanguage('en')}
              >
                English
              </Button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
