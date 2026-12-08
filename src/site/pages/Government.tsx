import { DEMO_TOPICS, useDemoRequest } from '../../components/demo-request/context'
import { OfferGrid } from '../../components/OfferGrid'
import { track } from '../../lib/analytics'
import { projects } from '../../data/portfolio'
import { caseStudies, government } from '../content'
import { Band, PageHero, PointList } from '../SiteLayout'

/** The page a public-sector buyer lands on: plain, complete, and written for a purchasing file. */
export function Government() {
  const requestDemo = useDemoRequest()
  const requestQuote = (place: string) => {
    track('quote_cta_clicked', { place })
    requestDemo(DEMO_TOPICS.quote)
  }
  return (
    <div className="gov-page">
      <PageHero
        eyebrow={government.eyebrow}
        headline={government.headline}
        lead={government.lead}
        facts={government.heroFacts}
        aside={
          <a href="#demos" className="gov-stack" aria-label="See the working demonstrations">
            <img className="gov-stack__img gov-stack__back" src="/img/gov-demo-utility-v4.jpg" alt="" width={1440} height={900} />
            <img className="gov-stack__img gov-stack__mid" src="/img/gov-demo-sample-city-v4.jpg" alt="" width={1440} height={900} />
            <img className="gov-stack__img gov-stack__front" src="/img/gov-demo-navigator-v4.jpg" alt="" width={1440} height={900} fetchPriority="high" />
          </a>
        }
      >
        <button type="button" className="btn-primary" onClick={() => requestQuote('government-hero')}>
          <span>Request a quote</span>
          <span aria-hidden>→</span>
        </button>
        <a className="btn-ghost" href="#demos">
          See the working demos <span aria-hidden>↓</span>
        </a>
      </PageHero>

      <Band n="01" id="demos" title={government.demosTitle} wide>
        <p className="max-w-2xl text-base md:text-lg text-text-secondary leading-relaxed mb-12">{government.demosLead}</p>
        <ul className="grid md:grid-cols-2 gap-x-10 gap-y-16">
          {government.demos.map((d, i) => (
            <li key={d.slug} className={i === 0 ? 'md:col-span-2' : undefined}>
              <a href={d.href} target="_blank" rel="noopener noreferrer" className="block group" tabIndex={-1} aria-hidden>
                <img
                  className="site-shot transition-opacity duration-300 group-hover:opacity-90"
                  src={`/img/gov-demo-${d.slug}-v4.jpg`}
                  alt=""
                  width={1440}
                  height={900}
                  loading="eager"
                  decoding="async"
                />
              </a>
              <p className="hud mt-5 mb-2">{d.kind}</p>
              <h3 className="display text-text text-lg md:text-xl">{d.title}</h3>
              <p className="mt-3 max-w-2xl text-sm md:text-base text-text-secondary leading-relaxed">{d.text}</p>
              <a className="demo-btn mt-6" href={d.href} target="_blank" rel="noopener noreferrer">
                Open the {d.title.toLowerCase()} <span aria-hidden>↗</span>
              </a>
            </li>
          ))}
        </ul>
      </Band>

      <Band n="02" title={government.buildTitle}>
        <PointList points={government.build} />
      </Band>

      <Band n="03" title={government.buyTitle}>
        <PointList points={government.buy} />
      </Band>

      <Band n="04" title={government.workTitle}>
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {caseStudies.map((c) => {
            const live = projects.find((p) => p.title === c.project)?.live
            return (
              <li key={c.slug} className="py-5 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] gap-x-8 gap-y-2 items-baseline">
                <a href={`/work/${c.slug}`} className="display text-text text-base md:text-lg hover:text-accent transition-colors duration-300">
                  {c.project}
                </a>
                <span className="text-sm text-text-secondary">{c.kind}</span>
                {live ? (
                  <a className="hud hover:text-text transition-colors" href={live} target="_blank" rel="noopener noreferrer">
                    Live site <span aria-hidden>↗</span>
                  </a>
                ) : (
                  <span />
                )}
              </li>
            )
          })}
        </ul>
      </Band>

      <Band n="05" title={government.experienceTitle}>
        <PointList points={government.experience} />
        <h3 className="display text-text text-lg md:text-xl mt-16 mb-8">{government.enterpriseTitle}</h3>
        <PointList points={government.enterprise} />
        <p className="mt-10 max-w-2xl text-sm text-text-secondary leading-relaxed border-l border-accent pl-4">{government.enterpriseNote}</p>
      </Band>

      <Band n="06" title={government.safeguardsTitle}>
        <PointList points={government.safeguards} />
      </Band>

      <section id="pricing" className="px-6 md:px-12 lg:px-16 border-t border-border scroll-mt-24">
        <div className="max-w-[1400px] mx-auto py-16 md:py-24">
          <p className="mono-label text-accent mb-10">How pricing works</p>
          <OfferGrid items={government.offers} cta="Request a quote" onBlueprint={() => requestQuote('government-pricing')} />
        </div>
      </section>

      <Band n="07" id="capability" title={government.classificationTitle}>
        <PointList points={government.classification} />
        <a className="btn-ghost offer-link mt-12" href={government.capabilityPdf} download>
          Download the capability statement (PDF) <span aria-hidden>↓</span>
        </a>
      </Band>

      <section className="px-6 md:px-12 lg:px-16 border-t border-border">
        <div className="max-w-[1400px] mx-auto py-20 md:py-28">
          <p className="display text-text max-w-3xl" style={{ fontSize: 'clamp(1.6rem, 3.4vw, 2.8rem)', lineHeight: 1.1 }}>
            {government.closing}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <button type="button" className="btn-primary" onClick={() => requestQuote('government-closing')}>
              <span>Request a quote</span>
              <span aria-hidden>→</span>
            </button>
            <a className="btn-ghost" href={government.phone.href}>
              call {government.phone.display}
            </a>
            <a className="btn-ghost" href="mailto:erisdothard@syntraai.tech">
              or email erisdothard@syntraai.tech
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
