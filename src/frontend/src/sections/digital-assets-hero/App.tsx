import { LockKeyhole, Signal, Wifi, BatteryFull } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useLandingContent } from '@/features/landing/privyContent'
import { AccountLink } from '@/sections/AccountLink'
import mobileEnDark from './mobile-en-dark.webp'
import mobileEnLight from './mobile-en-light.webp'
import mobileViDark from './mobile-vi-dark.webp'
import mobileViLight from './mobile-vi-light.webp'
import enDark from './overview-en-dark.webp'
import enLight from './overview-en-light.webp'
import viDark from './overview-vi-dark.webp'
import viLight from './overview-vi-light.webp'

// Ảnh chụp /khong-gian bằng tài khoản demo trên máy tính và điện thoại.
const screenshots = {
  vi: {
    light: { desktop: viLight, mobile: mobileViLight },
    dark: { desktop: viDark, mobile: mobileViDark },
  },
  en: {
    light: { desktop: enLight, mobile: mobileEnLight },
    dark: { desktop: enDark, mobile: mobileEnDark },
  },
}

function WorkspacePreview() {
  const { intro, language } = useLandingContent()
  const { resolvedTheme } = useTheme()
  const preview = screenshots[language][resolvedTheme === 'dark' ? 'dark' : 'light']
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="screen">
        <div className="browser">
          <i />
          <i />
          <i />
          <span>
            <LockKeyhole size={10} />
            {intro.name}
          </span>
        </div>
        <img className="desktop" src={preview.desktop} width={1200} height={840} alt="" />
      </div>
      <div className="phone">
        <div className="status">
          <Signal />
          <Wifi />
          <BatteryFull />
        </div>
        <img src={preview.mobile} width={585} height={1110} alt="" />
      </div>
    </div>
  )
}

export default function DigitalAssetsHero() {
  const { intro } = useLandingContent()
  return (
    <section className="digital-assets-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="hero-message">
          <h1 id="hero-title">
            {intro.title} <span>{intro.emphasis}</span>
          </h1>
          <p>{intro.description}</p>
        </div>
        <div className="hero-actions">
          <AccountLink className="button primary" />
          <a className="button secondary" href="#bao-cao">
            {intro.sample}
          </a>
        </div>
      </div>
      <WorkspacePreview />
    </section>
  )
}
