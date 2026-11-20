import { useEffect, useRef } from 'react'
import type { ExplainOutcome } from './api'
import { CAREER_CENTER, CLUSTERS, LAST_JOBS, OCCUPATIONS } from './data'
import { planItems } from './engine'
import { COPY } from './copy'
import { BARRIER_LABELS, BARRIER_NOUN, EDUCATION_LABELS, GOAL_LABELS, HOUSEHOLD_LABELS, LANG_NAMES, money, STRINGS } from './i18n'
import type { AiCall, Lang, Plan, Profile } from './types'
import type { Removed } from './text'

/** Shared, non-component helpers for the navigator screens. */

export interface ParseInfo {
  call: AiCall
  removed: Removed[]
  /** Fields that were filled from the person's own words. */
  fromText: QuestionKey[]
}

export type S = (typeof STRINGS)[Lang]

export type QuestionKey = 'goal' | 'target' | 'barriers' | 'education' | 'lastJob' | 'zip' | 'household'
export const QUESTION_ORDER: QuestionKey[] = ['goal', 'target', 'barriers', 'education', 'lastJob', 'zip', 'household']

export type ExplainState = { status: 'loading' } | { status: 'done'; outcome: ExplainOutcome }

export function wording(item: { id: string; why: string; next: string }, explain: ExplainState | undefined) {
  if (explain?.status === 'done') {
    const w = explain.outcome.items[item.id]
    if (w) return { why: w.why, next: w.next, ai: true }
  }
  return { why: item.why, next: item.next, ai: false }
}

/** Has the person answered this question (by tapping or in their own words)? */
export function answered(q: QuestionKey, p: Profile): boolean {
  switch (q) {
    case 'goal':
      return p.goal !== null
    case 'target':
      return p.targetAnswered
    case 'barriers':
      return p.barriersAnswered
    case 'education':
      return p.education !== null
    case 'lastJob':
      return p.lastJob !== null
    case 'zip':
      return p.zip !== null || p.zipSkipped
    case 'household':
      return p.household !== null
  }
}

/** The job wanted as a category only: never the words the person typed. Used for anything that leaves the browser. */
export function targetCategory(p: Profile, lang: Lang, t: S): string {
  if (p.targetOccupation) return OCCUPATIONS.find((o) => o.id === p.targetOccupation)?.title[lang] ?? p.targetOccupation
  if (p.targetText) return p.targetCluster ? t.targetSharedOutside(CLUSTERS[p.targetCluster][lang]) : t.targetSharedUnknown
  if (p.targetCluster) return t.targetField(CLUSTERS[p.targetCluster][lang])
  return p.targetAnswered ? t.targetNone : t.notAnswered
}

export function profileValue(q: QuestionKey, p: Profile, lang: Lang, t: S): string {
  switch (q) {
    case 'goal':
      return p.goal ? GOAL_LABELS[p.goal][lang] : t.notAnswered
    case 'target':
      if (!p.targetOccupation && p.targetText) {
        return p.targetCluster ? t.targetOutside(p.targetText, CLUSTERS[p.targetCluster][lang]) : t.targetUnknown(p.targetText)
      }
      return targetCategory(p, lang, t)
    case 'barriers':
      if (!p.barriersAnswered && p.barriers.length === 0) return t.notAnswered
      return p.barriers.length ? p.barriers.map((b) => BARRIER_LABELS[b][lang]).join(', ') : t.noBarriers
    case 'education':
      return p.education ? EDUCATION_LABELS[p.education][lang] : t.notAnswered
    case 'lastJob': {
      if (!p.lastJob) return t.notAnswered
      const label = LAST_JOBS.find((j) => j.id === p.lastJob)?.label[lang] ?? p.lastJob
      return p.lastJobText ? `${label} (“${p.lastJobText}”)` : label
    }
    case 'zip':
      return p.zip ?? (p.zipSkipped ? t.skipped : t.notAnswered)
    case 'household':
      return p.household ? HOUSEHOLD_LABELS[p.household][lang] : t.notAnswered
  }
}

export function fieldLabel(q: QuestionKey, t: S): string {
  return {
    goal: t.fieldGoal,
    target: t.fieldTarget,
    barriers: t.fieldBarriers,
    education: t.fieldEducation,
    lastJob: t.fieldLastJob,
    zip: t.fieldZip,
    household: t.fieldHousehold,
  }[q]
}

export interface Destination {
  partnerId: string
  partnerName: string
  phone: string
  hours: string
}

export function careerCenterDestination(lang: Lang): Destination {
  return { partnerId: CAREER_CENTER.id, partnerName: CAREER_CENTER.name, phone: CAREER_CENTER.phone, hours: CAREER_CENTER.hours[lang] }
}

/** Exactly the rows a referral carries. The consent screen shows this list and the queue stores this list. */
export function sharedRows(
  profile: Profile,
  plan: Plan | null,
  lang: Lang,
  t: S,
  contact: string,
): { label: string; value: string }[] {
  const rows = QUESTION_ORDER.map((q) => {
    // Categories only: never the words the person typed, for the job held or the job wanted.
    const value =
      q === 'lastJob' && profile.lastJob
        ? LAST_JOBS.find((j) => j.id === profile.lastJob)?.label[lang] ?? profile.lastJob
        : q === 'target'
          ? targetCategory(profile, lang, t)
          : profileValue(q, profile, lang, t)
    return { label: fieldLabel(q, t), value }
  })
  const items = plan ? planItems(plan) : []
  rows.push({
    label: t.consentPlanItems,
    value: items.length
      ? items
          .map((i) =>
            i.kind === 'support' ? `${i.partner.name} (${i.id})` : i.kind === 'career' ? `${i.occupation.title[lang]} (${i.id})` : `${i.program.title[lang]} (${i.id})`,
          )
          .join('; ')
      : t.consentNone,
  })
  rows.push({ label: t.consentLanguage, value: LANG_NAMES[lang][lang] })
  if (contact.trim()) rows.push({ label: t.consentContact, value: contact.trim() })
  return rows
}

function joinList(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')}${lang === 'es' ? ' y ' : ' and '}${items[items.length - 1]}`
}

export interface PlanLead {
  /** "Your goal" or "Closest fit to what you know". */
  label: string
  headline: string
  next: string
  /** One line pointing at the supports, when there are any. */
  steady: string | null
}

/**
 * The first thing the plan says: the person's goal and the next step toward it.
 * Deterministic, built from the plan the rules returned. No AI wording here.
 */
/** The person's words for their goal in quotes, or a plain label when none were kept. Never empty quotes. */
export function goalNamed(goal: { statedText: string | null }, lang: Lang): string {
  const words = goal.statedText?.trim()
  return words ? `“${words}”` : COPY[lang].goalUnnamed
}

export function planLead(plan: Plan, lang: Lang): PlanLead | null {
  const c = COPY[lang]
  const needs = [...new Set(plan.support.map((s) => BARRIER_NOUN[s.partner.service][lang]))]
  const steady = plan.support.length ? c.leadSteady(plan.support.length, joinList(needs, lang)) : null
  const g = plan.goal
  if (g) {
    if (!g.target) return { label: c.leadGoal, headline: goalNamed(g, lang), next: c.nextUnknown, steady }
    const job = g.target.occupation.title[lang]
    const firstTraining = g.steps.find((st) => st.kind === 'training')
    const next =
      firstTraining?.kind === 'training'
        ? c.nextTraining(firstTraining.program.title[lang], job)
        : g.steps.some((st) => st.kind === 'coach')
          ? c.nextCoach(job)
          : g.target.next
    const headline = g.status === 'nearest' && g.statedText ? goalNamed(g, lang) : g.status === 'cluster' && g.cluster ? CLUSTERS[g.cluster][lang] : job
    return { label: c.leadGoal, headline, next, steady }
  }
  const top = plan.career[0]
  if (!top) return null
  return { label: c.leadFit, headline: top.occupation.title[lang], next: top.next, steady }
}

export function planAsText(plan: Plan, lang: Lang, t: S, explain?: ExplainState): string {
  const c = COPY[lang]
  const lines: string[] = [`${t.title} — ${t.planH1}`, t.sampleBanner, '']
  const lead = planLead(plan, lang)
  if (lead) lines.push(`${lead.label}: ${lead.headline}`, `${c.leadNext}: ${lead.next}`, '')
  lines.push(`== ${t.steadyH2} ==`)
  if (plan.support.length === 0) lines.push(t.steadyNone)
  for (const s of plan.support) {
    const w = wording(s, explain)
    lines.push(`• ${s.partner.name} [${s.id}] — ${s.partner.phone}, ${s.partner.hours[lang]}`, `  ${w.next}`)
  }
  const jobLine = (j: Plan['career'][number]) => {
    const w = wording(j, explain)
    lines.push(
      `• ${j.occupation.title[lang]} [${j.id}] — ${money(j.occupation.sampleMedianWage, lang)}${t.perHour}, ${j.overlapPct}%`,
      `  ${w.next}`,
    )
  }
  if (plan.goal) {
    lines.push('', `== ${c.goalH2} ==`)
    if (plan.goal.target) jobLine(plan.goal.target)
    else lines.push(c.goalUnknown(goalNamed(plan.goal, lang)))
  }
  lines.push('', `== ${plan.goal ? c.soonerH2 : c.jobsH2} ==`)
  for (const j of plan.career) jobLine(j)
  lines.push('', `== ${t.trainingH2} ==`)
  for (const p of plan.training) {
    const w = wording(p, explain)
    lines.push(`• ${p.program.title[lang]} [${p.id}] — ${t.weeks(p.program.weeks)}`, `  ${w.next}`)
  }
  lines.push('', t.footer)
  return lines.join('\n')
}

/** Moves focus to the screen's heading when the screen changes, so screen readers hear where they are. */
export function useScreenHeading<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    ref.current?.focus()
    window.scrollTo({ top: 0 })
  }, [key])
  return ref
}

