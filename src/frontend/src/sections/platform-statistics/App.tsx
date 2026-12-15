import { useLandingContent } from '@/features/landing/privyContent'
import fade from './stats-fade.png'

export default function PlatformStatistics() {
  const { intro, stats } = useLandingContent()
  return (
    <section className="platform-statistics" id="pham-vi" aria-label={intro.statsLabel}>
      <img className="statistics-fade" src={fade} alt="" loading="lazy" />
      <dl className="statistics-grid">
        {stats.map(([value, label]) => (
          <div className="statistic" key={label}>
            <dt className="statistic-label">{label}</dt>
            <dd className="statistic-value">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
