import type { KnowledgeLevel, RulePolicy } from './assessmentRulePolicyApi'
import type { BaselineEditorState, LevelCapacity, PolicyWorkspace } from './scopedAssessmentPolicyApi'

/** Raw form values: strings so partially typed numbers stay editable. */
export interface BaselineFormLevel { knowledgeLevel: KnowledgeLevel; count: string; correct: string }
export type FieldIssue = 'required' | 'whole' | 'belowOne' | 'aboveBank' | 'aboveCount' | 'noBank' | null

const parse = (value: string) => value.trim() === '' ? null : Number(value)

/** Same bounds the server enforces: 1 ≤ count ≤ bank maximum and 1 ≤ correct ≤ count. */
export function levelIssues(row: BaselineFormLevel, capacity: LevelCapacity | undefined): { count: FieldIssue; correct: FieldIssue } {
  const maximum = capacity?.maxQuestions ?? 0
  if (maximum < 1) return { count: 'noBank', correct: 'noBank' }
  const check = (raw: string, limit: number, over: FieldIssue): FieldIssue => {
    const value = parse(raw)
    if (value === null) return 'required'
    if (!Number.isSafeInteger(value)) return 'whole'
    if (value < 1) return 'belowOne'
    return value > limit ? over : null
  }
  const count = check(row.count, maximum, 'aboveBank')
  const countValue = parse(row.count)
  const correctLimit = count === null && countValue !== null ? countValue : maximum
  const correct = check(row.correct, correctLimit, count === null ? 'aboveCount' : 'aboveBank')
  return { count, correct }
}

/** Pass rate shown for information only; it is not a policy rule. */
export function passRate(row: BaselineFormLevel): number | null {
  const count = parse(row.count), correct = parse(row.correct)
  if (count === null || correct === null || !Number.isSafeInteger(count) || !Number.isSafeInteger(correct) || count < 1 || correct < 1 || correct > count) return null
  return Math.round(correct / count * 100)
}

export interface MemberPaper { id: string; name: string; skillCount: number; questions: number; seconds: number | null; over: boolean; excess: number; complete: boolean }

/**
 * Paper size per Role Level: each required Skill–knowledge group contributes the count configured for its
 * knowledge level, mirroring the server-side "paper limit" check.
 */
export function memberPapers(workspace: Pick<PolicyWorkspace, 'scope' | 'maxPaperItems'>, levels: BaselineFormLevel[], secondsPerQuestion: string): MemberPaper[] {
  const seconds = parse(secondsPerQuestion)
  const validSeconds = seconds !== null && Number.isSafeInteger(seconds) && seconds >= 1 ? seconds : null
  return [...(workspace.scope.memberLevels ?? [])].sort((a, b) => a.rank - b.rank).map(member => {
    let questions = 0, complete = true
    for (const group of member.groups) {
      const count = parse(levels.find(row => row.knowledgeLevel === group.requirement.knowledgeLevel)?.count ?? '')
      if (count === null || !Number.isSafeInteger(count) || count < 1) { complete = false; continue }
      questions += count
    }
    const over = questions > workspace.maxPaperItems
    return { id: member.id, name: member.name, skillCount: new Set(member.groups.map(group => group.requirement.skillId)).size, questions,
      seconds: validSeconds === null ? null : questions * validSeconds, over, excess: over ? questions - workspace.maxPaperItems : 0, complete }
  })
}

export const minutesLabel = (seconds: number) => {
  const minutes = seconds / 60
  return Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1)
}

/** Per knowledge level summary of a saved policy (all groups at one level share one count in the shared Role policy). */
export interface PolicySnapshot { levels: Partial<Record<KnowledgeLevel, { count: number; correct: number } | null>>; seconds: number | null; attempts: number | null; waitMinutes: number | null }

export function snapshotFromPolicy(policy: RulePolicy | null | undefined): PolicySnapshot | null {
  if (!policy) return null
  const levels: PolicySnapshot['levels'] = {}
  for (const group of policy.groups) if (!levels[group.knowledgeLevel]) levels[group.knowledgeLevel] = { count: group.totalCount, correct: group.requiredCorrectCount }
  return { levels, seconds: policy.baselineTiming?.secondsPerQuestion ?? null, attempts: policy.maxAttempts, waitMinutes: policy.retakeWaitSeconds / 60 }
}

export function snapshotFromEditor(state: BaselineEditorState | null | undefined): PolicySnapshot | null {
  if (!state) return null
  const levels: PolicySnapshot['levels'] = {}
  for (const row of state.levels) levels[row.knowledgeLevel] = row.totalCount !== null && row.requiredCorrectCount !== null ? { count: row.totalCount, correct: row.requiredCorrectCount } : null
  return { levels, seconds: state.timePerQuestionSeconds ?? null, attempts: state.maxAttempts, waitMinutes: state.retakeWaitSeconds === null ? null : state.retakeWaitSeconds / 60 }
}

export type DiffField = { kind: 'level'; level: KnowledgeLevel } | { kind: 'seconds' } | { kind: 'attempts' } | { kind: 'wait' }
export interface DiffRow { field: DiffField; before: string | null; after: string | null; changed: boolean }

const KNOWLEDGE_ORDER: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']

/** Field-by-field comparison; `before` is null for the first version. Values are plain strings for display. */
export function diffSnapshots(before: PolicySnapshot | null, after: PolicySnapshot): DiffRow[] {
  const levels = KNOWLEDGE_ORDER.filter(level => level in after.levels || (before && level in before.levels))
  const level = (snapshot: PolicySnapshot | null, key: KnowledgeLevel) => {
    if (!snapshot || !(key in snapshot.levels)) return null
    const value = snapshot.levels[key]
    return value ? `${value.correct}/${value.count}` : '—'
  }
  const plain = (value: number | null | undefined) => value === null || value === undefined ? '—' : String(value)
  const rows: DiffRow[] = [
    ...levels.map(key => ({ field: { kind: 'level', level: key } as DiffField, before: level(before, key), after: level(after, key) })),
    { field: { kind: 'seconds' } as DiffField, before: before ? plain(before.seconds) : null, after: plain(after.seconds) },
    { field: { kind: 'attempts' } as DiffField, before: before ? plain(before.attempts) : null, after: plain(after.attempts) },
    { field: { kind: 'wait' } as DiffField, before: before ? plain(before.waitMinutes) : null, after: plain(after.waitMinutes) },
  ].map(row => ({ ...row, changed: before !== null && row.before !== row.after }))
  return rows
}

/** Fills `{name}` placeholders in a translated string. */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (match, key: string) => key in values ? String(values[key]) : match)
