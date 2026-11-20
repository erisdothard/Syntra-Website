/// <reference types="node" />
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

/**
 * POST /api/navigator-parse with the model replaced: the Anthropic SDK is real,
 * only the network underneath it is a stub that answers like the Messages API.
 * Checks the target fields the route returns and what it refuses to send.
 * Run with: npx tsx --test src/navigator/*.test.ts
 */

const realFetch = globalThis.fetch
const realKey = process.env.ANTHROPIC_API_KEY
let sentBodies: string[] = []
let nextOutput: Record<string, unknown> = {}

const profile = (over: Record<string, unknown>) => ({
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

let POST: (request: Request) => Promise<Response>

before(async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real'
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    sentBodies.push(String(init?.body ?? ''))
    return new Response(
      JSON.stringify({
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-haiku-5-5',
        content: [{ type: 'text', text: JSON.stringify(nextOutput) }],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 321, output_tokens: 45 },
      }),
      { status: 200, headers: { 'content-type': 'application/json', 'request-id': 'req_test' } },
    )
  }) as typeof fetch
  ;({ POST } = await import('../../api/navigator-parse'))
})

after(() => {
  globalThis.fetch = realFetch
  if (realKey === undefined) delete process.env.ANTHROPIC_API_KEY
  else process.env.ANTHROPIC_API_KEY = realKey
})

async function call(text: string, output: Record<string, unknown>, headers: Record<string, string> = {}) {
  sentBodies = []
  nextOutput = output
  const res = await POST(
    new Request('http://localhost/api/navigator-parse', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost', host: 'localhost', ...headers },
      body: JSON.stringify({ text, lang: 'es' }),
    }),
  )
  return { status: res.status, json: (await res.json()) as { ok: boolean; reason?: string; fields?: Record<string, unknown>; usage?: unknown }, sent: sentBodies }
}

describe('POST /api/navigator-parse: target fields', () => {
  it('returns a job from the table and drops any words sent with it', async () => {
    const r = await call('Quiero entrar a soporte técnico, tengo dos hijos', profile({ target_occupation: 'OCC-103', target_cluster: 'it', target_text: 'soporte técnico', mentions_children: true, household: 'me_kids' }))
    assert.equal(r.json.ok, true)
    assert.equal(r.json.fields?.target_occupation, 'OCC-103')
    assert.equal(r.json.fields?.target_cluster, 'it')
    assert.equal(r.json.fields?.target_text, null)
    assert.equal(r.json.fields?.mentions_children, true)
    assert.equal(r.json.fields?.household, 'me_kids')
    assert.deepEqual(r.json.usage, { input_tokens: 321, output_tokens: 45 })
  })

  it('keeps the person\'s words, accents included, for a job outside the table, capped in length', async () => {
    const r = await call('Quiero ser diseñadora gráfica', profile({ target_text: 'diseñadora gráfica' }))
    assert.equal(r.json.fields?.target_text, 'diseñadora gráfica')
    const long = await call('Quiero ser algo', profile({ target_text: 'x'.repeat(200) }))
    assert.equal(String(long.json.fields?.target_text).length, 60)
  })

  it('scrubs contact details out of words the model echoes back', async () => {
    const r = await call('Quiero ser piloto', profile({ target_text: 'piloto 704-555-0199' }))
    assert.equal(r.json.fields?.target_text, 'piloto')
  })

  it('rejects an occupation ID that is not in the table instead of passing it on', async () => {
    const r = await call('Quiero ser piloto', profile({ target_occupation: 'OCC-999' }))
    assert.deepEqual([r.json.ok, r.json.reason], [false, 'error'])
  })

  it('tells the model about the table and the children rule, and sends only scrubbed text', async () => {
    const r = await call('Me llamo Ana Ruiz, mi correo es ana@example.com. Quiero ser soldadora.', profile({ target_text: 'soldadora', target_cluster: 'trades' }))
    assert.equal(r.sent.length, 1)
    const body = JSON.parse(r.sent[0]) as { system: string; messages: { content: string }[] }
    assert.match(body.system, /OCC-103 IT Support Specialist/)
    assert.match(body.system, /mentions_children/)
    assert.ok(!/Ana Ruiz|ana@example\.com/.test(body.messages[0].content))
    assert.match(body.messages[0].content, /soldadora/)
  })
})

describe('POST /api/navigator-parse: what never reaches the model', () => {
  it('a crisis phrase', async () => {
    const r = await call('Quiero ser enfermera pero no quiero vivir', profile({}))
    assert.deepEqual([r.json.ok, r.json.reason, r.sent.length], [false, 'crisis', 0])
  })

  it('a request from another origin', async () => {
    const r = await call('Quiero ser enfermera', profile({}), { origin: 'http://elsewhere.example' })
    assert.deepEqual([r.status, r.json.reason, r.sent.length], [403, 'bad_request', 0])
  })
})
