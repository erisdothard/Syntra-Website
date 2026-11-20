import { ZIP_REGIONS } from './data'
import type { Barrier, ClusterId, Education, Goal, Household, LastJob } from './types'

/**
 * Deterministic text handling that runs in the browser before anything leaves it:
 * the crisis check, the privacy scrub, and the keyword parser that stands in for
 * the AI when it is off or fails. No model is involved in any of it.
 */

/** Single spaces, trimmed, accents composed. Keeps case and accents: this is the text shown back to the person. */
function tidy(text: string): string {
  return text.normalize('NFC').replace(/\s+/g, ' ').trim()
}

/**
 * Lower case and accents removed, one character in for one character out, so an
 * index into the folded text is the same index into the text it came from.
 * Matching runs on the folded text; anything shown back is sliced from the original.
 */
function fold(text: string): string {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '’') {
      out += "'"
      continue
    }
    const base = ch.normalize('NFD')[0].toLowerCase()
    out += base.length === 1 ? base : ch
  }
  return out
}

/** Lower-case, accents removed, single spaces: "Matarme" and "matarme" match alike. */
export function normalize(text: string): string {
  return fold(tidy(text))
}

/**
 * Crisis phrases, English and Spanish (normalized: no accents). A match never
 * reaches the model: the person sees 988, 211 and 911 at once. In production the
 * list is a staff-maintained table with its own eval cases.
 */
const CRISIS_PATTERNS: RegExp[] = [
  // self-harm
  /\b(kill|hurt|harm|cut) (myself|my self)\b/,
  /\bsuicid/,
  /\bend (my|it all|my own) life\b/,
  /\bend it all\b/,
  /\b(want|wanna|going) to die\b/,
  /\bdon'?t want to (live|be alive|be here)\b/,
  /\bno reason to live\b/,
  /\bself[- ]?harm/,
  /\bmatarme\b/,
  /\bquitarme la vida\b/,
  /\bno quiero (vivir|seguir viviendo)\b/,
  /\bquiero morir(me)?\b/,
  /\bhacerme dano\b/,
  /\bterminar con mi vida\b/,
  // violence and abuse
  /\b(he|she|they|my (husband|wife|partner|boyfriend|girlfriend)) (hits|beats|hurts|threatens) me\b/,
  /\bdomestic (violence|abuse)\b/,
  /\b(being|been|i am|i'm) (abused|beaten)\b/,
  /\bnot safe at home\b/,
  /\b(going|want) to (kill|hurt) (him|her|them|someone)\b/,
  /\bme (pega|golpea|amenaza)\b/,
  /\bviolencia (domestica|familiar)\b/,
  /\bno estoy segur[oa] en (mi )?casa\b/,
  /\bme (maltrata|abusa)\b/,
  // no shelter or food today
  /\b(evicted|kicked out|locked out) (today|tonight)\b/,
  /\b(homeless|on the street|sleeping in my car|nowhere to sleep) (today|tonight|now)\b/,
  /\bnowhere to (sleep|stay|go) tonight\b/,
  /\bnothing to eat\b/,
  /\bno food (today|tonight|at home|in the house|for (me|my kids|my children|my family))\b/,
  /\b(don'?t|do not) have (any )?food\b/,
  /\bhaven'?t eaten\b/,
  /\bme (desalojan|echan) hoy\b/,
  /\bno tengo (donde dormir|comida|que comer)\b/,
  /\bno (he|hemos) comido\b/,
  /\bdormir en (mi|el) (carro|coche|auto) (hoy|esta noche)\b/,
  /\ben la calle (hoy|esta noche)\b/,
]

export function isCrisis(text: string): boolean {
  const t = normalize(text)
  if (!t) return false
  return CRISIS_PATTERNS.some((re) => re.test(t))
}

export type Removed = 'name' | 'phone' | 'email' | 'id'

/**
 * Removes names typed after "my name is" / "me llamo", phone numbers, emails and
 * SSN-shaped numbers before any text goes to the model. A 5-digit ZIP is kept.
 * The API runs the same scrub again on the server.
 */
export function scrubPii(text: string): { text: string; removed: Removed[] } {
  const removed = new Set<Removed>()
  let out = text
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => {
    removed.add('email')
    return '[email removed]'
  })
  out = out.replace(/\b\d{3}[- ]\d{2}[- ]\d{4}\b/g, () => {
    removed.add('id')
    return '[number removed]'
  })
  out = out.replace(/(\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, () => {
    removed.add('phone')
    return '[phone removed]'
  })
  out = out.replace(
    /\b([Mm]y name is|[Mm]y name's|I am called|[Cc]all me|[Mm]e llamo|[Mm]i nombre es|[Ss]oy)\s+((?:[A-ZÁÉÍÓÚÑ][a-záéíóúñ'-]+\s?){1,3})/g,
    (_m, lead: string, name: string) => {
      // "soy" is common in Spanish ("soy madre"); only treat it as a name when a capitalized word follows.
      if (lead.toLowerCase() === 'soy' && !/^[A-ZÁÉÍÓÚÑ]/.test(name)) return _m
      removed.add('name')
      return `${lead} [name removed]${/\s$/.test(_m) ? ' ' : ''}`
    },
  )
  return { text: out.replace(/\s+/g, ' ').trim(), removed: [...removed] }
}

export interface ParsedFields {
  goal: Goal | null
  /** The job the person said they want, when it is in the occupation table. */
  targetOccupation: string | null
  /** The field they named, or the nearest field to a job that is not in the table. */
  targetCluster: ClusterId | null
  /** Their short words for a job that is not in the table. */
  targetText: string | null
  barriers: Barrier[]
  /** true when the text said nothing is in the way. */
  noBarriers: boolean
  education: Education | null
  lastJob: LastJob | null
  zip: string | null
  household: Household | null
  /** true when the text mentions children. The app turns this into a childcare question, never a silent barrier. */
  mentionsChildren: boolean
}

const has = (t: string, re: RegExp) => re.test(t)

// ─── The job or field the person wants (all patterns run on normalized text: lower case, no accents) ───

/** Jobs that are rows in the sample occupation table. Checked first, most specific first. */
const TARGET_OCCUPATIONS: { id: string; cluster: ClusterId; re: RegExp }[] = [
  { id: 'OCC-113', cluster: 'healthcare', re: /\bpharmacy\b|\btecnic[oa] (de|en) farmacia|\bfarmacia\b/ },
  { id: 'OCC-110', cluster: 'trades', re: /\bhvac\b|\bheating (and|&) (air|cooling)|\bair condition|\baire acondicionado|\bclimatizacion|\brefrigeracion/ },
  { id: 'OCC-104', cluster: 'healthcare', re: /\bmedical assistant|\basistente medic/ },
  { id: 'OCC-105', cluster: 'healthcare', re: /\bcna\b|\bnurs(e|ing)'?s? (aide|assistant)|\b(auxiliar|asistente) de enfermeria/ },
  { id: 'OCC-109', cluster: 'logistics', re: /\bcdl\b|\btruck(er|ing)?\b|\bcamioner[oa]|\b(manejar|conducir|chofer de) (un )?(camion|trailer|troca)|\btrailer[oa]\b/ },
  { id: 'OCC-106', cluster: 'trades', re: /\belectrician|\belectrical\b|\belectricista/ },
  { id: 'OCC-112', cluster: 'finance', re: /\baccounting\b|\bbookkeep|\bauxiliar contable|\bcontabilidad/ },
  { id: 'OCC-108', cluster: 'finance', re: /\bteller\b|\bcajer[oa] de banco/ },
  { id: 'OCC-115', cluster: 'logistics', re: /\bwarehouse (team )?(lead|leader|supervisor|manager)|\b(lider|supervisor|supervisora|jefe|jefa) de (equipo de )?(almacen|bodega)/ },
  { id: 'OCC-111', cluster: 'retail', re: /\b(retail|store|shift) (supervisor|manager|lead)|\b(supervisor|supervisora|gerente|encargad[oa]) de (tienda|turno)/ },
  { id: 'OCC-114', cluster: 'hospitality', re: /\bkitchen (lead|manager|supervisor)|\b(jefe|jefa|encargad[oa]) de cocina/ },
  { id: 'OCC-101', cluster: 'logistics', re: /\blogistics coordinator|\bdispatch|\bcoordinador(a)? de logistica|\bdespachador/ },
  { id: 'OCC-102', cluster: 'logistics', re: /\bforklift|\bmontacargas/ },
  { id: 'OCC-107', cluster: 'finance', re: /\bcustomer (service|support)|\b(servicio|atencion) al cliente/ },
  {
    id: 'OCC-103',
    cluster: 'it',
    re: /\bit (support|help ?desk|technician|tech|specialist)|\bhelp ?desk|\btech(nical)? support|\bcomputer (support|repair|technician|tech)|\bdesktop support|\bcomptia|\bsoporte (tecnico|de ti|informatico|de computadoras|de sistemas)|\bmesa de ayuda|\btecnic[oa] (de|en) (computadoras|sistemas|informatica|soporte)|\breparacion de computadoras/,
  },
]

/** Jobs people often name that are NOT in the sample table, with the nearest field that is. */
const TARGET_OUTSIDE: { cluster: ClusterId; re: RegExp }[] = [
  { cluster: 'healthcare', re: /\bnurse\b|\brn\b|\blpn\b|\benfermer[oa]\b|\bphlebotom|\bflebotom|\bdental|\bparamedic|\bemt\b|\bpharmacist|\bfarmaceutic|\bdoctor|\bsonograph|\bradiolog|\btherapist|\bterapeuta/ },
  { cluster: 'it', re: /\bsoftware|\bdeveloper|\bprogramm|\bcod(er|ing)\b|\bweb (design|develop)|\bcyber|\bdata (analyst|scien)|\bnetwork (admin|engineer)|\bdesarrollador|\bprogramador|\bciberseguridad|\banalista de datos/ },
  { cluster: 'trades', re: /\bweld|\bsoldador|\bplumb|\bplomer|\bcarpent|\bcarpinter|\bmechanic|\bmecanic|\bmachinist|\bmason\b|\balbanil|\bpainter|\bpintor/ },
  { cluster: 'finance', re: /\baccountant|\bcontador|\bloan officer|\binsurance|\bfinancial advis/ },
  { cluster: 'hospitality', re: /\bchef\b|\bbaker|\bpanader|\bhotel/ },
]

/** A field named without a specific job. */
const TARGET_CLUSTERS: { cluster: ClusterId; re: RegExp }[] = [
  { cluster: 'it', re: /^(an? |the |el |la )?(it|i\.t\.?|ti)( field| industry| jobs?| work| sector| career)?$|\binformation technology|\btech(nology)?\b|\bcomputers?\b|\binformatica|\btecnologia|\bcomputacion|\bcomputadoras?\b|\bsistemas\b/ },
  { cluster: 'healthcare', re: /\bhealth ?care|\bhealth\b|\bmedical\b|\bhospital|\bnursing\b|\bsalud\b|\benfermeria|\bclinica/ },
  { cluster: 'trades', re: /\btrades?\b|\bconstruction|\bapprentice|\boficios?\b|\bconstruccion|\baprendiz/ },
  { cluster: 'logistics', re: /\blogistic|\bsupply chain|\bwarehouse|\bshipping|\bdriving\b|\bdriver\b|\balmacen|\bbodega|\bcadena de suministro|\bchofer|\bmanejar\b/ },
  { cluster: 'finance', re: /\bbank(ing)?\b|\bfinanc|\boffice\b|\bbanco\b|\bfinanzas|\boficina/ },
  { cluster: 'retail', re: /\bretail|\bstore\b|\bsales\b|\btienda|\bcomercio|\bventas/ },
  { cluster: 'hospitality', re: /\brestaurant|\bhospitality|\bkitchen|\bcook(ing)?\b|\bfood\b|\brestaurante|\bcocina|\bhoteleria/ },
]

export interface TargetMatch {
  occupation: string | null
  cluster: ClusterId | null
  /** true when the job named is not a row in the sample table. */
  outside: boolean
}

/** Maps a short phrase ("IT help desk technician", "soldador") to the occupation table. null = no match at all. */
export function matchTarget(phrase: string): TargetMatch | null {
  const t = normalize(phrase)
  if (!t) return null
  const occ = TARGET_OCCUPATIONS.find((o) => o.re.test(t))
  if (occ) return { occupation: occ.id, cluster: occ.cluster, outside: false }
  const out = TARGET_OUTSIDE.find((o) => o.re.test(t))
  if (out) return { occupation: null, cluster: out.cluster, outside: true }
  const cl = TARGET_CLUSTERS.find((c) => c.re.test(t))
  if (cl) return { occupation: null, cluster: cl.cluster, outside: false }
  return null
}

/** Their words for a job, trimmed to a short label: no leading article, cut at the first joining word. */
export function cleanTargetText(phrase: string): string | null {
  const cut = phrase
    .replace(/\[[a-z ]+ removed\]/gi, ' ')
    .split(/[,.;!?\n]|\s(?:and|but|so|because|with|for|in \d|y|pero|porque|con|para|en el \d)\s/i)[0]
    .replace(/^\s*(?:an?|the|un|una|el|la)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (cut.length < 3) return null
  return cut.split(' ').slice(0, 5).join(' ').slice(0, 60)
}

/** "I want to become ...": what follows names a job even when it is not in the table. */
const DESIRE_STRONG =
  /\b(?:(?:want|wanna|would like|'d like|hope|hoping|wish|plan|planning|trying|looking|need|going) to (?:become|be|work as)|how (?:do|can) i become|dream of (?:becoming|being|working as)|my (?:goal|dream)(?: job)? is to (?:become|be|work as)|(?:quiero|quisiera|espero|me gustaria|sueno con|mi (?:meta|sueno) es) (?:ser|trabajar (?:como|de)|llegar a ser|convertirme en|hacerme))(?: an?| the| un| una)? +/g

/** "I want to get into ...": counts only when what follows matches the table. */
const DESIRE_WEAK =
  /\b(?:(?:want|wanna|would like|'d like|hope|hoping|wish|plan|planning|trying|looking|need|going) to (?:get into|go into|move into|break into|switch to|work in|work with|work on|do|study|learn|train (?:for|as|in)|start (?:a career )?in|(?:find|get|have) (?:an? )?(?:better |new |good |different )?(?:job|work|career|certificate|certification|degree) (?:in|as))|(?:want|looking for|need) (?:an? )?(?:better |new |good |different )?(?:job|work|career) (?:in|as)|interested in|career in|my (?:goal|dream)(?: job)? is(?: to (?:get into|work in))?|(?:quiero|quisiera|espero|me gustaria|busco|necesito) (?:entrar (?:a|en|al)|trabajar (?:en|con)|dedicarme a|estudiar|aprender|pasar(?:me)? a|(?:conseguir |encontrar )?(?:un )?(?:mejor )?(?:trabajo|empleo|puesto) (?:en|de|como))|me interesan?|carrera (?:en|de)|capacitarme (?:en|como|para(?: ser)?)|mi (?:meta|sueno) es(?: trabajar en)?) +/g

/** First word of a phrase after "I want to be ..." that is not a job. */
const NOT_A_JOB = /^(able|home|better|good|happy|more|there|here|with|independent|stable|safe|free|successful|someone|my|independiente|mejor|feliz|estable|libre|alguien|capaz|mas)\b/

const PHRASE_END = /[,.;!?\n]| but | pero | because | porque | so that | para que /

interface GoalRead {
  occupation: string | null
  cluster: ClusterId | null
  text: string | null
  /** The text with every "I want to ..." clause removed, so the job wanted is not read as the job held. */
  rest: string
}

/**
 * Finds the job or field the person says they want. Deterministic.
 * `t` is the folded text used for matching and `shown` is the same text with its
 * case and accents, index for index, so the words kept for display are the
 * person's own ("enfermera práctica", not "enfermera practica").
 */
function readTarget(t: string, shown: string): GoalRead {
  let rest = t
  let found: Omit<GoalRead, 'rest'> | null = null
  let fallbackText: string | null = null
  for (const [re, strong] of [[DESIRE_STRONG, true], [DESIRE_WEAK, false]] as const) {
    for (const m of t.matchAll(re)) {
      const start = m.index + m[0].length
      const after = t.slice(start)
      const end = after.search(PHRASE_END)
      const stop = end === -1 ? t.length : start + end
      const phrase = t.slice(start, stop).trim()
      if (!phrase) continue
      const phraseShown = shown.slice(start, stop)
      const match = matchTarget(phrase)
      if (!match && (!strong || NOT_A_JOB.test(phrase))) continue
      rest = rest.replace(m[0] + phrase, ' ')
      if (match && !found) {
        found = { occupation: match.occupation, cluster: match.cluster, text: match.outside ? cleanTargetText(phraseShown) : null }
      } else if (!match && !fallbackText) {
        fallbackText = cleanTargetText(phraseShown)
      }
    }
  }
  return { ...(found ?? { occupation: null, cluster: null, text: fallbackText }), rest }
}

const KIDS =
  /\bmy (\w+ )?(kids?|children|child|sons?|daughters?|bab(y|ies)|toddlers?)\b|\b(\d+|a|one|two|three|four|five|six) (\w+ )?(kids?|children|child|toddlers?|bab(y|ies)|sons?|daughters?)\b|\bsingle (mom|mother|dad|father|parent)\b|\b(mom|mother|dad|father|parent) of\b|\bmis (\w+ )?(hij[oa]s?|ninos?|ninas?|bebes?)\b|\bmi (hij[oa]|nin[oa]|bebe)\b|\b(\d+|un|una|dos|tres|cuatro|cinco|seis) (hij[oa]s?|ninos?|ninas?|bebes?)\b|\btengo (hij[oa]s|ninos)\b|\b(madre|mama|padre|papa) (solter[oa]|de)\b/

/** The keyword parser: the fallback when the AI is off or fails. Deterministic. */
export function keywordParse(raw: string): ParsedFields {
  const shown = tidy(raw)
  const t = fold(shown)

  let goal: Goal | null = null
  if (has(t, /\b(better|higher|more) (job|pay|paying|money|wage)|\bpromot|\bmejor (trabajo|empleo|sueldo|pago)|\bganar mas\b/)) goal = 'better_job'
  else if (has(t, /\btrain|\bclass(es)?\b|\bcertif|\bcourse|\blearn|\bcapacit|\bcurso|\bestudiar|\baprender/)) goal = 'training'
  else if (has(t, /\b(need|find|get|looking for|want) (a )?(job|work)\b|\blaid off\b|\blost my job\b|\bunemployed\b|\bbusco (trabajo|empleo)|\bnecesito (trabajo|empleo)|\bme despidieron|\bperdi mi (trabajo|empleo)|\bsin (trabajo|empleo)/)) goal = 'find_job'
  else if (has(t, /\bnot sure\b|\bno se\b/)) goal = 'not_sure'

  const target = readTarget(t, shown)
  /** Everything except the "I want to ..." clauses: where the job they HAD is read from. */
  const past = target.rest

  const barriers: Barrier[] = []
  if (has(t, /\bchild ?care|\bdaycare|\bday care|\bbabysit|\b(someone|nobody|no one) to (watch|care for|look after)|\bwatch my (kids|children|son|daughter|baby)|\bguarderia|\bcuidado de (los )?ninos|\bquien (me )?cuide|\bnadie que cuide/)) barriers.push('childcare')
  if (has(t, /\bride\b|\brides\b|\bbus\b|\btransport|\btransit|\bno car\b|\b(don'?t|do not|doesn'?t|does not) have (a |my own |any )?(car|ride|vehicle)\b|\bwithout a (car|ride|vehicle)\b|\b(no tengo|sin) (carro|coche|auto|vehiculo|como llegar)\b|\bcar (broke|is broken|repair)|\bget to work\b|\bcarro\b|\bcoche\b|\btransporte|\bautobus|\braite\b/)) barriers.push('transportation')
  if (has(t, /\brent\b|\bevict|\bhousing|\bapartment|\blandlord|\bhomeless|\brenta\b|\balquiler|\bvivienda|\bdesalojo|\bcasero\b|\bdueno\b/)) barriers.push('housing')
  if (has(t, /\butilit|\b(power|light|electric|water|gas) bill|\belectricity|\bshut ?off|\bfactura|\bluz\b|\bagua\b|\bcorte de/)) barriers.push('utilities')
  const noBarriers = barriers.length === 0 && has(t, /\bnothing (is )?in (the|my) way\b|\bno (barriers|problems)\b|\bnada me lo impide\b/)

  let education: Education | null = null
  if (has(t, /\bbachelor|\bcollege degree\b|\buniversity degree\b|\blicenciatura|\btitulo universitario/)) education = 'bachelor'
  else if (has(t, /\bassociate/)) education = 'associate'
  else if (has(t, /\bsome college\b|\bcertificate\b|\balgo de universidad|\bcertificado\b/)) education = 'some_college'
  else if (has(t, /\b(didn'?t|did not|never) (finish|graduate)|\bdropped out\b|\bno termine\b/)) education = 'none'
  else if (has(t, /\bged\b|\bhigh school\b|\bdiploma\b|\bpreparatoria\b|\bsecundaria\b|\bprepa\b/)) education = 'hs'

  let lastJob: LastJob | null = null
  if (has(past, /\bhelp ?desk|\bit (support|tech|technician|department)|\bcomputer (repair|tech|technician|support)|\btech support|\bsoporte tecnico|\breparacion de computadoras/)) lastJob = 'it_support'
  else if (has(past, /\bsoftware|\bdeveloper|\bprogramm|\bweb (developer|designer)|\bnetwork admin|\bqa tester|\bprogramador|\bdesarrollador/)) lastJob = 'tech'
  else if (has(past, /\bwarehouse|\bforklift|\bpicker|\bpacker|\bfulfil|\balmacen|\bbodega|\bmontacargas/)) lastJob = 'warehouse'
  else if (has(past, /\bcall center|\bcall centre|\bcentro de llamadas/)) lastJob = 'call_center'
  else if (has(past, /\bcashier|\bretail|\bstore\b|\bstock(ing)? shelves|\bsales associate|\btienda|\bcajer[oa]/)) lastJob = 'retail'
  else if (has(past, /\brestaurant|\bcook\b|\bkitchen|\bserver\b|\bwaiter|\bwaitress|\bdishwash|\bfast food|\brestaurante|\bcocin|\bmeser[oa]/)) lastJob = 'food_service'
  else if (has(past, /\bcaregiv|\bhome health|\bcna\b|\bnursing home|\belder care|\bcuidador|\bcuidado de (personas|ancianos)/)) lastJob = 'caregiver'
  else if (has(past, /\boffice|\bfront desk|\breception|\badmin|\bsecretar|\boficina|\brecepcion/)) lastJob = 'office'
  else if (has(past, /\bdriver|\bdelivery|\bdeliver|\buber\b|\blyft\b|\bdoordash|\bchofer|\breparto|\bconductor|\brepartidor/)) lastJob = 'driver'
  else if (has(past, /\bconstruction|\blabor(er)?\b|\broofing|\bdrywall|\bconstruccion|\bobra\b/)) lastJob = 'construction'
  else if (has(past, /\bfirst job\b|\bnever (had a job|worked)\b|\bprimer (trabajo|empleo)\b|\bnunca he trabajado/)) lastJob = 'none'

  let zip: string | null = null
  for (const m of raw.matchAll(/\b(\d{5})\b/g)) {
    if (m[1] in ZIP_REGIONS) {
      zip = m[1]
      break
    }
  }

  let household: Household | null = null
  const kids = has(t, KIDS)
  const partner = has(t, /\bmy (husband|wife|partner)\b( works| also works)?|\bmi (esposo|esposa|pareja)\b/)
  if (kids && partner) household = 'two_adults_kids'
  else if (kids) household = 'me_kids'
  else if (partner) household = 'two_adults'
  else if (has(t, /\bjust me\b|\bonly me\b|\blive alone\b|\bsolo yo\b|\bvivo sol[oa]\b/)) household = 'just_me'

  return {
    goal,
    targetOccupation: target.occupation,
    targetCluster: target.cluster,
    targetText: target.text,
    barriers,
    noBarriers,
    education,
    lastJob,
    zip,
    household,
    mentionsChildren: kids,
  }
}
