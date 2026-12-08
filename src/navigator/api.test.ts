/// <reference types="node" />
import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { mergeModelFields, parseFreeText, type ModelFields } from './api'
import { PARTNERS } from './data'
import { buildPlan, emptyProfile } from './engine'
import { loadCalls, loadReferrals, resetDemo } from './store'
import { goalNamed, planLead } from './view'

/**
 * The browser side of the parse call: how the model's answer is joined with the
 * rules' reading of the same text, and what the store and the plan lead do with
 * odd input. Run with: npx tsx --test src/navigator/*.test.ts
 */

const model = (over: Partial<ModelFields>): ModelFields => ({
  goal: null,
  target_occupation: null,
  target_cluster: null,
  target_text: null,
  mentions_children: false,
  barriers: [],
  no_barriers: false,
  education: null,
  last_job: null,
  zip: null,
  household: null,
  ...over,
})

describe('mergeModelFields: the model answers, the rules fill only what it left empty', () => {
  const text = 'Me despidieron de un almacén, no tengo carro, tengo dos hijos, quiero entrar a soporte técnico'

  it('fills the job wanted, the household and children when the model returned none of them', () => {
    const f = mergeModelFields(model({ goal: 'find_job', barriers: ['transportation'], last_job: 'warehouse' }), text)
    assert.equal(f.targetOccupation, 'OCC-103')
    assert.equal(f.targetCluster, 'it')
    assert.equal(f.household, 'me_kids')
    assert.equal(f.mentionsChildren, true)
    // Fields the rules never touch stay exactly as the model gave them.
    assert.equal(f.goal, 'find_job')
    assert.deepEqual(f.barriers, ['transportation'])
    assert.equal(f.lastJob, 'warehouse')
    assert.equal(f.education, null)
  })

  it('never overrides a job the model did return', () => {
    const f = mergeModelFields(model({ target_occupation: 'OCC-105', target_cluster: 'healthcare', household: 'two_adults_kids' }), text)
    assert.equal(f.targetOccupation, 'OCC-105')
    assert.equal(f.targetCluster, 'healthcare')
    assert.equal(f.targetText, null)
    assert.equal(f.household, 'two_adults_kids')
  })

  it('looks up the nearest field when the model returned only the words', () => {
    const f = mergeModelFields(model({ target_text: 'welder' }), 'I want to become a welder')
    assert.equal(f.targetOccupation, null)
    assert.equal(f.targetCluster, 'trades')
    assert.equal(f.targetText, 'welder')
  })

  it('resolves words that name a job in the table to that job, and drops the words', () => {
    const f = mergeModelFields(model({ target_text: 'help desk technician' }), 'I want to become a help desk technician')
    assert.equal(f.targetOccupation, 'OCC-103')
    assert.equal(f.targetCluster, 'it')
    assert.equal(f.targetText, null)
  })

  it('keeps the model\'s words, accents included, when nothing in the table is close', () => {
    const f = mergeModelFields(model({ target_text: 'diseñadora gráfica' }), 'Quiero ser diseñadora gráfica')
    assert.equal(f.targetCluster, null)
    assert.equal(f.targetText, 'diseñadora gráfica')
  })

  it('keeps a field the model named without a job', () => {
    const f = mergeModelFields(model({ target_cluster: 'healthcare' }), 'I want to work in a hospital')
    assert.deepEqual([f.targetOccupation, f.targetCluster, f.targetText], [null, 'healthcare', null])
  })

  it('flags children from the model flag, the model household, or the rules', () => {
    assert.equal(mergeModelFields(model({ mentions_children: true }), 'x').mentionsChildren, true)
    assert.equal(mergeModelFields(model({ household: 'me_kids' }), 'x').mentionsChildren, true)
    assert.equal(mergeModelFields(model({}), 'my two kids').mentionsChildren, true)
    assert.equal(mergeModelFields(model({ household: 'just_me' }), 'I live alone').mentionsChildren, false)
    // Children never become the childcare barrier here.
    assert.deepEqual(mergeModelFields(model({ mentions_children: true }), 'my two kids').barriers, [])
  })

  it('reports "nothing in the way" only when the model listed no barrier', () => {
    assert.equal(mergeModelFields(model({ no_barriers: true }), 'x').noBarriers, true)
    assert.equal(mergeModelFields(model({ no_barriers: true, barriers: ['housing'] }), 'x').noBarriers, false)
  })

  it('finds no goal when neither the model nor the rules found one', () => {
    const f = mergeModelFields(model({ last_job: 'warehouse' }), 'I worked in a warehouse for 3 years')
    assert.deepEqual([f.targetOccupation, f.targetCluster, f.targetText], [null, null, null])
  })
})

// ─── parseFreeText with the network replaced ───

const realFetch = globalThis.fetch
const memory = new Map<string, string>()
Object.assign(globalThis, {
  window: {
    setTimeout,
    clearTimeout,
    dispatchEvent: () => true,
    localStorage: {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => void memory.set(k, v),
      removeItem: (k: string) => void memory.delete(k),
    },
  },
  CustomEvent: class {},
})

function fakeApi(body: unknown, status = 200): { sent: string[] } {
  const sent: string[] = []
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    sent.push(String(init?.body ?? ''))
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch
  return { sent }
}

describe('parseFreeText', () => {
  afterEach(() => {
    globalThis.fetch = realFetch
  })

  it('scrubs before sending, then merges the model answer with the rules', async () => {
    const { sent } = fakeApi({
      ok: true,
      model: 'test-model',
      fields: model({ goal: 'find_job', target_text: 'soldadora' }),
      usage: { input_tokens: 100, output_tokens: 20 },
    })
    const out = await parseFreeText('Me llamo Ana Ruiz, 704-555-0199. Quiero ser soldadora, tengo dos hijos', 'es', false)
    assert.equal(sent.length, 1)
    assert.ok(!/Ana|Ruiz|0199/.test(sent[0]))
    assert.deepEqual([...out.removed].sort(), ['name', 'phone'])
    assert.equal(out.call.path, 'model')
    assert.equal(out.fields.targetCluster, 'trades')
    assert.equal(out.fields.targetText, 'soldadora')
    assert.equal(out.fields.household, 'me_kids')
    assert.equal(out.fields.mentionsChildren, true)
  })

  it('falls back to the rules, with accents kept, when the AI is not available', async () => {
    const { sent } = fakeApi({ ok: false, reason: 'no_key' })
    const out = await parseFreeText('Quiero ser enfermera práctica, no tengo carro', 'es', false)
    assert.equal(sent.length, 1)
    assert.equal(out.call.path, 'rules')
    assert.equal(out.call.reason, 'no_key')
    assert.equal(out.fields.targetText, 'enfermera práctica')
    assert.deepEqual(out.fields.barriers, ['transportation'])
  })

  it('makes no request at all once the AI is known to be off', async () => {
    const { sent } = fakeApi({ ok: true })
    const out = await parseFreeText('I want to get into IT support', 'en', true)
    assert.equal(sent.length, 0)
    assert.equal(out.fields.targetOccupation, 'OCC-103')
  })
})

describe('demo store: stored lists are used only when they are non-empty arrays', () => {
  const REF = 'syntra.navigator.referrals.v1'
  const CALLS = 'syntra.navigator.calls.v1'
  afterEach(() => memory.clear())

  it('opens on the seeded sample rows', () => {
    assert.deepEqual(loadReferrals().map((r) => r.code), ['CW-SAMPLE-1', 'CW-SAMPLE-2', 'CW-SAMPLE-3'])
    assert.ok(loadReferrals().every((r) => r.sample))
    assert.equal(loadCalls().length, 6)
  })

  it('falls back to the samples for an old empty array, an object, a string or broken JSON', () => {
    for (const bad of ['[]', '{"a":1}', '"x"', '42', 'null', '{not json']) {
      memory.set(REF, bad)
      memory.set(CALLS, bad)
      assert.equal(loadReferrals().length, 3, bad)
      assert.equal(loadCalls().length, 6, bad)
    }
  })

  it('uses a real stored list, and reset returns to the samples', () => {
    memory.set(REF, JSON.stringify([{ code: 'CW-AAA-BBB', status: 'new', shared: [] }]))
    assert.deepEqual(loadReferrals().map((r) => r.code), ['CW-AAA-BBB'])
    resetDemo()
    assert.equal(loadReferrals().length, 3)
  })
})

describe('plan lead: never empty quotes', () => {
  it('names the goal plainly when no words were kept', () => {
    assert.equal(goalNamed({ statedText: null }, 'en'), 'The job you named')
    assert.equal(goalNamed({ statedText: '  ' }, 'es'), 'El trabajo que nombró')
    assert.equal(goalNamed({ statedText: 'piloto' }, 'es'), '“piloto”')
    // A stale occupation ID (not in the table) with no words: status "unknown" with nothing to quote.
    const plan = buildPlan({ ...emptyProfile(), targetOccupation: 'OCC-999', targetAnswered: true, lastJob: 'warehouse', education: 'hs' }, 'en', { partners: PARTNERS })
    assert.equal(plan.goal?.status, 'unknown')
    assert.equal(plan.goal?.statedText, null)
    const lead = planLead(plan, 'en')
    assert.equal(lead?.headline, 'The job you named')
    assert.ok(!lead?.headline.includes('“”'))
  })
})
