import { MagneticButton } from '../ui/MagneticButton'
import { services, projects, buyerLine } from '../../data/portfolio'
import { OfferGrid } from '../OfferGrid'
import { TestimonialBand } from '../Testimonials'
import { track } from '../../lib/analytics'
import { DEMO_TOPICS, useDemoRequest } from '../demo-request/context'

/* What gets built, in the buyer's words. The stack lives in the Portfolio and About tabs. */
const marquee = [
  'Websites', 'Pricing configurators', 'Client logins', 'Booking and ordering', 'CRMs',
  'Admin panels', 'Lead research', 'Follow-up drafts', 'Document reading', 'Payments',
  'Live GPS tracking', 'Voice agents',
]

/* Client names for the row under the launch, linked to their live sites. */
const clientRow = [
  { name: 'Hyper Racer USA', href: 'https://www.hyperracerusa.com' },
  { name: '3 Aces Trucking', href: 'https://www.3acestruckinginc.com' },
  { name: 'Safety Net Career Consulting', href: 'https://www.safetynetconsulting.org' },
  { name: 'UBM Group', href: 'https://www.ubmgroupllc.com' },
]

interface Props {
  onTabOpen: (tab: 'portfolio' | 'services' | 'about') => void
}

/** Post-launch section: normal scroll, single strong CTA, quick links, footer. */
export function Outro({ onTabOpen }: Props) {
  const requestDemo = useDemoRequest()
  const openBlueprint = (place: string) => {
    track('blueprint_cta_clicked', { place })
    requestDemo(DEMO_TOPICS.blueprint)
  }
  return (
    <section id="outro" className="relative z-10 pointer-events-auto">
      {/* Gradient veil so the canvas settles behind the content */}
      <div
        className="absolute inset-x-0 -top-40 h-40 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, transparent, var(--color-void))' }}
      />
      <div style={{ background: 'var(--color-void)' }}>
        {/* Client row — the first thing after the rocket lands, so the three
            promises are backed by names before anything else. Real clients with
            live sites only; our own products stay in the proof strip below. */}
        <div className="px-6 md:px-12 lg:px-16 pt-16 md:pt-20">
          <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-baseline gap-4 md:gap-10 border-b border-border pb-8">
            <p className="mono-label text-accent shrink-0">Built for</p>
            <ul className="flex flex-wrap gap-x-10 gap-y-3">
              {clientRow.map((c) => (
                <li key={c.name}>
                  <a
                    className="display text-text-secondary hover:text-text transition-colors text-base md:text-lg"
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Ownership band — closes the launch sequence, directly under Act 03.
            No bottom border: the marquee's border-y supplies the rule. */}
        <div className="px-6 md:px-12 lg:px-16 pt-20 pb-16 md:pt-24 md:pb-20">
          <div className="max-w-[1400px] mx-auto">
            <p className="display text-text max-w-3xl" style={{ fontSize: 'clamp(1.5rem, 3.2vw, 2.6rem)', lineHeight: 1.15 }}>
              You own all of it. The code, the database, the accounts.
            </p>
            <p className="mt-6 max-w-xl text-base md:text-lg text-text-secondary leading-relaxed">
              Built once, handed over on orbit, yours to run or hand to the next developer.
            </p>
          </div>
        </div>

        {/* Proof strip — the three stages are all promises; this is the evidence,
            on the main scroll rather than behind the Portfolio overlay. Driven by
            `proof` on the project data so it cannot drift out of sync. */}
        <div className="px-6 md:px-12 lg:px-16 pb-20 md:pb-24">
          <div className="max-w-[1400px] mx-auto">
            <p className="mono-label text-accent mb-7">Recent builds</p>
            <ul className="grid md:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-8">
              {projects.filter((pr) => pr.proof).map((pr) => (
                <li key={pr.title} className="border-t border-border pt-5">
                  <h3 className="display text-text text-base md:text-lg mb-2">{pr.title}</h3>
                  <p className="text-sm text-text-secondary leading-relaxed">{pr.proof}</p>
                  {pr.live ? (
                    <a
                      className="hud inline-flex items-center gap-2 mt-3 hover:text-text transition-colors"
                      href={pr.live}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit the live site <span aria-hidden>↗</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="hud inline-flex items-center gap-2 mt-3 hover:text-text transition-colors cursor-pointer"
                      onClick={() => onTabOpen('portfolio')}
                    >
                      See the full build <span aria-hidden>→</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Client words, directly under the builds they are about. */}
        <div className="px-6 md:px-12 lg:px-16 pb-20 md:pb-24">
          <div className="max-w-[1400px] mx-auto">
            <p className="mono-label text-accent mb-9">From clients</p>
            <TestimonialBand />
            <a className="btn-ghost offer-link mt-12" href="/work">
              See all shipped work <span aria-hidden>→</span>
            </a>
          </div>
        </div>

        {/* Marquee */}
        <div className="overflow-hidden border-y border-border py-4">
          <div className="marquee-track gap-10">
            {[...marquee, ...marquee].map((m, i) => (
              <span key={i} className="mono-label whitespace-nowrap flex items-center gap-10">
                {m}<span className="text-accent">✦</span>
              </span>
            ))}
          </div>
        </div>

        {/* How a build works: the steps, in the open. Copy comes from `offers`;
            the price is quoted per job, so no figure is listed. */}
        <div className="px-6 md:px-12 lg:px-16 pt-24 md:pt-32">
          <div className="max-w-[1400px] mx-auto">
            <p className="mono-label text-accent mb-5">How a build works</p>
            <h2 className="display text-text max-w-3xl" style={{ fontSize: 'clamp(1.7rem, 3.6vw, 3rem)', lineHeight: 1.1 }}>
              The first conversation is free. You see the plan and the price before any work starts.
            </h2>
            <div className="mt-12">
              <OfferGrid onBlueprint={() => openBlueprint('pricing')} />
            </div>
          </div>
        </div>

        {/* CTA — the navbar's Contact link lands here (scrollToId('contact')). */}
        <div id="contact" className="px-6 md:px-12 lg:px-16 pt-20 pb-28 md:pt-28 md:pb-40 scroll-mt-16">
          <div className="max-w-[1400px] mx-auto grid lg:grid-cols-[1.3fr_1fr] gap-16 items-end">
            <div>
              <p className="mono-label mb-6 text-accent">Start here</p>
              <h2 className="display text-text" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.6rem)', lineHeight: 1.02 }}>
                Tell us what<br />you need built.
              </h2>
              <p className="mt-8 max-w-lg text-text-secondary text-base md:text-lg leading-relaxed">
                {buyerLine} The first conversation is free. You see the plan and the
                price before work starts, and you own all of it.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-6">
                <MagneticButton onClick={() => openBlueprint('contact')}>
                  <span>Start a build</span>
                  <span aria-hidden>→</span>
                </MagneticButton>
                <button className="btn-ghost" onClick={() => onTabOpen('portfolio')}>
                  See shipped work <span aria-hidden>↗</span>
                </button>
              </div>
            </div>

            <ul className="flex flex-col divide-y divide-border">
              {services.map((s, i) => (
                <li key={s.title} className="py-6 group cursor-pointer" onClick={() => onTabOpen('services')}>
                  <div className="flex items-baseline gap-6">
                    <span className="mono-label">0{i + 1}</span>
                    <h3 className="display text-text text-xl md:text-2xl group-hover:text-accent transition-colors duration-300">
                      {s.title}
                    </h3>
                    <span className="ml-auto text-text-secondary group-hover:text-accent transition-colors" aria-hidden>→</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <footer className="px-6 md:px-12 lg:px-16 pb-10 border-t border-border">
          <div className="max-w-[1400px] mx-auto pt-8 flex flex-col md:flex-row gap-6 md:items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="display text-text text-sm tracking-wide">SYNTRA AI</span>
              <span className="hud">Built here · Flown with you · Yours at orbit · Nashville, TN</span>
            </div>
            <div className="flex flex-wrap gap-6">
              <button className="btn-ghost" onClick={() => onTabOpen('portfolio')}>Portfolio</button>
              <button className="btn-ghost" onClick={() => onTabOpen('services')}>Services</button>
              <button className="btn-ghost" onClick={() => onTabOpen('about')}>About</button>
              <a className="btn-ghost" href="/work">Case studies</a>
              <a className="btn-ghost" href="/blueprint">How a build works</a>
              <a className="btn-ghost" href="/government">Public sector</a>
              <a className="btn-ghost" href="mailto:erisdothard@syntraai.tech">erisdothard@syntraai.tech</a>
            </div>
            <div className="flex gap-6">
              <a className="hud hover:text-text transition-colors" href="/privacy.html">Privacy</a>
              <a className="hud hover:text-text transition-colors" href="/terms.html">Terms</a>
              <span className="hud">© {new Date().getFullYear()}</span>
            </div>
          </div>
          {/* CC-BY-4.0 attribution for the vehicle model in the launch render. */}
          <p className="max-w-[1400px] mx-auto pt-6 hud text-text-secondary/70">
            Launch rendered in Blender. Saturn V model based on{' '}
            <a
              className="underline decoration-border hover:text-text transition-colors"
              href="https://sketchfab.com/3d-models/apollo-saturn-v-launch-vehicle-7c61146069134981a84dc7ed951609a0"
              target="_blank"
              rel="noopener noreferrer license"
            >
              “Apollo | Saturn V Launch Vehicle”
            </a>{' '}
            by{' '}
            <a
              className="underline decoration-border hover:text-text transition-colors"
              href="https://sketchfab.com/devPilot0615"
              target="_blank"
              rel="noopener noreferrer"
            >
              devPilot
            </a>
            , CC BY 4.0. Pad and launcher from NASA 3D Resources.
          </p>
        </footer>
      </div>
    </section>
  )
}
