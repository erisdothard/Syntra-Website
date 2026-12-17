import { backgroundOrgs, certifications, experience, skills } from '../../data/portfolio'
import { aboutPage, start } from '../content'
import { Band, ClosingBand, PageHero } from '../SiteLayout'
import { useBlueprint } from '../useBlueprint'

/** The About tab's content at its own address, so it can be read, linked and indexed. */
export function About() {
  const openBlueprint = useBlueprint()
  return (
    <>
      <PageHero eyebrow={aboutPage.eyebrow} headline={aboutPage.headline} lead={aboutPage.lead}>
        <button type="button" className="btn-primary" onClick={() => openBlueprint('about-hero')}>
          <span>Start a build</span>
          <span aria-hidden>→</span>
        </button>
        <a className="btn-ghost" href="/work">
          See shipped work <span aria-hidden>→</span>
        </a>
      </PageHero>

      <Band n="01" title="Track record" wide>
        <div>
          <p className="max-w-2xl text-base md:text-lg text-text-secondary leading-relaxed">{aboutPage.trackRecord}</p>
          <p className="hud leading-loose mt-5">{backgroundOrgs.join(' · ')}</p>
        </div>
        <div className="flex flex-col divide-y divide-border border-t border-border">
          {experience.map((item) => (
            <article key={item.org} className="py-10 grid lg:grid-cols-[minmax(0,0.7fr)_minmax(0,2fr)] gap-x-16 gap-y-5">
              <div>
                <h3 className="display text-text text-lg md:text-xl" style={{ lineHeight: 1.15 }}>
                  {item.claim}
                </h3>
                <p className="hud mt-3">{item.org}</p>
              </div>
              <div className="flex flex-col gap-8">
                {item.sections?.map((section) => (
                  <div key={section.label}>
                    <h4 className="mono-label text-accent mb-4">{section.label}</h4>
                    <ul className="flex flex-col gap-3 max-w-3xl">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="text-text-secondary leading-relaxed">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {item.bullets && (
                  <ul className="flex flex-col gap-3 max-w-3xl">
                    {item.bullets.map((bullet) => (
                      <li key={bullet} className="text-text-secondary leading-relaxed">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </Band>

      <Band n="02" title="Skills">
        <dl className="grid md:grid-cols-2 gap-x-12 gap-y-9">
          {skills.map((group) => (
            <div key={group.category} className="border-t border-border pt-5">
              <dt className="display text-text text-base md:text-lg mb-3">{group.category}</dt>
              <dd className="hud leading-loose">{group.items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
      </Band>

      <Band n="03" title="Certifications">
        <ul className="grid md:grid-cols-2 gap-x-12 gap-y-6">
          {certifications.map((cert) => (
            <li key={cert.name} className="border-t border-border pt-5">
              <p className="text-text">{cert.name}</p>
              <p className="hud mt-2">{cert.issuer}</p>
            </li>
          ))}
        </ul>
      </Band>

      <ClosingBand text={start.closing} place="about-closing" />
    </>
  )
}
