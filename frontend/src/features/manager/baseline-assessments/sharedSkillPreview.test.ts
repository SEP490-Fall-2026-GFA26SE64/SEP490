import { describe, expect, it } from 'vitest'
import { configurationFromForm, diffShared, formFromConfiguration, levelSummary, ruleIssues, sharedPassRate, timingIssue } from './sharedSkillPreview'
import type { SharedCapacity, SharedConfiguration } from './sharedSkillAssessmentApi'

const cap = (level: string, maxQuestions: number, mandatoryQuestions = 2): SharedCapacity => ({ level, maxQuestions, mandatoryQuestions, skillCount: 3, skippedSkills: 0, limitingSkills: [] })
const capacities = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED', 'PREREQUISITE'].map(level => cap(level, 6))
const rule = (totalCount: number, requiredCorrectCount: number, mandatoryCount: number, allWrongVeto = false) => ({ totalCount, requiredCorrectCount, mandatoryCount, allWrongVeto })
const configuration = (foundation = 6): SharedConfiguration => ({ name: 'Lotus', levels: { FOUNDATION: rule(foundation, 4, 1), INTERMEDIATE: rule(5, 3, 1), ADVANCED: rule(4, 3, 0) }, prerequisite: rule(3, 2, 0, true), secondsPerQuestion: 60, maxAttempts: 3, retakeWaitSeconds: 600 })

describe('ruleIssues', () => {
  it('keeps typed values and reports the bound they break', () => {
    expect(ruleIssues({ count: '8', correct: '4', mandatory: '1' }, cap('FOUNDATION', 6))).toEqual({ count: 'aboveBank', correct: null, mandatory: null })
    expect(ruleIssues({ count: '5', correct: '6', mandatory: '1' }, cap('FOUNDATION', 6))).toEqual({ count: null, correct: 'aboveCount', mandatory: null })
    expect(ruleIssues({ count: '5', correct: '3', mandatory: '3' }, cap('FOUNDATION', 6, 2))).toEqual({ count: null, correct: null, mandatory: 'aboveMandatoryBank' })
    expect(ruleIssues({ count: '2', correct: '1', mandatory: '3' }, cap('FOUNDATION', 6, 5))).toEqual({ count: null, correct: null, mandatory: 'aboveCount' })
    expect(ruleIssues({ count: '', correct: '1.5', mandatory: '-1' }, cap('FOUNDATION', 6))).toEqual({ count: 'required', correct: 'whole', mandatory: 'whole' })
  })
  it('does not bound a level without Published questions by the bank, but keeps the server maximum', () => {
    expect(ruleIssues({ count: '9', correct: '5', mandatory: '4' }, cap('ADVANCED', 0, 0))).toEqual({ count: null, correct: null, mandatory: null })
    expect(ruleIssues({ count: '501', correct: '5', mandatory: '0' }, cap('ADVANCED', 0, 0)).count).toBe('aboveServer')
  })
})

describe('form conversion', () => {
  it('round-trips a configuration and always sets the prerequisite all-wrong rule', () => {
    const form = formFromConfiguration(configuration())
    expect(form.wait).toBe('10')
    const result = configurationFromForm(form, capacities)
    expect(result).toEqual(configuration())
    expect(result.prerequisite.allWrongVeto).toBe(true)
    expect(result.levels.FOUNDATION.allWrongVeto).toBe(false)
  })
  it('refuses invalid forms instead of clamping them', () => {
    const form = formFromConfiguration(configuration(8))
    expect(() => configurationFromForm(form, capacities)).toThrow()
    expect(() => configurationFromForm({ ...formFromConfiguration(configuration()), name: '  ' }, capacities)).toThrow()
  })
})

describe('summary and timing', () => {
  it('computes questions, duration and pass rate per level', () => {
    expect(levelSummary({ count: '6', correct: '4', mandatory: '1' }, '60')).toEqual({ questions: 6, seconds: 360 })
    expect(levelSummary({ count: '', correct: '', mandatory: '' }, '60')).toEqual({ questions: null, seconds: null })
    expect(sharedPassRate({ count: '6', correct: '4', mandatory: '0' })).toBe(67)
    expect(sharedPassRate({ count: '4', correct: '6', mandatory: '0' })).toBeNull()
  })
  it('validates timing like the server', () => {
    expect(timingIssue({ seconds: '60', attempts: '3', wait: '10' })).toBeNull()
    expect(timingIssue({ seconds: '0', attempts: '3', wait: '10' })).toBe('seconds')
    expect(timingIssue({ seconds: '60', attempts: '', wait: '10' })).toBe('attempts')
    expect(timingIssue({ seconds: '60', attempts: '3', wait: '0.001' })).toBe('wait')
  })
})

describe('diffShared', () => {
  it('marks changed settings against the earlier version', () => {
    const rows = diffShared(configuration(), { ...configuration(5), secondsPerQuestion: 45 })
    expect(rows.find(row => row.field === 'FOUNDATION')).toMatchObject({ before: '4/6 · 1', after: '4/5 · 1', changed: true })
    expect(rows.find(row => row.field === 'seconds')).toMatchObject({ before: '60', after: '45', changed: true })
    expect(rows.filter(row => row.changed)).toHaveLength(2)
  })
  it('has no base values for a first version', () => {
    expect(diffShared(null, configuration()).every(row => row.before === null && !row.changed)).toBe(true)
  })
})
