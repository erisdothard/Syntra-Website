import { costUsd, TYPICAL } from './config'
import { PARTNERS } from './data'
import type { AiCall, Lang, Partner, Referral } from './types'

/**
 * Demo storage in this browser's localStorage. In production these are the
 * handoff_queue, providers and ai_call_log tables behind row-level security.
 * Every read and write is guarded: a private window or blocked storage still
 * leaves a working navigator, it just forgets on reload.
 */

const KEYS = {
  partners: 'syntra.navigator.partners.v1',
  referrals: 'syntra.navigator.referrals.v1',
  calls: 'syntra.navigator.calls.v1',
  lang: 'syntra.navigator.lang',
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable: keep working in memory */
  }
  window.dispatchEvent(new CustomEvent('navigator-store', { detail: key }))
}

/** The service matrix with any staff edits applied. */
export function loadPartners(): Partner[] {
  const edits = read<Record<string, Partial<Partner>>>(KEYS.partners, {})
  return PARTNERS.map((p) => ({ ...p, ...(edits[p.id] ?? {}), id: p.id }))
}

export function savePartner(id: string, patch: Partial<Partner>): void {
  const edits = read<Record<string, Partial<Partner>>>(KEYS.partners, {})
  edits[id] = { ...(edits[id] ?? {}), ...patch }
  write(KEYS.partners, edits)
}

const HOUR_MS = 3_600_000

/**
 * Three clearly labelled sample referrals, so the operations view opens as a
 * working queue instead of an empty one. Invented rows: `sample: true`, codes
 * that say SAMPLE, sample partners. They are what loadReferrals() returns until
 * this browser stores its own list, and what "Reset demo data" returns to.
 */
export function sampleReferrals(now: number = Date.now()): Referral[] {
  const row = (n: number, hoursAgo: number, lang: Lang, partnerId: string, needs: Referral['needs'], status: Referral['status']): Referral => ({
    code: `CW-SAMPLE-${n}`,
    createdAt: new Date(now - hoursAgo * HOUR_MS).toISOString(),
    lang,
    partnerId,
    partnerName: PARTNERS.find((p) => p.id === partnerId)?.name ?? 'Sample Career Center',
    shared: [],
    contact: null,
    status,
    needs,
    sample: true,
  })
  return [
    row(1, 2, 'en', 'SVC-311', ['transportation'], 'new'),
    row(2, 5, 'es', 'SVC-303', ['childcare', 'transportation'], 'new'),
    row(3, 26, 'en', 'CTR-001', [], 'contacted'),
  ]
}

/** A short sample cost log: two sessions with the AI on and one where the rules took over. */
export function sampleCalls(now: number = Date.now()): LoggedCall[] {
  const model = (sessionId: string, step: AiCall['step'], hoursAgo: number, scale: number): LoggedCall => {
    const inputTokens = Math.round(TYPICAL[step].inputTokens * scale)
    const outputTokens = Math.round(TYPICAL[step].outputTokens * scale)
    return {
      step,
      path: 'model',
      model: null,
      inputTokens,
      outputTokens,
      costUsd: costUsd(step, inputTokens, outputTokens),
      sessionId,
      at: new Date(now - hoursAgo * HOUR_MS).toISOString(),
      sample: true,
    }
  }
  const rules = (sessionId: string, step: AiCall['step'], hoursAgo: number): LoggedCall => ({
    step,
    path: 'rules',
    model: null,
    inputTokens: 0,
    outputTokens: 0,
    costUsd: 0,
    reason: 'error',
    sessionId,
    at: new Date(now - hoursAgo * HOUR_MS).toISOString(),
    sample: true,
  })
  return [
    model('sample-01', 'explain', 2, 1.08),
    model('sample-01', 'parse', 2, 0.94),
    rules('sample-02', 'explain', 5),
    rules('sample-02', 'parse', 5),
    model('sample-03', 'explain', 26, 0.91),
    model('sample-03', 'parse', 26, 1.12),
  ]
}

/** A stored list is used only when it is a non-empty array; anything else (old shape, emptied, corrupted) falls back. */
function storedList<T>(key: string): T[] | null {
  const value = read<unknown>(key, null)
  return Array.isArray(value) && value.length > 0 ? (value as T[]) : null
}

export function loadReferrals(): Referral[] {
  return storedList<Referral>(KEYS.referrals) ?? sampleReferrals()
}

export function addReferral(r: Referral): void {
  write(KEYS.referrals, [r, ...loadReferrals()])
}

export function setReferralStatus(code: string, status: Referral['status']): void {
  write(
    KEYS.referrals,
    loadReferrals().map((r) => (r.code === code ? { ...r, status } : r)),
  )
}

export interface LoggedCall extends AiCall {
  sessionId: string
  at: string
  /** true for the seeded sample rows. */
  sample?: boolean
}

export function loadCalls(): LoggedCall[] {
  return storedList<LoggedCall>(KEYS.calls) ?? sampleCalls()
}

export function logCall(sessionId: string, call: AiCall): void {
  const calls = [{ ...call, sessionId, at: new Date().toISOString() }, ...loadCalls()].slice(0, 200)
  write(KEYS.calls, calls)
}

export function loadLang(): Lang | null {
  const v = read<string | null>(KEYS.lang, null)
  return v === 'en' || v === 'es' ? v : null
}

export function saveLang(lang: Lang): void {
  write(KEYS.lang, lang)
}

export function resetDemo(): void {
  try {
    window.localStorage.removeItem(KEYS.partners)
    window.localStorage.removeItem(KEYS.referrals)
    window.localStorage.removeItem(KEYS.calls)
  } catch {
    /* nothing stored */
  }
  window.dispatchEvent(new CustomEvent('navigator-store', { detail: 'reset' }))
}

export function todayIso(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function newReferralCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)]
  return `CW-${s.slice(0, 3)}-${s.slice(3)}`
}

export function newSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
