/// <reference types="node" />
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PARTNERS } from './data'
import { buildPlan, childcareSuggested, emptyProfile, planRecordIds } from './engine'
import { keywordParse, type ParsedFields } from './text'
import type { Lang, Plan, Profile } from './types'

/**
 * The deterministic engine: the stated goal first, honest bridge steps, then the
 * jobs a person could start sooner. Run with: npx tsx --test src/navigator/*.test.ts
 */

/** The profile the app builds from parsed free text (NavigatorApp.chatText), plus tapped answers. */
function profileFrom(f: ParsedFields, tapped: Partial<Profile> = {}): Profile {
  const hasGoal = !!(f.targetOccupation || f.targetCluster || f.targetText)
  return {
    ...emptyProfile(),
    goal: f.goal,
    targetOccupation: f.targetOccupation,
    targetCluster: f.targetCluster,
    targetText: f.targetOccupation ? null : f.targetText,
    targetAnswered: hasGoal,
    barriers: f.barriers,
    barriersAnswered: f.barriers.length > 0 || f.noBarriers,
    education: f.education,
    lastJob: f.lastJob,
    zip: f.zip,
    household: f.household,
    mentionsChildren: f.mentionsChildren,
    ...tapped,
  }
}

const plan = (p: Profile, lang: Lang = 'en'): Plan => buildPlan(p, lang, { partners: PARTNERS })
const ids = (rows: { id: string }[]) => rows.map((r) => r.id)
const titles = (pl: Plan) => pl.career.map((c) => c.occupation.title.en)

const LAID_OFF = 'I was laid off from a warehouse job in 28208, no car, two kids, I want to get into IT support'
const HELP_DESK = 'I want to become an IT help desk technician'
const LAID_OFF_ES = 'Me despidieron de un almacén en el 28208, no tengo carro, tengo dos hijos, quiero entrar a soporte técnico'

describe('a stated goal leads the plan', () => {
  it('"...I want to get into IT support" puts IT Support Specialist first, as the goal', () => {
    const pl = plan(profileFrom(keywordParse(LAID_OFF), { education: 'hs' }))
    assert.equal(pl.goal?.status, 'occupation')
    assert.equal(pl.goal?.target?.id, 'OCC-103')
    assert.equal(pl.goal?.target?.occupation.title.en, 'IT Support Specialist')
    // The goal is not repeated among the sooner jobs, and it is the first career record in the plan.
    assert.ok(!ids(pl.career).includes('OCC-103'))
    assert.equal(planRecordIds(pl).find((id) => id.startsWith('OCC-')), 'OCC-103')
  })

  it('gives honest bridge steps: where you are, training, the credential, an entry role', () => {
    const pl = plan(profileFrom(keywordParse(LAID_OFF), { education: 'hs' }))
    const steps = pl.goal?.steps ?? []
    assert.deepEqual(steps.map((s) => s.kind), ['now', 'training', 'training', 'credential', 'entry'])
    assert.deepEqual(steps[0], { kind: 'now', lastJob: 'warehouse', carried: [] })
    const training = steps.filter((s) => s.kind === 'training').map((s) => (s.kind === 'training' ? s.program.id : ''))
    assert.deepEqual(training, ['PRG-210', 'PRG-203'])
    const credential = steps.find((s) => s.kind === 'credential')
    assert.ok(credential?.kind === 'credential' && credential.education === 'some_college' && credential.program.id === 'PRG-203')
    const entry = steps.find((s) => s.kind === 'entry')
    assert.ok(entry?.kind === 'entry')
    // The entry role is one the person's schooling already allows, and it shares skills with the goal.
    assert.equal(entry.occupation.id, 'OCC-107')
    assert.equal(entry.occupation.educationMin, 'hs')
    assert.ok(entry.shared.includes('customer_service') && entry.shared.includes('computer_basics'))
    // Honest about pay: the goal is shown against the living wage, not hidden.
    assert.equal(pl.goal?.target?.needsCredential, true)
    assert.equal(pl.livingWage, 33.9)
    assert.equal(pl.goal?.target?.wageGap, -8.1)
  })

  it('"I want to become an IT help desk technician" no longer returns only logistics and clerical jobs', () => {
    const pl = plan(profileFrom(keywordParse(HELP_DESK), { education: 'hs', lastJob: 'office', household: 'just_me' }))
    assert.equal(pl.goal?.target?.id, 'OCC-103')
    assert.ok(!ids(pl.career).includes('OCC-103'))
    assert.equal(pl.career.length, 3)
  })

  it('lists the goal job training first, then training for the sooner jobs', () => {
    const pl = plan(profileFrom(keywordParse(LAID_OFF), { education: 'hs' }))
    assert.ok(pl.training.length > 0)
    assert.ok(pl.training[0].forOccupations.includes('OCC-103'))
    assert.ok(ids(pl.training).includes('PRG-203'))
  })

  it('"jobs you could start sooner" are ones the person\'s schooling already covers', () => {
    const pl = plan(profileFrom(keywordParse(LAID_OFF), { education: 'hs' }))
    assert.deepEqual(titles(pl), ['Forklift Operator', 'Warehouse Team Lead', 'Kitchen Lead'])
    assert.ok(pl.career.every((c) => !c.needsCredential))
  })

  it('the Spanish phrase builds the same plan as the English one', () => {
    const en = plan(profileFrom(keywordParse(LAID_OFF), { education: 'hs' }), 'en')
    const es = plan(profileFrom(keywordParse(LAID_OFF_ES), { education: 'hs' }), 'es')
    assert.equal(es.goal?.target?.id, 'OCC-103')
    assert.equal(es.goal?.target?.occupation.title.es, 'Especialista de soporte técnico')
    assert.deepEqual(ids(es.career), ids(en.career))
    assert.deepEqual(es.goal?.steps.map((s) => s.kind), en.goal?.steps.map((s) => s.kind))
    assert.deepEqual(ids(es.support).sort(), ids(en.support).sort())
    assert.equal(es.household, 'me_kids')
    // The IT program is taught in English only: the Spanish plan still shows it, and says so.
    const it203 = es.goal?.steps.find((s) => s.kind === 'training' && s.program.id === 'PRG-203')
    assert.ok(it203?.kind === 'training' && it203.langMatch === false)
    assert.match(es.training.find((t) => t.id === 'PRG-203')?.next ?? '', /inglés/)
  })
})

describe('a goal that is not in the sample data', () => {
  it('says so and shows the nearest field when one is close', () => {
    const pl = plan(profileFrom(keywordParse('I want to become a welder'), { education: 'hs', lastJob: 'construction' }))
    assert.equal(pl.goal?.status, 'nearest')
    assert.equal(pl.goal?.statedText, 'welder')
    assert.equal(pl.goal?.cluster, 'trades')
    assert.equal(pl.goal?.target?.occupation.clusterId, 'trades')
    assert.equal(pl.career.length, 3)
  })

  it('says so and offers a person when nothing is close, and still shows jobs by skill overlap', () => {
    const pl = plan(profileFrom(keywordParse('I want to be a pilot'), { education: 'hs', lastJob: 'warehouse' }))
    assert.equal(pl.goal?.status, 'unknown')
    assert.equal(pl.goal?.statedText, 'pilot')
    assert.equal(pl.goal?.target, null)
    assert.deepEqual(pl.goal?.steps, [{ kind: 'coach' }])
    assert.equal(pl.career.length, 3)
  })

  it('is plain when the goal job asks for a credential no program here grants', () => {
    const pl = plan({ ...emptyProfile(), targetOccupation: 'OCC-112', targetAnswered: true, education: 'hs', lastJob: 'office' })
    assert.equal(pl.goal?.target?.id, 'OCC-112')
    assert.ok(pl.goal?.steps.some((s) => s.kind === 'coach'))
    assert.match(pl.goal?.target?.next ?? '', /No program in this sample grants it/)
  })
})

describe('a named field without a job', () => {
  it('shows the closest job in that field as the goal', () => {
    const pl = plan({ ...emptyProfile(), targetCluster: 'healthcare', targetAnswered: true, education: 'hs', lastJob: 'caregiver' })
    assert.equal(pl.goal?.status, 'cluster')
    assert.equal(pl.goal?.target?.occupation.clusterId, 'healthcare')
    assert.equal(pl.goal?.target?.id, 'OCC-105')
  })
})

describe('no goal stated: behaviour unchanged', () => {
  it('returns the same three jobs and training as before the goal field existed', () => {
    const f = keywordParse('I was laid off from a warehouse job in 28208, no car, two kids')
    const pl = plan(profileFrom(f, { education: 'hs', targetAnswered: true }))
    assert.equal(pl.goal, null)
    // Snapshot of main before this change, for this exact profile.
    assert.deepEqual(titles(pl), ['Forklift Operator', 'Warehouse Team Lead', 'Certified Nursing Assistant'])
    assert.deepEqual(ids(pl.training), ['PRG-205', 'PRG-202', 'PRG-212'])
    assert.deepEqual(ids(pl.support), ['SVC-312', 'SVC-311'])
  })

  it('office worker, no goal: unchanged ranking (snapshot of main)', () => {
    const pl = plan({ ...emptyProfile(), goal: 'find_job', targetAnswered: true, education: 'hs', lastJob: 'office', household: 'just_me' })
    assert.equal(pl.goal, null)
    assert.deepEqual(titles(pl), ['Logistics Coordinator', 'Customer Service Representative', 'IT Support Specialist'])
    assert.deepEqual(ids(pl.training), ['PRG-203', 'PRG-201'])
  })
})

describe('children mentioned in free text become a childcare suggestion, never a silent barrier', () => {
  for (const [lang, phrase] of [['en', LAID_OFF], ['es', LAID_OFF_ES]] as const) {
    it(`${lang}: suggestion is open, no childcare partner until the person says yes`, () => {
      const p = profileFrom(keywordParse(phrase), { education: 'hs' })
      assert.equal(childcareSuggested(p), true)
      assert.ok(plan(p, lang).support.every((s) => s.partner.service !== 'childcare'))

      const yes: Profile = { ...p, childcareAsk: 'accepted', barriers: [...p.barriers, 'childcare'] }
      assert.equal(childcareSuggested(yes), false)
      assert.ok(plan(yes, lang).support.some((s) => s.partner.service === 'childcare'))

      const no: Profile = { ...p, childcareAsk: 'declined' }
      assert.equal(childcareSuggested(no), false)
      assert.ok(plan(no, lang).support.every((s) => s.partner.service !== 'childcare'))
    })
  }

  it('Spanish gets the same number of supports as English, with English-only partners flagged', () => {
    const base = profileFrom(keywordParse(LAID_OFF), { education: 'hs', childcareAsk: 'accepted' })
    const p: Profile = { ...base, barriers: [...base.barriers, 'childcare'] }
    const en = plan(p, 'en')
    const es = plan(p, 'es')
    assert.equal(en.support.length, 4)
    assert.equal(es.support.length, en.support.length)
    assert.ok(en.support.every((s) => s.langMatch))
    // Partners that list Spanish come first for each need; the rest are shown and flagged.
    assert.deepEqual(es.support.map((s) => [s.partner.service, s.langMatch]), [
      ['transportation', true],
      ['transportation', false],
      ['childcare', true],
      ['childcare', false],
    ])
    assert.match(es.support.find((s) => !s.langMatch)?.why ?? '', /solo en inglés/)
  })

  it('no suggestion when children were not mentioned, or childcare was already asked for', () => {
    assert.equal(childcareSuggested(profileFrom(keywordParse(HELP_DESK))), false)
    assert.equal(childcareSuggested(profileFrom(keywordParse('I need daycare for my two kids'))), false)
  })
})
