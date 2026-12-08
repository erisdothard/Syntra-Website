/// <reference types="node" />
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanTargetText, isCrisis, keywordParse, matchTarget, scrubPii } from './text'

/**
 * The rules parser: the deterministic fallback that reads free text when the AI
 * is off or fails. Run with: npx tsx --test src/navigator/*.test.ts
 */

const LAID_OFF = 'I was laid off from a warehouse job in 28208, no car, two kids, I want to get into IT support'
const HELP_DESK = 'I want to become an IT help desk technician'
const LAID_OFF_ES = 'Me despidieron de un almacén en el 28208, no tengo carro, tengo dos hijos, quiero entrar a soporte técnico'

describe('keywordParse: the job the person wants', () => {
  it('reads IT support as the goal and the warehouse as the job held', () => {
    const f = keywordParse(LAID_OFF)
    assert.equal(f.targetOccupation, 'OCC-103')
    assert.equal(f.targetCluster, 'it')
    assert.equal(f.targetText, null)
    assert.equal(f.lastJob, 'warehouse')
    assert.equal(f.goal, 'find_job')
    assert.equal(f.zip, '28208')
    assert.deepEqual(f.barriers, ['transportation'])
  })

  it('reads "become an IT help desk technician" as IT Support Specialist, not as a job held', () => {
    const f = keywordParse(HELP_DESK)
    assert.equal(f.targetOccupation, 'OCC-103')
    assert.equal(f.lastJob, null)
  })

  it('reads the Spanish equivalent the same way as the English', () => {
    const en = keywordParse(LAID_OFF)
    const es = keywordParse(LAID_OFF_ES)
    assert.deepEqual(es, en)
  })

  it('reads other Spanish wordings of the goal', () => {
    assert.equal(keywordParse('Perdí mi trabajo, quiero trabajar en soporte de TI').targetOccupation, 'OCC-103')
    assert.equal(keywordParse('Quiero ser técnico en computadoras').targetOccupation, 'OCC-103')
    assert.equal(keywordParse('Me gustaría trabajar como auxiliar de enfermería').targetOccupation, 'OCC-105')
  })

  it('keeps the words and the nearest field for a job that is not in the sample', () => {
    const f = keywordParse('I want to become a welder')
    assert.equal(f.targetOccupation, null)
    assert.equal(f.targetCluster, 'trades')
    assert.equal(f.targetText, 'welder')
    const es = keywordParse('Quiero ser enfermera')
    assert.equal(es.targetCluster, 'healthcare')
    assert.equal(es.targetText, 'enfermera')
  })

  it('keeps the words with no field when nothing in the sample is close', () => {
    const f = keywordParse('I want to be a pilot and I live in 28205')
    assert.equal(f.targetOccupation, null)
    assert.equal(f.targetCluster, null)
    assert.equal(f.targetText, 'pilot')
    assert.equal(keywordParse('Quiero ser piloto').targetText, 'piloto')
  })

  it('finds no goal when none is stated', () => {
    const f = keywordParse('I worked in a warehouse for 3 years, I need a ride to work and I live in 28208.')
    assert.equal(f.targetOccupation, null)
    assert.equal(f.targetCluster, null)
    assert.equal(f.targetText, null)
    assert.equal(f.lastJob, 'warehouse')
    assert.deepEqual(f.barriers, ['transportation'])
  })

  it('does not mistake a wish that is not a job for a goal', () => {
    for (const s of ['I want to be able to pay my rent', 'I want to be home with my kids', 'Quiero ser independiente', 'I want to work close to home']) {
      const f = keywordParse(s)
      assert.equal(f.targetOccupation ?? f.targetCluster ?? f.targetText, null, s)
    }
  })

  it('reads a field named without a job', () => {
    assert.equal(keywordParse('i want to work in it').targetCluster, 'it')
    assert.equal(keywordParse('I want to work with computers').targetCluster, 'it')
    assert.equal(keywordParse("I'm interested in healthcare").targetCluster, 'healthcare')
    assert.equal(keywordParse('Me interesa la salud').targetCluster, 'healthcare')
  })

  it('reads an IT job held as the last job', () => {
    const f = keywordParse('I worked at a help desk for two years and want a better job')
    assert.equal(f.lastJob, 'it_support')
    assert.equal(f.targetOccupation, null)
    assert.equal(keywordParse('Trabajé de programador').lastJob, 'tech')
  })
})

describe('keywordParse: the person\'s own words keep their accents and case', () => {
  it('keeps accents in a Spanish goal that is not in the sample', () => {
    const f = keywordParse('Quiero ser enfermera práctica')
    assert.equal(f.targetText, 'enfermera práctica')
    assert.equal(f.targetCluster, 'healthcare')
    const g = keywordParse('Me despidieron, quiero ser diseñadora gráfica y vivo en el 28208')
    assert.equal(g.targetText, 'diseñadora gráfica')
    assert.equal(g.targetCluster, null)
    assert.equal(g.zip, '28208')
  })

  it('keeps accents when the text has extra spaces, capitals or decomposed characters', () => {
    assert.equal(keywordParse('  QUIERO   SER   Técnica  Óptica ').targetText, 'Técnica Óptica')
    // "é" typed as e + combining accent (NFD), as some phone keyboards send it
    assert.equal(keywordParse('Quiero ser alban\u0303il de obra').targetText, 'albañil de obra')
    assert.equal(keywordParse('I want to be a Pilot').targetText, 'Pilot')
  })

  it('still matches the table whatever the accents or case', () => {
    assert.equal(keywordParse('QUIERO ENTRAR A SOPORTE TÉCNICO').targetOccupation, 'OCC-103')
    assert.equal(keywordParse('quiero entrar a soporte tecnico').targetOccupation, 'OCC-103')
    assert.equal(cleanTargetText('una diseñadora gráfica, tengo dos hijos'), 'diseñadora gráfica')
  })
})

describe('keywordParse: no car means transportation', () => {
  it('reads the common ways of saying it, in both languages', () => {
    for (const s of [
      "I don't have a car",
      'I don’t have a car',
      'I do not have a car',
      'no car',
      "I don't have a ride to work",
      'No tengo carro',
      'no tengo coche',
      'Estoy sin carro',
    ]) {
      assert.deepEqual(keywordParse(s).barriers, ['transportation'], s)
    }
  })

  it('does not read a car the person has as a barrier', () => {
    assert.deepEqual(keywordParse('I have a car and a license').barriers, [])
  })
})

describe('keywordParse: children and childcare', () => {
  it('flags children in English and Spanish without adding the childcare barrier', () => {
    for (const s of [LAID_OFF, LAID_OFF_ES, 'sin carro, dos hijos', 'I have 2 kids', 'soy madre soltera', 'my daughter is three', 'tengo un hijo']) {
      const f = keywordParse(s)
      assert.equal(f.mentionsChildren, true, s)
      assert.equal(f.barriers.includes('childcare'), false, s)
    }
  })

  it('maps children to the household in both languages', () => {
    assert.equal(keywordParse(LAID_OFF).household, 'me_kids')
    assert.equal(keywordParse(LAID_OFF_ES).household, 'me_kids')
    assert.equal(keywordParse('Mi esposo trabaja y tenemos tres niños, mis hijos van a la escuela').household, 'two_adults_kids')
  })

  it('reads childcare as a barrier when the person asks for it', () => {
    assert.deepEqual(keywordParse('I need daycare for my two kids').barriers, ['childcare'])
    assert.deepEqual(keywordParse('Necesito guardería para mis hijos').barriers, ['childcare'])
  })

  it('does not flag children when none are mentioned', () => {
    assert.equal(keywordParse(HELP_DESK).mentionsChildren, false)
    assert.equal(keywordParse('Vivo solo').mentionsChildren, false)
  })
})

describe('matchTarget and cleanTargetText: the typed "job you want" box', () => {
  it('matches a bare phrase in either language', () => {
    assert.deepEqual(matchTarget('IT help desk technician'), { occupation: 'OCC-103', cluster: 'it', outside: false })
    assert.deepEqual(matchTarget('soporte técnico'), { occupation: 'OCC-103', cluster: 'it', outside: false })
    assert.deepEqual(matchTarget('HVAC tech'), { occupation: 'OCC-110', cluster: 'trades', outside: false })
    assert.deepEqual(matchTarget('pharmacy tech'), { occupation: 'OCC-113', cluster: 'healthcare', outside: false })
    assert.deepEqual(matchTarget('soldador'), { occupation: null, cluster: 'trades', outside: true })
    assert.equal(matchTarget('astronaut'), null)
  })

  it('trims typed words to a short label', () => {
    assert.equal(cleanTargetText('a pilot and I live in 28205'), 'pilot')
    assert.equal(cleanTargetText('una enfermera, tengo dos hijos'), 'enfermera')
    assert.equal(cleanTargetText('a'), null)
  })
})

describe('safety and privacy still run first', () => {
  it('keeps catching crisis phrases in both languages', () => {
    assert.equal(isCrisis('I want to kill myself'), true)
    assert.equal(isCrisis('No tengo donde dormir'), true)
    assert.equal(isCrisis(LAID_OFF), false)
    assert.equal(isCrisis(LAID_OFF_ES), false)
  })

  it('keeps scrubbing names, phones and emails, and keeps the ZIP', () => {
    const { text, removed } = scrubPii('My name is Dana Reyes, call 704-555-0199 or dana@example.com, I live in 28208 and want to get into IT support')
    assert.deepEqual([...removed].sort(), ['email', 'name', 'phone'])
    assert.ok(!/Dana|0199|example\.com/.test(text))
    assert.equal(keywordParse(text).zip, '28208')
    assert.equal(keywordParse(text).targetOccupation, 'OCC-103')
  })
})
