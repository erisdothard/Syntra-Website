import { findCaseStudy, findServiceDetail, start } from '../content'
import { guides, guidesPage } from '../guides'
import type { Guide as GuideData } from '../guides'
import { Band, ClosingBand, PageHero } from '../SiteLayout'
import { useBlueprint } from '../useBlueprint'

/** Every guide, with its short answer. */
export function Guides() {
  return (
    <>
      <PageHero eyebrow={guidesPage.eyebrow} headline={guidesPage.headline} lead={guidesPage.lead} />
      <Band n="01" title="The guides">
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {guides.map((g) => (
            <li key={g.slug} className="py-8">
              <p className="hud mb-3">{g.eyebrow}</p>
              <h3 className="display text-text text-lg md:text-xl" style={{ lineHeight: 1.15 }}>
                <a href={`/guides/${g.slug}`}>{g.headline}</a>
              </h3>
              <p className="mt-3 max-w-3xl text-text-secondary leading-relaxed">{g.answer}</p>
              <a className="btn-ghost offer-link mt-4 inline-flex" href={`/guides/${g.slug}`}>
                Read the guide <span aria-hidden>→</span>
              </a>
            </li>
          ))}
        </ul>
      </Band>
      <ClosingBand text={start.closing} place="guides-closing" />
    </>
  )
}

/** One guide: the short answer up top, then each question with its answer, then the builds behind it. */
export function Guide({ guide }: { guide: GuideData }) {
  const openBlueprint = useBlueprint()
  const service = findServiceDetail(guide.service)
  return (
    <>
      <PageHero eyebrow={guide.eyebrow} headline={guide.headline} lead={guide.answer}>
        <button type="button" className="btn-primary" onClick={() => openBlueprint(`guide-${guide.slug}-hero`)}>
          <span>Start a build</span>
          <span aria-hidden>→</span>
        </button>
        <a className="btn-ghost" href="/guides">
          All guides <span aria-hidden>→</span>
        </a>
      </PageHero>

      {guide.sections.map((s, i) => (
        <Band key={s.q} n={String(i + 1).padStart(2, '0')} title={s.q}>
          <div className="flex flex-col gap-5 max-w-3xl">
            {s.paras.map((p) => (
              <p key={p} className="text-base md:text-lg text-text-secondary leading-relaxed">
                {p}
              </p>
            ))}
            {s.points && (
              <ul className="flex flex-col divide-y divide-border border-t border-border">
                {s.points.map((p) => (
                  <li key={p} className="py-4 text-text-secondary leading-relaxed">
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Band>
      ))}

      <Band n={String(guide.sections.length + 1).padStart(2, '0')} title="The builds behind this guide">
        <ul className="grid md:grid-cols-2 gap-x-12 gap-y-9">
          {guide.builds.map((item) => {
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
        {service && (
          <p className="mt-12">
            <a className="btn-ghost offer-link inline-flex" href={`/services/${service.slug}`}>
              {service.eyebrow.split(' · ')[0]} <span aria-hidden>→</span>
            </a>
          </p>
        )}
      </Band>

      <ClosingBand text={start.closing} place={`guide-${guide.slug}-closing`} />
    </>
  )
}
