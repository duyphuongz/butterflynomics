import { useState } from 'react'
import { ArrowRight, Cpu, Monitor, ShoppingBag, Boxes } from 'lucide-react'
import { useSiteContent } from '@/config/siteContent'
import { useLandingContent } from '@/features/landing/privyContent'
import { SampleReport } from '@/features/landing'
import edge from './edge.png'

const icons = [Cpu, Monitor, ShoppingBag, Boxes]
export default function CustomerCaseStudies() {
  const { stories, reportRows } = useLandingContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const [open, setOpen] = useState(false)
  return (
    <section className="case-studies" id="bao-cao" aria-labelledby="case-studies-title">
      <div className="section-content">
        <header className="section-header">
          <h2 id="case-studies-title">
            <span>{stories.heading} </span>
            {stories.topic}
          </h2>
          <button
            type="button"
            className="all-studies"
            aria-expanded={open}
            aria-controls="report-table"
            onClick={() => setOpen(!open)}
          >
            {open ? stories.close : stories.open}
            <ArrowRight />
          </button>
        </header>
        <p className="scenario">
          {stories.label} <span>{SAMPLE_LABEL}</span>
        </p>
        <div className="stories">
          {reportRows.map((row, i) => {
            const Icon = icons[i]
            return (
              <article className="story" key={row.ticker}>
                <h3>{row.company}</h3>
                <p>{stories.texts[i]}</p>
                <div className="scene" aria-hidden="true">
                  <div>
                    <Icon strokeWidth={1.2} />
                  </div>
                </div>
              </article>
            )
          })}
        </div>
        <div id="report-table" hidden={!open}>
          {open && <SampleReport />}
        </div>
      </div>
      <div className="pattern-edge" aria-hidden="true">
        <img src={edge} alt="" loading="lazy" />
      </div>
    </section>
  )
}
