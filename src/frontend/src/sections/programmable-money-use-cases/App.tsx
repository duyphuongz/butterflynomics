import { FileText, Quote, FileSearch, ArrowUpRight, CircleHelp } from 'lucide-react'
import { useLandingContent, previewScore, type cases } from '@/features/landing/privyContent'
import { useSiteContent } from '@/config/siteContent'
import TradeGlobe from './TradeGlobe'
import treasury from './treasury.avif'
import card from './card.avif'

function UseCase({ item }: { item: (typeof cases)[number] }) {
  const { illustrations: copy, reportRows, evidence } = useLandingContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const art = item.style
  return (
    <article id={item.id} className={'use-case ' + art}>
      {art === 'digital' && <TradeGlobe />}
      {(art === 'treasury' || art === 'card') && (
        <picture>
          <img loading="lazy" src={art === 'card' ? card : treasury} alt="" />
        </picture>
      )}
      {art === 'trading' && (
        <div className="mini loan" aria-hidden="true">
          <span>{copy.loanChange}</span>
          <b>
            {copy.loan}
            <ArrowUpRight />
          </b>
          <svg viewBox="0 0 280 112" fill="none">
            <defs>
              <linearGradient id="loan-paint" x2="0" y2="1">
                <stop stopColor="var(--chart-3)" />
                <stop offset="1" stopColor="var(--background)" />
              </linearGradient>
            </defs>
            <path
              d="M0 102L34 79L55 84L90 45L132 78L154 58L177 64L223 26L244 33L280 4V112H0Z"
              fill="url(#loan-paint)"
            />
            <path
              d="M0 102L34 79L55 84L90 45L132 78L154 58L177 64L223 26L244 33L280 4"
              stroke="var(--primary)"
              strokeWidth="2"
            />
          </svg>
          <small>{SAMPLE_LABEL}</small>
        </div>
      )}
      {art === 'banking' && (
        <div className="mini comparison" aria-hidden="true">
          <b>{copy.event}</b>
          <small>{SAMPLE_LABEL}</small>
          {reportRows.map((r) => (
            <div key={r.ticker} data-impact={r.kind}>
              <span>{r.company}</span>
              <strong>{previewScore(r)}</strong>
              <i style={{ width: Math.abs(r.score) * 300 + '%' }} />
            </div>
          ))}
        </div>
      )}
      {art === 'agentic' && (
        <div className="mini source" aria-hidden="true">
          <b>
            <FileText />
            {copy.source} {evidence[0].code}
          </b>
          <Quote />
          {evidence[0].quote}
        </div>
      )}
      {art === 'yield' && (
        <div className="mini uncertainty" aria-hidden="true">
          <FileSearch />
          <b>{copy.partial}</b>
          <span>{copy.condition}</span>
          <strong>
            <CircleHelp />
            {copy.uncertain}
          </strong>
        </div>
      )}
      <h3>{item.title}</h3>
      <p>{item.description}</p>
    </article>
  )
}

export default function UseCases() {
  const { cases, illustrations: copy } = useLandingContent()
  return (
    <section className="use-cases" id="cach-hoat-dong" aria-labelledby="use-cases-heading">
      <div className="section-heading">
        <h2 id="use-cases-heading">
          {copy.title}
          <br />
          <span>{copy.subtitle}</span>
        </h2>
      </div>
      <div className="cards">
        {[cases.slice(0, 2), cases.slice(2, 4), cases.slice(4)].map((row) => (
          <div className="card-row" key={row[0].id}>
            {row.map((item) => (
              <UseCase key={item.id} item={item} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
