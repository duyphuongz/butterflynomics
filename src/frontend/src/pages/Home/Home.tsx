import '@/sections/landing.css'
import HeaderNavigation from '@/sections/header-navigation/App'
import '@/sections/header-navigation/style.css'
import DigitalAssetsHero from '@/sections/digital-assets-hero/App'
import '@/sections/digital-assets-hero/style.css'
import CustomerLogos from '@/sections/customer-logos/App'
import '@/sections/customer-logos/style.css'
import UseCases from '@/sections/programmable-money-use-cases/App'
import '@/sections/programmable-money-use-cases/style.css'
import PlatformStatistics from '@/sections/platform-statistics/App'
import '@/sections/platform-statistics/style.css'
import CustomerCaseStudies from '@/sections/customer-case-studies/App'
import '@/sections/customer-case-studies/style.css'
import DeveloperAndEnterprise from '@/sections/developer-and-enterprise/App'
import '@/sections/developer-and-enterprise/style.css'
import GetStarted from '@/sections/get-started-call-to-action/App'
import '@/sections/get-started-call-to-action/style.css'
import Footer from '@/sections/footer/App'
import '@/sections/footer/style.css'

export function Home() {
  return (
    <div id="top" className="landing-page">
      <div className="header-navigation-root">
        <HeaderNavigation />
      </div>
      <main>
        <div className="digital-assets-hero-root">
          <DigitalAssetsHero />
        </div>
        <div className="customer-logos-root">
          <CustomerLogos />
        </div>
        <div className="programmable-money-use-cases-root">
          <UseCases />
        </div>
        <div className="platform-statistics-root">
          <PlatformStatistics />
        </div>
        <div className="customer-case-studies-root">
          <CustomerCaseStudies />
        </div>
        <div className="developer-and-enterprise-root">
          <DeveloperAndEnterprise />
        </div>
        <div className="get-started-call-to-action-root">
          <GetStarted />
        </div>
      </main>
      <div className="footer-root">
        <Footer />
      </div>
    </div>
  )
}
