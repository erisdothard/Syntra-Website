import { services } from '../../data/portfolio'
import { findCaseStudy, servicesPage, start } from '../content'
import type { ServiceDetail as Detail } from '../content'
import { Band, ClosingBand, PageHero, PointList } from '../SiteLayout'
import { useBlueprint } from '../useBlueprint'

/** One service in full: what goes into it, the builds that prove it, and who owns the result. */
export function ServiceDetail({ detail }: { detail: Detail }) {
  const openBlueprint = useBlueprint()
  return (
    <>
      <PageHero eyebrow={detail.eyebrow} headline={detail.headline} lead={services[detail.service].desc}>
        <button type="button" className="btn-primary" onClick={() => openBlueprint(`service-${detail.slug}-hero`)}>
          <span>Start a build</span>
          <span aria-hidden>→</span>
        </button>
        <a className="btn-ghost" href="/services">
          All services <span aria-hidden>→</span>
        </a>
      </PageHero>

      <Band n="01" title={detail.includesTitle}>
        <PointList points={detail.includes} />
      </Band>

      <Band n="02" title="Builds that show it">
        <ul className="grid md:grid-cols-2 gap-x-12 gap-y-9">
          {detail.proof.map((item) => {
            const study = findCaseStudy(item.slug)
            if (!study) throw new Error(`No case study for slug "${item.slug}"`)
            return (
              <li key={item.slug} className="border-t border-border pt-5">
                <h3 className="display text-text text-base md:text-lg mb-3" style={{ lineHeight: 1.15 }}>
                  {study.project}
                </h3>
                <p className="text-text-secondary leading-relaxed">{item.text}</p>
                <a className="btn-ghost offer-link mt-4 inline-flex" href={`/work/${item.slug}`}>
                  Read the {study.project} build <span aria-hidden>→</span>
                </a>
              </li>
            )
          })}
        </ul>
      </Band>

      <Band n="03" title={servicesPage.ownershipTitle}>
        <PointList points={servicesPage.ownership} />
      </Band>

      <Band n="04" title={servicesPage.howTitle}>
        <PointList points={servicesPage.how} numbered />
      </Band>

      <ClosingBand text={start.closing} place={`service-${detail.slug}-closing`} />
    </>
  )
}
