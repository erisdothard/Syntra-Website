import { useState } from 'react'
import { MODELS } from './config'
import { COPY } from './copy'
import { CLUSTERS, LAST_JOBS, SKILLS } from './data'
import { BARRIER_NOUN, EDUCATION_LABELS, LANG_NAMES, money } from './i18n'
import type { CareerItem, GoalPath, Lang, Plan, SupportItem, TrainingItem } from './types'
import { Icon, IdTag, type S } from './ui'
import { goalNamed, planAsText, planLead, useScreenHeading, wording, type ExplainState } from './view'

/**
 * The plan. Order is fixed by the product (steady things, then jobs, then
 * training), but the jobs are the part that changes a life, so they carry the
 * one strong visual on the page: pay against the living wage, drawn to scale.
 */

function Wording({ t, why, next, ai, loading }: { t: S; why: string; next: string; ai: boolean; loading: boolean }) {
  return (
    <div className="nv-wording" data-loading={loading}>
      <p>
        <span className="sr-only">{t.why}: </span>
        {why}
        {ai && <span className="sr-only">{t.aiWorded}</span>}
      </p>
      <p className="nv-wording-next">
        <Icon name="arrow" size={16} />
        <span>
          <span className="sr-only">{t.next}: </span>
          {next}
        </span>
      </p>
    </div>
  )
}

function SupportRow({ t, lang, item, explain, onSend }: { t: S; lang: Lang; item: SupportItem; explain?: ExplainState; onSend: () => void }) {
  const c = COPY[lang]
  const p = item.partner
  const w = wording(item, explain)
  return (
    <li className="nv-support">
      <div className="nv-support-main">
        <div className="nv-support-title">
          <h3>{p.name}</h3>
          <span className="nv-pill">{BARRIER_NOUN[p.service][lang]}</span>
          <IdTag id={p.id} t={t} />
          {!item.langMatch && <span className="nv-tag nv-tag-warn nv-tag-wrap">{t.langOnly(p.languages.map((l) => (lang === 'es' ? LANG_NAMES[l][lang].toLowerCase() : LANG_NAMES[l][lang])).join(', '))}</span>}
        </div>
        <Wording t={t} {...w} loading={explain?.status === 'loading'} />
      </div>
      <div className="nv-support-side">
        <a className="nv-phone" href={`tel:${p.phone.replace(/\D/g, '')}`}>
          <Icon name="phone" size={16} />
          <span className="sr-only">{c.callLabel} </span>
          {p.phone}
        </a>
        <p className="nv-small nv-muted">{p.hours[lang]}</p>
        <p className="nv-small nv-muted">{p.languages.map((l) => LANG_NAMES[l][lang]).join(' · ')}</p>
        <button type="button" className="nv-btn nv-btn-secondary nv-btn-small nv-noprint" onClick={onSend}>
          <Icon name="person" size={16} />
          {c.send}
        </button>
      </div>
    </li>
  )
}

function JobRow({
  t,
  lang,
  item,
  scale,
  first,
  tag,
  explain,
}: {
  t: S
  lang: Lang
  item: CareerItem
  scale: number
  first: boolean
  /** "Your goal", "Nearest in this sample" or "Entry role toward your goal". */
  tag?: { label: string; goal: boolean }
  explain?: ExplainState
}) {
  const c = COPY[lang]
  const o = item.occupation
  const meets = item.wageGap >= 0
  const w = wording(item, explain)
  const pct = (n: number) => `${Math.min(100, (n / scale) * 100).toFixed(2)}%`
  // The label hangs off whichever side of the marker has room, so it never runs past the card edge.
  const livingAt = (item.livingWage / scale) * 100
  const side = livingAt > 60 ? 'end' : livingAt < 30 ? 'start' : 'mid'
  return (
    <li className="nv-job" data-goal={tag?.goal ?? false}>
      <div className="nv-job-row">
        <div className="nv-job-name">
          {tag && <p className={`nv-tag ${tag.goal ? 'nv-tag-goal' : 'nv-tag-id'} nv-tag-wrap`}>{tag.label}</p>}
          <h3>{o.title[lang]}</h3>
          <p className="nv-small nv-muted">
            {o.cluster[lang]} · {c.demand[o.demand - 1]}
          </p>
        </div>
        <div className="nv-job-chart" aria-hidden>
          <div className="nv-bar">
            <span className={`nv-bar-fill ${meets ? 'is-good' : 'is-short'}`} style={{ width: pct(o.sampleMedianWage) }} />
            <span className="nv-living" style={{ left: pct(item.livingWage) }}>
              {first && (
                <span className="nv-living-label" data-side={side}>
                  {c.livingLine} {money(item.livingWage, lang)}
                </span>
              )}
            </span>
          </div>
        </div>
        <div className="nv-job-pay">
          <p className="nv-pay">
            {money(o.sampleMedianWage, lang)}
            <span>{c.perHr}</span>
          </p>
          <p className={`nv-delta ${meets ? 'is-good' : 'is-short'}`}>
            {meets ? c.overGap(money(item.wageGap, lang)) : c.underGap(money(-item.wageGap, lang))}
          </p>
        </div>
      </div>
      <div className="nv-job-detail">
        <div className="nv-skills">
          <div className="nv-overlap">
            <span className="nv-overlap-n">{item.overlapPct}%</span>
            <span className="nv-small">{t.skillOverlap}</span>
            <span className="nv-meter" aria-hidden>
              <span style={{ width: `${item.overlapPct}%` }} />
            </span>
          </div>
          {item.haveSkills.length > 0 && (
            <ul className="nv-chips" aria-label={t.skillsHave}>
              {item.haveSkills.map((s) => (
                <li key={s} className="nv-chip is-have">
                  <Icon name="check" size={12} />
                  {SKILLS[s][lang]}
                </li>
              ))}
            </ul>
          )}
          {item.missingSkills.length > 0 && (
            <ul className="nv-chips" aria-label={t.skillsBuild}>
              {item.missingSkills.map((s) => (
                <li key={s} className="nv-chip is-build">
                  {SKILLS[s][lang]}
                </li>
              ))}
            </ul>
          )}
          {item.needsCredential && <p className="nv-small nv-flag">{t.needsCredential}</p>}
        </div>
        <Wording t={t} {...w} loading={explain?.status === 'loading'} />
      </div>
      <p className="sr-only">
        {t.sampleWage}: {money(o.sampleMedianWage, lang)}
        {c.perHr}. {t.livingWage}: {money(item.livingWage, lang)}
        {c.perHr}.
      </p>
    </li>
  )
}

function TrainingRow({ t, lang, item, plan, explain }: { t: S; lang: Lang; item: TrainingItem; plan: Plan; explain?: ExplainState }) {
  const c = COPY[lang]
  const p = item.program
  const w = wording(item, explain)
  const opens = item.forOccupations
    .map((id) => [...(plan.goal?.target ? [plan.goal.target] : []), ...plan.career].find((x) => x.id === id)?.occupation.title[lang])
    .filter((x): x is string => !!x)
  return (
    <li className="nv-train">
      <div className="nv-train-head">
        <div>
          <h3>{p.title[lang]}</h3>
          <p className="nv-small nv-muted">
            {p.provider[lang]} · <IdTag id={p.id} t={t} />
          </p>
        </div>
        <ul className="nv-facts-inline">
          <li>{t.weeks(p.weeks)}</li>
          <li>{t.cost[p.cost]}</li>
          <li>{t.schedule[p.schedule]}</li>
          <li>{p.languages.map((l) => LANG_NAMES[l][lang]).join(' / ')}</li>
        </ul>
      </div>
      {opens.length > 0 && (
        <p className="nv-opens">
          <span>{c.unlocks}</span>
          {opens.map((o) => (
            <strong key={o}>{o}</strong>
          ))}
        </p>
      )}
      {item.closes.length > 0 && (
        <ul className="nv-chips" aria-label={t.closes}>
          {item.closes.map((s) => (
            <li key={s} className="nv-chip is-build">
              {SKILLS[s][lang]}
            </li>
          ))}
        </ul>
      )}
      <Wording t={t} {...w} loading={explain?.status === 'loading'} />
    </li>
  )
}

function joinWords(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')}${lang === 'es' ? ' y ' : ' and '}${items[items.length - 1]}`
}

/** The bridge from where the person is now to the job they named: every line comes from the rules, none from AI. */
function GoalSteps({ t, lang, goal, target }: { t: S; lang: Lang; goal: GoalPath; target: CareerItem }) {
  const c = COPY[lang]
  const job = target.occupation.title[lang]
  const skills = (ids: CareerItem['haveSkills']) => joinWords(ids.slice(0, 3).map((id) => SKILLS[id][lang].toLowerCase()), lang)
  const gap = target.wageGap >= 0 ? c.gapOver(money(target.wageGap, lang)) : c.gapUnder(money(-target.wageGap, lang))
  return (
    <div className="nv-path-wrap">
      <h3 id="nv-path">{c.pathH3}</h3>
      <ol className="nv-path" aria-labelledby="nv-path">
        {goal.steps.map((st, i) => {
          switch (st.kind) {
            case 'now': {
              const label = LAST_JOBS.find((j) => j.id === st.lastJob)?.label[lang] ?? ''
              return (
                <li key={i} className="nv-path-step">
                  <p className="nv-path-kind">{c.stepNow}</p>
                  <p>{st.lastJob === 'none' ? c.nowFirst : st.carried.length ? c.nowWith(label, skills(st.carried)) : c.nowWithout(label)}</p>
                </li>
              )
            }
            case 'training':
              return (
                <li key={i} className="nv-path-step">
                  <p className="nv-path-kind">{c.stepTraining}</p>
                  <p className="nv-path-title">
                    {st.program.title[lang]} <IdTag id={st.program.id} t={t} />
                  </p>
                  <p>
                    {st.closes.length ? c.trainingStep(skills(st.closes)) : c.trainingStepGrant} {t.cost[st.program.cost]} ·{' '}
                    {t.schedule[st.program.schedule]}.{!st.langMatch && lang === 'es' ? ` ${c.trainingEnglishOnly}` : ''}
                  </p>
                </li>
              )
            case 'credential':
              return (
                <li key={i} className="nv-path-step">
                  <p className="nv-path-kind">{c.stepCredential}</p>
                  <p>{c.credentialStep(job, EDUCATION_LABELS[st.education][lang].toLowerCase(), st.program.title[lang])}</p>
                </li>
              )
            case 'entry':
              return (
                <li key={i} className="nv-path-step">
                  <p className="nv-path-kind">{c.stepEntry}</p>
                  <p className="nv-path-title">
                    {st.occupation.title[lang]} <IdTag id={st.occupation.id} t={t} />
                  </p>
                  <p>{c.entryStep(money(st.occupation.sampleMedianWage, lang), skills(st.shared), job, st.overlapPct)}</p>
                </li>
              )
            case 'coach':
              return (
                <li key={i} className="nv-path-step">
                  <p className="nv-path-kind">{c.stepCoach}</p>
                  <p>{c.coachStep}</p>
                </li>
              )
          }
        })}
        <li className="nv-path-step is-goal">
          <p className="nv-path-kind">{c.stepGoal}</p>
          <p className="nv-path-title">
            {job} <IdTag id={target.id} t={t} />
          </p>
          <p>{c.goalStep(money(target.occupation.sampleMedianWage, lang), gap)}</p>
        </li>
      </ol>
    </div>
  )
}

export function PlanView({
  t,
  lang,
  plan,
  explain,
  askChildcare,
  onChildcare,
  onSend,
  onStartOver,
  onEdit,
}: {
  t: S
  lang: Lang
  plan: Plan
  explain?: ExplainState
  /** true while "you mentioned children" has not been answered: the plan offers childcare, it never assumes it. */
  askChildcare: boolean
  onChildcare: () => void
  onSend: (partnerId: string | null) => void
  onStartOver: () => void
  onEdit: () => void
}) {
  const h = useScreenHeading<HTMLHeadingElement>('plan')
  const c = COPY[lang]
  const [toast, setToast] = useState<string | null>(null)
  const explainCall = explain?.status === 'done' ? explain.outcome.call : null
  const aiCount = explain?.status === 'done' ? Object.keys(explain.outcome.items).length : 0
  const jobs = [...(plan.goal?.target ? [plan.goal.target] : []), ...plan.career]
  const meets = jobs.filter((x) => x.wageGap >= 0).length
  const scale = Math.max(plan.livingWage, ...jobs.map((x) => x.occupation.sampleMedianWage)) * 1.12
  const lead = planLead(plan, lang)
  const goal = plan.goal
  const entryId = goal?.steps.find((st) => st.kind === 'entry')?.occupation.id
  const partNo = { steady: 1, goal: 2, jobs: goal ? 3 : 2, training: goal ? 4 : 3 }

  const copy = async () => {
    const text = planAsText(plan, lang, t, explain)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const blob = new Blob([text], { type: 'text/plain' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'my-plan.txt'
      a.click()
    }
    setToast(t.copied)
    window.setTimeout(() => setToast(null), 3500)
  }

  return (
    <section aria-labelledby="nv-h1" className="nv-plan">
      <header className="nv-plan-head">
        <div className="space-y-2">
          <h1 id="nv-h1" ref={h} tabIndex={-1}>
            {t.planH1}
          </h1>
          {lead && (
            <div className="nv-lead">
              <p className="nv-lead-goal">
                <span className="nv-lead-label">{lead.label}</span>
                <strong>{lead.headline}</strong>
              </p>
              <p className="nv-lead-next">
                <span className="nv-lead-label">{c.leadNext}</span>
                <span>{lead.next}</span>
              </p>
              {lead.steady && <p className="nv-lead-steady">{lead.steady}</p>}
            </div>
          )}
          <p className="nv-status" aria-live="polite">
            {explain?.status === 'loading' ? (
              <>
                <span className="nv-dot is-busy" aria-hidden />
                {t.explainLoading}
              </>
            ) : explainCall?.path === 'model' && aiCount > 0 ? (
              <>
                <span className="nv-dot is-ai" aria-hidden />
                {t.explainModel.replace('Claude Sonnet 5.5', MODELS.explain.label)}
              </>
            ) : (
              <>
                <span className="nv-dot" aria-hidden />
                {t.explainRules}
              </>
            )}
          </p>
        </div>
        <div className="nv-plan-actions nv-noprint">
          <button type="button" className="nv-btn nv-btn-primary" onClick={() => onSend(null)}>
            <Icon name="person" size={18} />
            {t.sendToPerson}
          </button>
          <button type="button" className="nv-btn nv-btn-secondary" onClick={copy}>
            <Icon name="text" size={18} />
            {t.saveText}
          </button>
          <button type="button" className="nv-btn nv-btn-secondary" onClick={() => window.print()}>
            {t.printPlan}
          </button>
        </div>
      </header>

      <section aria-labelledby="nv-steady" className="nv-part">
        <div className="nv-part-head">
          <span className="nv-step-n" aria-hidden>
            {partNo.steady}
          </span>
          <div>
            <h2 id="nv-steady">{t.steadyH2}</h2>
            <p className="nv-muted">{t.steadyIntro}</p>
          </div>
        </div>
        {plan.support.length === 0 && plan.supportGaps.length === 0 && <p className="nv-note">{t.steadyNone}</p>}
        {plan.support.length > 0 && (
          <ul className="nv-list">
            {plan.support.map((s) => (
              <SupportRow key={s.id} t={t} lang={lang} item={s} explain={explain} onSend={() => onSend(s.partner.id)} />
            ))}
          </ul>
        )}
        {plan.supportGaps.map((g) => (
          <p key={g} className="nv-note nv-note-rules">
            {t.steadyGap(BARRIER_NOUN[g][lang])}
          </p>
        ))}
        {askChildcare && (
          <div className="nv-suggest nv-noprint">
            <p>{t.kidsPlanNote}</p>
            <div className="nv-suggest-actions">
              <button type="button" className="nv-btn nv-btn-primary nv-btn-small" onClick={onChildcare}>
                <Icon name="check" size={16} />
                {t.kidsPlanAdd}
              </button>
            </div>
          </div>
        )}
      </section>

      {goal && (
        <section aria-labelledby="nv-goal" className="nv-part">
          <div className="nv-part-head">
            <span className="nv-step-n" aria-hidden>
              {partNo.goal}
            </span>
            <div>
              <h2 id="nv-goal">{c.goalH2}</h2>
              <p className="nv-muted">{c.goalIntro}</p>
            </div>
          </div>
          {goal.status === 'cluster' && goal.cluster && goal.target && (
            <p className="nv-note">{c.goalCluster(CLUSTERS[goal.cluster][lang], goal.target.occupation.title[lang])}</p>
          )}
          {goal.status === 'nearest' && goal.cluster && goal.target && (
            <p className="nv-note nv-note-rules">
              {c.goalNearest(goalNamed(goal, lang), CLUSTERS[goal.cluster][lang], goal.target.occupation.title[lang])}
            </p>
          )}
          {goal.status === 'unknown' && <p className="nv-note nv-note-rules">{c.goalUnknown(goalNamed(goal, lang))}</p>}
          {goal.target && (
            <>
              <ul className="nv-list nv-jobs nv-goal-card">
                <JobRow
                  t={t}
                  lang={lang}
                  item={goal.target}
                  scale={scale}
                  first
                  tag={{ label: goal.status === 'nearest' ? c.nearestTag : c.goalTag, goal: true }}
                  explain={explain}
                />
              </ul>
              <GoalSteps t={t} lang={lang} goal={goal} target={goal.target} />
            </>
          )}
        </section>
      )}

      <section aria-labelledby="nv-career" className="nv-part">
        <div className="nv-part-head">
          <span className="nv-step-n" aria-hidden>
            {partNo.jobs}
          </span>
          <div>
            <h2 id="nv-career">{goal ? c.soonerH2 : c.jobsH2}</h2>
            <p className="nv-muted">{goal ? c.soonerIntro : c.jobsIntro}</p>
          </div>
        </div>
        <ul className="nv-list nv-jobs">
          {plan.career.map((x, i) => (
            <JobRow
              key={x.id}
              t={t}
              lang={lang}
              item={x}
              scale={scale}
              first={i === 0}
              tag={x.id === entryId ? { label: c.towardGoal, goal: false } : undefined}
              explain={explain}
            />
          ))}
        </ul>
        <p className="nv-living-note">{c.livingNote(meets, jobs.length, money(plan.livingWage, lang))}</p>
      </section>

      <section aria-labelledby="nv-training" className="nv-part">
        <div className="nv-part-head">
          <span className="nv-step-n" aria-hidden>
            {partNo.training}
          </span>
          <div>
            <h2 id="nv-training">{c.trainingH2}</h2>
            <p className="nv-muted">{t.trainingIntro}</p>
          </div>
        </div>
        {plan.training.length === 0 ? (
          <p className="nv-note">{t.trainingNone}</p>
        ) : (
          <ul className="nv-list">
            {plan.training.map((p) => (
              <TrainingRow key={p.id} t={t} lang={lang} item={p} plan={plan} explain={explain} />
            ))}
          </ul>
        )}
      </section>

      <div className="nv-plan-foot nv-noprint">
        <button type="button" className="nv-btn nv-btn-primary" onClick={() => onSend(null)}>
          <Icon name="person" size={18} />
          {t.sendToPerson}
        </button>
        <button type="button" className="nv-btn nv-btn-ghost" onClick={onEdit}>
          <Icon name="back" size={18} />
          {t.heardH1}
        </button>
        <button type="button" className="nv-btn nv-btn-ghost" onClick={onStartOver}>
          {t.startOver}
        </button>
      </div>

      <p className={toast ? 'nv-toast' : 'sr-only'} role="status">
        {toast}
      </p>
    </section>
  )
}
