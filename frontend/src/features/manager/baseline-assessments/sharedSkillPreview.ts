import type { SharedCapacity, SharedConfiguration, SharedRule } from './sharedSkillAssessmentApi'

/** Knowledge levels of the shared Skill Assessment configuration, in display order. */
export const SHARED_LEVELS = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED', 'PREREQUISITE'] as const
export type SharedLevel = (typeof SHARED_LEVELS)[number]

/** Raw input per level; strings keep exactly what the Expert typed (no silent clamping). */
export interface SharedFormRule { count: string; correct: string; mandatory: string }
export interface SharedFormState { name: string; rules: Record<SharedLevel, SharedFormRule>; seconds: string; attempts: string; wait: string }

export type SharedIssue = 'required' | 'whole' | 'belowOne' | 'aboveBank' | 'aboveCount' | 'aboveMandatoryBank' | 'aboveServer' | null
export interface SharedRuleIssues { count: SharedIssue; correct: SharedIssue; mandatory: SharedIssue }

/** Server limit for a single group (SharedSkillAssessmentService). */
export const SERVER_MAX_QUESTIONS = 500
const parse = (value: string) => value.trim() === '' ? null : Number(value)
const whole = (value: number) => Number.isSafeInteger(value)

const ruleOf = (configuration: SharedConfiguration, level: SharedLevel): SharedRule => level === 'PREREQUISITE' ? configuration.prerequisite : configuration.levels[level]

export function formFromConfiguration(configuration: SharedConfiguration): SharedFormState {
  const rules = Object.fromEntries(SHARED_LEVELS.map(level => {
    const rule = ruleOf(configuration, level)
    return [level, { count: String(rule.totalCount), correct: String(rule.requiredCorrectCount), mandatory: String(rule.mandatoryCount) }]
  })) as Record<SharedLevel, SharedFormRule>
  return { name: configuration.name, rules, seconds: String(configuration.secondsPerQuestion), attempts: String(configuration.maxAttempts), wait: String(configuration.retakeWaitSeconds / 60) }
}

/**
 * Field checks mirroring the server: count 1..min(bank, 500), correct 1..count, mandatory 0..min(count, mandatory bank).
 * A level whose bank is empty is not bounded by the bank (the server skips the bank check there too).
 */
export function ruleIssues(rule: SharedFormRule, capacity: SharedCapacity | undefined): SharedRuleIssues {
  const count = parse(rule.count), correct = parse(rule.correct), mandatory = parse(rule.mandatory)
  const bank = capacity && capacity.maxQuestions > 0 ? capacity : null
  const countIssue: SharedIssue = count === null ? 'required' : !whole(count) ? 'whole' : count < 1 ? 'belowOne'
    : bank && count > bank.maxQuestions ? 'aboveBank' : count > SERVER_MAX_QUESTIONS ? 'aboveServer' : null
  const countValue = countIssue === null ? count : null
  const correctIssue: SharedIssue = correct === null ? 'required' : !whole(correct) ? 'whole' : correct < 1 ? 'belowOne'
    : countValue !== null && correct > countValue ? 'aboveCount' : null
  const mandatoryIssue: SharedIssue = mandatory === null ? 'required' : !whole(mandatory) || mandatory < 0 ? 'whole'
    : bank && mandatory > bank.mandatoryQuestions ? 'aboveMandatoryBank' : countValue !== null && mandatory > countValue ? 'aboveCount' : null
  return { count: countIssue, correct: correctIssue, mandatory: mandatoryIssue }
}

export function sharedPassRate(rule: SharedFormRule): number | null {
  const count = parse(rule.count), correct = parse(rule.correct)
  if (count === null || correct === null || !whole(count) || !whole(correct) || count < 1 || correct < 1 || correct > count) return null
  return Math.round(correct / count * 100)
}

export type TimingIssue = 'seconds' | 'attempts' | 'wait' | null
export function timingIssue(state: Pick<SharedFormState, 'seconds' | 'attempts' | 'wait'>): TimingIssue {
  const seconds = parse(state.seconds), attempts = parse(state.attempts), wait = parse(state.wait)
  if (seconds === null || !whole(seconds) || seconds < 1 || seconds > 3600) return 'seconds'
  if (attempts === null || !whole(attempts) || attempts < 1) return 'attempts'
  if (wait === null || !Number.isFinite(wait) || wait < 0 || !whole(Math.round(wait * 60)) || Math.abs(wait * 60 - Math.round(wait * 60)) > 0.000001) return 'wait'
  return null
}

/** Converts a valid form into the API configuration; throws when any field is invalid. */
export function configurationFromForm(state: SharedFormState, capacities: SharedCapacity[]): SharedConfiguration {
  if (!state.name.trim()) throw Error('Name required')
  if (timingIssue(state)) throw Error('Timing invalid')
  const rule = (level: SharedLevel): SharedRule => {
    const value = state.rules[level], issues = ruleIssues(value, capacities.find(item => item.level === level))
    if (issues.count || issues.correct || issues.mandatory) throw Error('Rule invalid')
    // Prerequisite groups always send learners back on an all-wrong answer (existing product rule).
    return { totalCount: Number(value.count), requiredCorrectCount: Number(value.correct), mandatoryCount: Number(value.mandatory), allWrongVeto: level === 'PREREQUISITE' }
  }
  return { name: state.name.trim(), levels: { FOUNDATION: rule('FOUNDATION'), INTERMEDIATE: rule('INTERMEDIATE'), ADVANCED: rule('ADVANCED') }, prerequisite: rule('PREREQUISITE'),
    secondsPerQuestion: Number(state.seconds), maxAttempts: Number(state.attempts), retakeWaitSeconds: Math.round(Number(state.wait) * 60) }
}

export function formValid(state: SharedFormState, capacities: SharedCapacity[]) { try { configurationFromForm(state, capacities); return true } catch { return false } }

/** Questions and duration of one Skill group at a level, as a new paper would use them. */
export function levelSummary(rule: SharedFormRule, seconds: string): { questions: number | null; seconds: number | null } {
  const count = parse(rule.count), perQuestion = parse(seconds)
  const questions = count !== null && whole(count) && count > 0 ? count : null
  return { questions, seconds: questions !== null && perQuestion !== null && whole(perQuestion) && perQuestion > 0 ? questions * perQuestion : null }
}

export type SharedDiffField = 'name' | SharedLevel | 'seconds' | 'attempts' | 'wait'
export interface SharedDiffRow { field: SharedDiffField; before: string | null; after: string; changed: boolean }

const levelValue = (rule: SharedRule) => `${rule.requiredCorrectCount}/${rule.totalCount} · ${rule.mandatoryCount}`

/** Setting-by-setting comparison; `before` null means there is no earlier version to compare with. */
export function diffShared(before: SharedConfiguration | null, after: SharedConfiguration): SharedDiffRow[] {
  const values = (c: SharedConfiguration): Record<SharedDiffField, string> => ({
    name: c.name, FOUNDATION: levelValue(c.levels.FOUNDATION), INTERMEDIATE: levelValue(c.levels.INTERMEDIATE), ADVANCED: levelValue(c.levels.ADVANCED), PREREQUISITE: levelValue(c.prerequisite),
    seconds: String(c.secondsPerQuestion), attempts: String(c.maxAttempts), wait: String(c.retakeWaitSeconds / 60),
  })
  const next = values(after), previous = before ? values(before) : null
  return (['name', ...SHARED_LEVELS, 'seconds', 'attempts', 'wait'] as SharedDiffField[]).map(field => ({ field, before: previous ? previous[field] : null, after: next[field], changed: previous !== null && previous[field] !== next[field] }))
}
