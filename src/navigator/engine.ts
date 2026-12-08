import { EDUCATION_LABELS, LANG_NAMES, money } from './i18n'
import { EDUCATION_RANK, LAST_JOBS, LIVING_WAGE, OCCUPATIONS, PROGRAMS, SKILLS, ZIP_REGIONS } from './data'
import type {
  Barrier,
  BridgeStep,
  CareerItem,
  GoalPath,
  Education,
  Household,
  Lang,
  LastJob,
  LivingWageRow,
  Occupation,
  Partner,
  Plan,
  Profile,
  Program,
  Region,
  SkillId,
  SupportItem,
  TrainingItem,
} from './types'

/**
 * The deterministic engine. No AI is involved anywhere in this file: the same
 * answers always produce the same plan, and it costs zero tokens.
 *
 * Every function is written the way the SQL reads. Each one takes its tables as
 * arguments, filters (WHERE), joins, scores and orders (ORDER BY ... LIMIT).
 * In production these run inside PostgreSQL as SQL functions
 * (navigator_support, navigator_career_steps, navigator_training, and
 * navigator_plan, which calls the three), called with one rpc() from the API.
 * The SQL equivalent is written above each function.
 */

export const SUPPORT_PER_BARRIER = 2
export const CAREER_LIMIT = 3
export const TRAINING_LIMIT = 3

export function emptyProfile(): Profile {
  return {
    goal: null,
    targetOccupation: null,
    targetCluster: null,
    targetText: null,
    targetAnswered: false,
    barriers: [],
    barriersAnswered: false,
    education: null,
    lastJob: null,
    lastJobText: null,
    zip: null,
    zipSkipped: false,
    household: null,
    mentionsChildren: false,
    childcareAsk: null,
  }
}

/** True while "you mentioned children: add childcare?" is waiting for the person's answer. */
export function childcareSuggested(p: Profile): boolean {
  return p.mentionsChildren && p.childcareAsk === null && !p.barriers.includes('childcare')
}

/** True when the person named a job or a field. */
export function hasTarget(p: Profile): boolean {
  return p.targetOccupation !== null || p.targetCluster !== null || p.targetText !== null
}

/** SELECT region FROM zip_regions WHERE zip = $1 */
export function regionForZip(zip: string | null): Region | null {
  if (!zip) return null
  return ZIP_REGIONS[zip] ?? null
}

export function isMecklenburgZip(zip: string): boolean {
  return /^\d{5}$/.test(zip) && zip in ZIP_REGIONS
}

/** SELECT sample_hourly FROM living_wage WHERE household = $1 */
export function livingWageFor(household: Household | null, table: LivingWageRow[] = LIVING_WAGE): number {
  const row = table.find((r) => r.household === (household ?? 'just_me'))
  return row?.sampleHourly ?? table[0].sampleHourly
}

/**
 * Stabilize first: partners for each need, in the order the person chose them.
 *
 *   SELECT p.* FROM service_matrix p
 *   WHERE p.service = ANY($barriers)
 *     AND (p.regions = 'county' OR $region = ANY(p.regions))
 *   ORDER BY array_position($barriers, p.service),
 *            ($lang = ANY(p.languages)) DESC,   -- partners that speak the person's language first;
 *                                               -- the rest still show, flagged, so Spanish gets the same reach
 *            (p.regions <> 'county') DESC,      -- a local partner before a county-wide one
 *            p.last_verified DESC
 *   -- then at most SUPPORT_PER_BARRIER rows per service (row_number() OVER (PARTITION BY service))
 */
export function supportFor(
  barriers: Barrier[],
  region: Region | null,
  lang: Lang,
  partners: Partner[],
): { rows: Partner[]; gaps: Barrier[] } {
  const rows: Partner[] = []
  const gaps: Barrier[] = []
  for (const barrier of barriers) {
    const matches = partners
      .filter((p) => p.service === barrier)
      .filter((p) => p.regions === 'county' || (region !== null && p.regions.includes(region)))
      .sort((a, b) => {
        const langA = a.languages.includes(lang) ? 1 : 0
        const langB = b.languages.includes(lang) ? 1 : 0
        if (langA !== langB) return langB - langA
        const localA = a.regions === 'county' ? 0 : 1
        const localB = b.regions === 'county' ? 0 : 1
        if (localA !== localB) return localB - localA
        return b.lastVerified.localeCompare(a.lastVerified)
      })
      .slice(0, SUPPORT_PER_BARRIER)
    if (matches.length === 0) gaps.push(barrier)
    rows.push(...matches)
  }
  return { rows, gaps }
}

/** The skills a person brings: SELECT skill, level FROM last_job_skills WHERE job = $1 */
export function skillsFromLastJob(lastJob: LastJob | null): Partial<Record<SkillId, number>> {
  const row = LAST_JOBS.find((j) => j.id === (lastJob ?? 'none'))
  return row?.skills ?? {}
}

/**
 * Weighted skill overlap: how much of what the job asks for the person already has.
 *
 *   SELECT sum(least(coalesce(ps.level, 0), os.weight))::numeric / sum(os.weight)
 *   FROM occupation_skills os
 *   LEFT JOIN person_skills ps USING (skill)
 *   WHERE os.occupation_id = $1
 */
export function skillOverlap(
  person: Partial<Record<SkillId, number>>,
  occupation: Occupation,
): { pct: number; have: SkillId[]; missing: SkillId[] } {
  let asked = 0
  let met = 0
  const have: SkillId[] = []
  const missing: { skill: SkillId; weight: number }[] = []
  for (const [skill, weight] of Object.entries(occupation.skills) as [SkillId, number][]) {
    const level = person[skill] ?? 0
    asked += weight
    met += Math.min(level, weight)
    if (level > 0 && level >= weight - 1) have.push(skill)
    else missing.push({ skill, weight })
  }
  missing.sort((a, b) => b.weight - a.weight)
  return { pct: asked === 0 ? 0 : Math.round((met / asked) * 100), have, missing: missing.map((m) => m.skill) }
}

/** Does any program grant the credential this occupation asks for? */
function credentialRoute(occupation: Occupation, programs: Program[]): Program | undefined {
  return programs.find(
    (p) =>
      p.leadsTo.includes(occupation.id) &&
      p.grants !== null &&
      EDUCATION_RANK[p.grants] >= EDUCATION_RANK[occupation.educationMin],
  )
}

/**
 * Career steps: the jobs that use what the person already knows.
 *
 *   SELECT o.*, overlap, o.sample_median_wage - $living_wage AS wage_gap
 *   FROM occupations o
 *   CROSS JOIN LATERAL navigator_overlap($person_skills, o.id) AS overlap
 *   WHERE education_rank($education) >= education_rank(o.education_min)
 *      OR EXISTS (SELECT 1 FROM programs p WHERE o.id = ANY(p.leads_to)
 *                 AND education_rank(p.grants) >= education_rank(o.education_min))
 *   ORDER BY overlap * (0.7 + 0.1 * o.demand) + (o.sample_median_wage >= $living_wage)::int * 0.1
 *            + (CASE WHEN $goal = 'better_job' THEN o.sample_median_wage / 100 ELSE 0 END) DESC
 *   LIMIT CAREER_LIMIT
 */
type CareerRow = Omit<CareerItem, 'why' | 'next'>
type ScoredRow = CareerRow & { score: number }

/** One occupation scored against the person. `route` false = no credential and no program here grants it. */
function careerRow(profile: Profile, livingWage: number, o: Occupation, programs: Program[]): ScoredRow & { route: boolean } {
  const person = skillsFromLastJob(profile.lastJob)
  const edu: Education = profile.education ?? 'none'
  const meetsEducation = EDUCATION_RANK[edu] >= EDUCATION_RANK[o.educationMin]
  const route = meetsEducation || credentialRoute(o, programs) !== undefined
  const overlap = skillOverlap(person, o)
  const score =
    (overlap.pct / 100) * (0.7 + 0.1 * o.demand) +
    (o.sampleMedianWage >= livingWage ? 0.1 : 0) +
    (profile.goal === 'better_job' ? o.sampleMedianWage / 100 : 0)
  return {
    kind: 'career' as const,
    id: o.id,
    occupation: o,
    livingWage,
    wageGap: Math.round((o.sampleMedianWage - livingWage) * 100) / 100,
    overlapPct: overlap.pct,
    haveSkills: overlap.have,
    missingSkills: overlap.missing,
    needsCredential: !meetsEducation,
    score,
    route,
  }
}

function unscored(row: ScoredRow & { route?: boolean }): CareerRow {
  const rest: Partial<ScoredRow & { route?: boolean }> = { ...row }
  delete rest.score
  delete rest.route
  return rest as CareerRow
}

/**
 * `sooner` is set when the person named a goal: the goal itself is answered by
 * goalPathFor, so this list leaves it out (`exclude`) and puts the jobs whose
 * schooling the person already has first (ORDER BY needs_credential, score DESC).
 */
export function careerStepsFor(
  profile: Profile,
  livingWage: number,
  occupations: Occupation[],
  programs: Program[],
  opts: { exclude?: string; sooner?: boolean } = {},
): CareerRow[] {
  return occupations
    .filter((o) => o.id !== opts.exclude)
    .map((o) => careerRow(profile, livingWage, o, programs))
    .filter((row) => row.route)
    .sort(
      (a, b) =>
        (opts.sooner ? Number(a.needsCredential) - Number(b.needsCredential) : 0) || b.score - a.score || a.id.localeCompare(b.id),
    )
    .slice(0, CAREER_LIMIT)
    .map(unscored)
}

export const BRIDGE_TRAINING_LIMIT = 2
/** An entry role must share at least this much of what the goal job asks for. */
export const ENTRY_SHARE_MIN = 0.4

/** How much of what `target` asks for the job `o` also uses (0..1), and which skills. */
function sharedWith(o: Occupation, target: Occupation): { share: number; skills: SkillId[] } {
  let asked = 0
  let met = 0
  const skills: SkillId[] = []
  for (const [skill, weight] of Object.entries(target.skills) as [SkillId, number][]) {
    asked += weight
    const w = o.skills[skill] ?? 0
    if (w > 0) skills.push(skill)
    met += Math.min(w, weight)
  }
  return { share: asked === 0 ? 0 : met / asked, skills }
}

/**
 * The stated goal, answered first, with the honest steps from where the person is now.
 *
 *   -- the job they named, or the best-scoring job in the field they named
 *   SELECT o.* FROM occupations o
 *   WHERE o.id = $target_occupation OR ($target_occupation IS NULL AND o.cluster_id = $target_cluster)
 *   ORDER BY (o.id = $target_occupation) DESC, score DESC LIMIT 1
 *   -- bridge: programs that lead to it and close a gap or grant its credential (starter before credential),
 *   -- then one entry role the person's schooling already allows that shares the most skills with it
 *
 * Returns null when no job or field was named: the plan is then unchanged.
 */
export function goalPathFor(
  profile: Profile,
  livingWage: number,
  occupations: Occupation[],
  programs: Program[],
  lang: Lang,
): (Omit<GoalPath, 'target'> & { target: CareerRow | null }) | null {
  if (!hasTarget(profile)) return null
  const named = profile.targetOccupation ? occupations.find((o) => o.id === profile.targetOccupation) : undefined
  const inCluster = profile.targetCluster ? occupations.filter((o) => o.clusterId === profile.targetCluster) : []
  const scored = (named ? [named] : inCluster)
    .map((o) => careerRow(profile, livingWage, o, programs))
    .sort((a, b) => Number(b.route) - Number(a.route) || b.score - a.score || a.id.localeCompare(b.id))
  const top = scored[0]
  const status: GoalPath['status'] = named ? 'occupation' : !top ? 'unknown' : profile.targetText ? 'nearest' : 'cluster'
  const base = { status, cluster: named?.clusterId ?? profile.targetCluster, statedText: named ? null : profile.targetText }
  if (!top) return { ...base, target: null, steps: [{ kind: 'coach' }] }

  const steps: BridgeStep[] = [{ kind: 'now', lastJob: profile.lastJob ?? 'none', carried: top.haveSkills }]
  const leads = programs
    .filter((p) => p.leadsTo.includes(top.id))
    .map((p) => ({
      program: p,
      closes: top.missingSkills.filter((sk) => p.teaches.includes(sk)),
      grants: top.needsCredential && p.grants !== null && EDUCATION_RANK[p.grants] >= EDUCATION_RANK[top.occupation.educationMin],
    }))
    .filter((x) => x.closes.length > 0 || x.grants)
    // A short starter before the credential program; then the one that closes more.
    .sort((a, b) => Number(a.grants) - Number(b.grants) || b.closes.length - a.closes.length || a.program.id.localeCompare(b.program.id))
  const starters = leads.filter((x) => !x.grants).slice(0, 1)
  const granting = leads.filter((x) => x.grants).slice(0, 1)
  for (const x of [...starters, ...granting].slice(0, BRIDGE_TRAINING_LIMIT)) {
    steps.push({ kind: 'training', program: x.program, closes: x.closes, langMatch: x.program.languages.includes(lang) })
    if (x.grants) steps.push({ kind: 'credential', education: top.occupation.educationMin, program: x.program })
  }
  if (top.needsCredential && granting.length === 0) steps.push({ kind: 'coach' })

  if (top.needsCredential || top.overlapPct < 50) {
    const edu: Education = profile.education ?? 'none'
    const person = skillsFromLastJob(profile.lastJob)
    const entry = occupations
      .filter((o) => o.id !== top.id && EDUCATION_RANK[edu] >= EDUCATION_RANK[o.educationMin])
      .map((o) => ({ o, ...sharedWith(o, top.occupation), overlapPct: skillOverlap(person, o).pct }))
      .filter((x) => x.share >= ENTRY_SHARE_MIN)
      .sort((a, b) => b.share - a.share || b.overlapPct - a.overlapPct || a.o.id.localeCompare(b.o.id))[0]
    if (entry) steps.push({ kind: 'entry', occupation: entry.o, shared: entry.skills, overlapPct: entry.overlapPct })
  }
  return { ...base, target: unscored(top), steps }
}

/**
 * Training: programs that close the biggest gaps for the chosen career steps.
 *
 *   SELECT p.*, array_agg(DISTINCT s) AS closes, array_agg(DISTINCT c.id) AS for_occupations
 *   FROM programs p
 *   JOIN career_steps c ON c.id = ANY(p.leads_to)
 *   LEFT JOIN unnest(c.missing_skills) s ON s = ANY(p.teaches)
 *   GROUP BY p.id
 *   HAVING count(s) > 0 OR bool_or(c.needs_credential AND p.grants IS NOT NULL)
 *   ORDER BY ($target = ANY(p.leads_to)) DESC,   -- only when a goal was named: its programs first
 *            ($lang = ANY(p.languages)) DESC, bool_or(c.needs_credential) DESC, count(s) DESC, p.weeks
 *   LIMIT TRAINING_LIMIT
 */
export function trainingFor(
  careers: Omit<CareerItem, 'why' | 'next'>[],
  lang: Lang,
  programs: Program[],
  targetId?: string,
): Omit<TrainingItem, 'why' | 'next'>[] {
  const rows = programs
    .map((p) => {
      const closes = new Set<SkillId>()
      const forOccupations: string[] = []
      let grantsNeeded = false
      for (const c of careers) {
        if (!p.leadsTo.includes(c.id)) continue
        const closing = c.missingSkills.filter((s) => p.teaches.includes(s))
        const credential =
          c.needsCredential && p.grants !== null && EDUCATION_RANK[p.grants] >= EDUCATION_RANK[c.occupation.educationMin]
        if (closing.length === 0 && !credential) continue
        closing.forEach((s) => closes.add(s))
        forOccupations.push(c.id)
        grantsNeeded ||= credential
      }
      if (forOccupations.length === 0) return null
      const forTarget = targetId !== undefined && forOccupations.includes(targetId)
      return { program: p, closes: [...closes], forOccupations, grantsNeeded, forTarget, langMatch: p.languages.includes(lang) }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort(
      (a, b) =>
        Number(b.forTarget) - Number(a.forTarget) ||
        Number(b.langMatch) - Number(a.langMatch) ||
        Number(b.grantsNeeded) - Number(a.grantsNeeded) ||
        b.closes.length - a.closes.length ||
        a.program.weeks - b.program.weeks,
    )
    .slice(0, TRAINING_LIMIT)
  return rows.map((r) => ({
    kind: 'training' as const,
    id: r.program.id,
    program: r.program,
    closes: r.closes,
    forOccupations: r.forOccupations,
  }))
}

// ─── Template wording (used when the AI is off, and as the fallback for any record it gets wrong) ───

function list(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join('')
  const and = lang === 'es' ? ' y ' : ' and '
  return `${items.slice(0, -1).join(', ')}${and}${items[items.length - 1]}`
}

const NEED_PHRASE: Record<Barrier, Record<Lang, string>> = {
  childcare: { en: 'childcare', es: 'el cuidado de niños' },
  transportation: { en: 'transportation', es: 'el transporte' },
  housing: { en: 'rent or housing', es: 'la renta o la vivienda' },
  utilities: { en: 'utility bills', es: 'las facturas de luz, agua o gas' },
}

export function supportWhy(p: Partner, region: Region | null, lang: Lang): string {
  const need = NEED_PHRASE[p.service][lang]
  const where =
    p.regions === 'county'
      ? lang === 'es' ? 'atiende a todo el condado' : 'serves all of Mecklenburg County'
      : region
        ? lang === 'es' ? 'atiende su zona' : 'serves your part of the county'
        : lang === 'es' ? 'atiende parte del condado' : 'serves part of the county'
  const langs = list(p.languages.map((l) => LANG_NAMES[l][lang]), lang)
  if (!p.languages.includes(lang)) {
    return lang === 'es'
      ? `Pidió ayuda con ${need}. Esta organización ${where}. Su registro indica servicio solo en ${langs.toLowerCase()}.`
      : `You asked for help with ${need}. This partner ${where}. Its record lists service in ${langs} only.`
  }
  return lang === 'es'
    ? `Pidió ayuda con ${need}. Esta organización ${where} y ofrece servicio en ${langs.toLowerCase()}.`
    : `You asked for help with ${need}. This partner ${where} and helps people in ${langs}.`
}

export function supportNext(p: Partner, lang: Lang): string {
  return lang === 'es'
    ? `Llame al ${p.phone} (${p.hours.es}). Diga que viene del Navegador de Empleo.`
    : `Call ${p.phone} (${p.hours.en}). Say the Workforce Navigator sent you.`
}

export function careerWhy(c: Omit<CareerItem, 'why' | 'next'>, lang: Lang): string {
  const have = c.haveSkills.slice(0, 3).map((s) => SKILLS[s][lang].toLowerCase())
  const wage = money(c.occupation.sampleMedianWage, lang)
  if (lang === 'es') {
    const uses = have.length ? `Usa lo que ya sabe: ${list(have, lang)}.` : 'Es un buen punto de partida.'
    const pay = c.wageGap >= 0 ? `Paga ${wage}/hora, por encima del salario digno de muestra.` : `Paga ${wage}/hora.`
    return `${uses} ${pay}`
  }
  const uses = have.length ? `It uses what you already know: ${list(have, lang)}.` : 'It is a good place to start.'
  const pay = c.wageGap >= 0 ? `It pays ${wage}/hr, above the sample living wage.` : `It pays ${wage}/hr.`
  return `${uses} ${pay}`
}

export function careerNext(c: Omit<CareerItem, 'why' | 'next'>, lang: Lang): string {
  if (c.needsCredential) {
    const edu = EDUCATION_LABELS[c.occupation.educationMin][lang].toLowerCase()
    return lang === 'es'
      ? `Este empleo pide ${edu}. Vea el programa de capacitación de abajo que lo otorga.`
      : `This job asks for ${edu}. See the training below that gets you there.`
  }
  const build = c.missingSkills.slice(0, 2).map((s) => SKILLS[s][lang].toLowerCase())
  if (build.length === 0) {
    return lang === 'es'
      ? 'Ya tiene lo que pide. Un asesor de empleo puede ayudarle con su currículum y a postularse.'
      : 'You already have what it asks for. A career coach can help with your resume and applications.'
  }
  return lang === 'es'
    ? `Desarrolle estas habilidades: ${list(build, lang)}. La capacitación de abajo le ayuda.`
    : `Build these skills: ${list(build, lang)}. The training below helps.`
}

/** Why the goal job is in the plan: because the person named it, said first; then what carries over and the pay. */
export function targetWhy(c: Omit<CareerItem, 'why' | 'next'>, status: GoalPath['status'], lang: Lang): string {
  const have = c.haveSkills.slice(0, 3).map((s) => SKILLS[s][lang].toLowerCase())
  const wage = money(c.occupation.sampleMedianWage, lang)
  const named = status === 'occupation'
  if (lang === 'es') {
    const lead = named ? 'Es el trabajo que usted nombró.' : 'Es el trabajo de esta muestra más cercano a lo que nombró.'
    const uses = have.length ? ` Ya aporta ${list(have, lang)}.` : ''
    const pay = c.wageGap >= 0 ? ` Paga ${wage}/hora, por encima del salario digno de muestra.` : ` Paga ${wage}/hora.`
    return `${lead}${uses}${pay}`
  }
  const lead = named ? 'This is the job you named.' : 'This is the closest job in this sample to what you named.'
  const uses = have.length ? ` You already bring ${list(have, lang)}.` : ''
  const pay = c.wageGap >= 0 ? ` It pays ${wage}/hr, above the sample living wage.` : ` It pays ${wage}/hr.`
  return `${lead}${uses}${pay}`
}

/** The goal job's next step. Says so plainly when no program in the table grants the credential it asks for. */
export function targetNext(c: Omit<CareerItem, 'why' | 'next'>, steps: BridgeStep[], lang: Lang): string {
  if (c.needsCredential && steps.some((st) => st.kind === 'coach')) {
    const edu = EDUCATION_LABELS[c.occupation.educationMin][lang].toLowerCase()
    return lang === 'es'
      ? `Este empleo pide ${edu}. Ningún programa de esta muestra lo otorga; un asesor de empleo puede ayudarle a planear ese paso.`
      : `This job asks for ${edu}. No program in this sample grants it; a career coach can help you plan that step.`
  }
  return careerNext(c, lang)
}

export function trainingWhy(t: Omit<TrainingItem, 'why' | 'next'>, careers: Omit<CareerItem, 'why' | 'next'>[], lang: Lang): string {
  const jobs = t.forOccupations
    .map((id) => careers.find((c) => c.id === id)?.occupation.title[lang])
    .filter((x): x is string => !!x)
  const closes = t.closes.slice(0, 3).map((s) => SKILLS[s][lang].toLowerCase())
  if (lang === 'es') {
    const teaches = closes.length ? `Enseña ${list(closes, lang)}` : 'Otorga el certificado que se pide'
    return `${teaches}, lo que pide ${list(jobs, lang)}.`
  }
  const teaches = closes.length ? `It teaches ${list(closes, lang)}` : 'It gives the certificate employers ask for'
  return `${teaches}, which ${list(jobs, lang)} ${jobs.length > 1 ? 'ask' : 'asks'} for.`
}

export function trainingNext(t: Omit<TrainingItem, 'why' | 'next'>, lang: Lang): string {
  const langOk = t.program.languages.includes(lang)
  if (lang === 'es') {
    const note = langOk ? '' : ' Se imparte en inglés.'
    return `Pida a un asesor que le inscriba en la próxima sesión y pregunte por ayuda con el costo.${note}`
  }
  return 'Ask a career coach to sign you up for the next session, and ask about help with the cost.'
}

/**
 * navigator_plan(profile, lang): the whole plan in one call.
 * Tables are passed in so the staff view's edits (partners) apply at once.
 */
export function buildPlan(
  profile: Profile,
  lang: Lang,
  tables: { partners: Partner[]; occupations?: Occupation[]; programs?: Program[]; livingWage?: LivingWageRow[] },
): Plan {
  const occupations = tables.occupations ?? OCCUPATIONS
  const programs = tables.programs ?? PROGRAMS
  const region = regionForZip(profile.zip)
  const household = profile.household ?? 'just_me'
  const livingWage = livingWageFor(household, tables.livingWage)

  const { rows, gaps } = supportFor(profile.barriers, region, lang, tables.partners)
  const support: SupportItem[] = rows.map((p) => ({
    kind: 'support',
    id: p.id,
    partner: p,
    langMatch: p.languages.includes(lang),
    why: supportWhy(p, region, lang),
    next: supportNext(p, lang),
  }))

  // The stated goal first. With no goal named this is null and everything below is the plan as it always was.
  const path = goalPathFor(profile, livingWage, occupations, programs, lang)
  const targetRow = path?.target ?? null
  const goal: GoalPath | null = path
    ? {
        ...path,
        target: targetRow
          ? { ...targetRow, why: targetWhy(targetRow, path.status, lang), next: targetNext(targetRow, path.steps, lang) }
          : null,
      }
    : null

  const careerRows = careerStepsFor(profile, livingWage, occupations, programs, path ? { exclude: targetRow?.id, sooner: true } : {})
  const career: CareerItem[] = careerRows.map((c) => ({ ...c, why: careerWhy(c, lang), next: careerNext(c, lang) }))

  const forTraining = targetRow ? [targetRow, ...careerRows] : careerRows
  const training: TrainingItem[] = trainingFor(forTraining, lang, programs, targetRow?.id).map((t) => ({
    ...t,
    why: trainingWhy(t, forTraining, lang),
    next: trainingNext(t, lang),
  }))

  return { goal, support, supportGaps: gaps, career, training, livingWage, household }
}

/** Every record ID in a plan: the only IDs an AI explanation may cite. */
export function planRecordIds(plan: Plan): string[] {
  return planItems(plan).map((i) => i.id)
}

/** Every record in a plan, in the order it is shown: support, the goal job, sooner jobs, training. */
export function planItems(plan: Plan): (SupportItem | CareerItem | TrainingItem)[] {
  return [...plan.support, ...(plan.goal?.target ? [plan.goal.target] : []), ...plan.career, ...plan.training]
}
