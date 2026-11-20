/**
 * Shared shapes for the Workforce Navigator demo. The tables in data.ts mirror
 * the PostgreSQL schema proposed for production (occupations, skills,
 * occupation_skills, living_wage, programs, providers / service_matrix).
 */

export type Lang = 'en' | 'es'

export type Goal = 'find_job' | 'better_job' | 'training' | 'not_sure'
export type Barrier = 'childcare' | 'transportation' | 'housing' | 'utilities'
export type Education = 'none' | 'hs' | 'some_college' | 'associate' | 'bachelor'
export type Household = 'just_me' | 'me_kids' | 'two_adults' | 'two_adults_kids'
export type LastJob =
  | 'retail'
  | 'warehouse'
  | 'food_service'
  | 'caregiver'
  | 'office'
  | 'driver'
  | 'construction'
  | 'call_center'
  | 'it_support'
  | 'tech'
  | 'none'

/** Career clusters in the sample occupation table. */
export type ClusterId = 'it' | 'healthcare' | 'logistics' | 'trades' | 'finance' | 'retail' | 'hospitality'

/** The person's answer on childcare after they mentioned children: null = not asked or not answered yet. */
export type ChildcareAsk = 'accepted' | 'declined'

export type Region = 'central' | 'north' | 'south' | 'east' | 'west'

export type SkillId =
  | 'customer_service'
  | 'cash_handling'
  | 'inventory'
  | 'forklift'
  | 'equipment'
  | 'safety'
  | 'scheduling'
  | 'data_entry'
  | 'computer_basics'
  | 'troubleshooting'
  | 'patient_care'
  | 'communication'
  | 'teamwork'
  | 'reliability'
  | 'physical'
  | 'math'
  | 'record_keeping'
  | 'food_safety'
  | 'driving'
  | 'problem_solving'
  | 'leadership'

/** What the person told us. `null` = not answered yet. */
export interface Profile {
  goal: Goal | null
  /** The job the person said they want, when it is a row in the occupation table (e.g. OCC-103). */
  targetOccupation: string | null
  /** The career field they named, or the nearest one to a job that is not in the table. */
  targetCluster: ClusterId | null
  /** Their own short words for a job that is not in the table. Shown back on the card; never sent to partners. */
  targetText: string | null
  /** true once the person named a job or field, or said they have none in mind. */
  targetAnswered: boolean
  /** Empty array + barriersAnswered = "none of these". */
  barriers: Barrier[]
  barriersAnswered: boolean
  education: Education | null
  lastJob: LastJob | null
  /** Free text the person typed for the last job, shown back on the card. Never sent to partners. */
  lastJobText: string | null
  zip: string | null
  /** true when the person chose not to give a ZIP. */
  zipSkipped: boolean
  household: Household | null
  /** true when the person's own words mentioned children. Drives the childcare suggestion, never the plan by itself. */
  mentionsChildren: boolean
  /** Their answer to "add childcare?". Childcare is only added to barriers when they say yes. */
  childcareAsk: ChildcareAsk | null
}

export interface Occupation {
  id: string
  title: Record<Lang, string>
  cluster: Record<Lang, string>
  clusterId: ClusterId
  /** Sample hourly median wage, USD. Not a published figure. */
  sampleMedianWage: number
  educationMin: Education
  /** 1 (low) to 3 (high), sample. */
  demand: 1 | 2 | 3
  /** occupation_skills: skill -> weight 1..5 */
  skills: Partial<Record<SkillId, number>>
}

export interface LivingWageRow {
  household: Household
  /** Sample hourly living wage per working adult, Mecklenburg County. Not the published figure. */
  sampleHourly: number
}

export interface Program {
  id: string
  title: Record<Lang, string>
  provider: Record<Lang, string>
  teaches: SkillId[]
  /** Credential that satisfies an occupation's education minimum, if any. */
  grants: Education | null
  leadsTo: string[]
  weeks: number
  cost: 'free' | 'low' | 'moderate'
  schedule: 'day' | 'evening' | 'weekend' | 'online'
  languages: Lang[]
}

export interface Partner {
  id: string
  name: string
  service: Barrier
  /** 'county' = serves every Mecklenburg ZIP. */
  regions: Region[] | 'county'
  languages: Lang[]
  hours: Record<Lang, string>
  phone: string
  eligibility: Record<Lang, string>
  lastVerified: string
  steward: string
}

export interface LastJobRow {
  id: LastJob
  label: Record<Lang, string>
  /** The skills a person usually brings from this job, with level 1..5. */
  skills: Partial<Record<SkillId, number>>
}

// ─── Plan output ───

export interface SupportItem {
  kind: 'support'
  id: string
  partner: Partner
  /** false when the partner does not list the person's language. Shown, flagged, after the ones that do. */
  langMatch: boolean
  why: string
  next: string
}

export interface CareerItem {
  kind: 'career'
  id: string
  occupation: Occupation
  livingWage: number
  wageGap: number
  overlapPct: number
  haveSkills: SkillId[]
  missingSkills: SkillId[]
  needsCredential: boolean
  why: string
  next: string
}

export interface TrainingItem {
  kind: 'training'
  id: string
  program: Program
  closes: SkillId[]
  forOccupations: string[]
  why: string
  next: string
}

export type PlanItem = SupportItem | CareerItem | TrainingItem

/** One honest step between where the person is now and the job they named. */
export type BridgeStep =
  | { kind: 'now'; lastJob: LastJob; carried: SkillId[] }
  | { kind: 'training'; program: Program; closes: SkillId[]; langMatch: boolean }
  | { kind: 'credential'; education: Education; program: Program }
  | { kind: 'entry'; occupation: Occupation; shared: SkillId[]; overlapPct: number }
  | { kind: 'coach' }

/**
 * The stated goal, answered first.
 *  - occupation: the job they named is a row in the table.
 *  - cluster: they named a field; `target` is the closest job in it.
 *  - nearest: the job they named is not in the table; `target` is the closest job in the nearest field.
 *  - unknown: not in the table and no field is close. No target; a person can help.
 */
export interface GoalPath {
  status: 'occupation' | 'cluster' | 'nearest' | 'unknown'
  cluster: ClusterId | null
  /** The person's words, when the job is not in the table. */
  statedText: string | null
  target: CareerItem | null
  steps: BridgeStep[]
}

export interface Plan {
  /** null when no job or field was named: the plan is then exactly the skill-overlap plan. */
  goal: GoalPath | null
  support: SupportItem[]
  /** Barriers with no partner serving this ZIP. */
  supportGaps: Barrier[]
  /** With a goal: jobs the person could start sooner, by skill overlap. Without one: the career steps. */
  career: CareerItem[]
  training: TrainingItem[]
  livingWage: number
  household: Household
}

// ─── Cost log ───

export interface AiCall {
  step: 'parse' | 'explain'
  /** 'model' = Claude answered; 'rules' = deterministic fallback. */
  path: 'model' | 'rules'
  model: string | null
  inputTokens: number
  outputTokens: number
  costUsd: number
  /** Why the rules were used, when they were. */
  reason?: 'no_key' | 'error' | 'crisis' | 'invalid' | 'refusal' | 'offline' | 'empty'
}

export interface Referral {
  code: string
  createdAt: string
  lang: Lang
  partnerId: string
  partnerName: string
  shared: { label: string; value: string }[]
  contact: string | null
  status: 'new' | 'contacted'
  /** The needs in category form, so the queue reads the same in either language. */
  needs?: Barrier[]
  /** true for the seeded sample rows the operations view opens with. */
  sample?: boolean
}
