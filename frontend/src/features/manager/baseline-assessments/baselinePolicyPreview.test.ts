import { describe, expect, it } from 'vitest'
import { diffSnapshots, levelIssues, memberPapers, passRate, snapshotFromEditor, snapshotFromPolicy } from './baselinePolicyPreview'
import type { PolicyWorkspace, ScopeGroup } from './scopedAssessmentPolicyApi'
import type { KnowledgeLevel } from './assessmentRulePolicyApi'

const group = (skillId: string, knowledgeLevel: KnowledgeLevel): ScopeGroup => ({ requirement: { skillId, knowledgeLevel, outcomeCodes: [] }, skillName: skillId, skillVersion: 'v1', readinessIssues: [] })
const capacity = (maxQuestions: number) => ({ knowledgeLevel: 'FOUNDATION' as const, skillCount: 2, maxQuestions, limitingSkills: ['SK-A'] })

describe('levelIssues', () => {
  it('accepts values inside the bank and count bounds', () => {
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '3', correct: '2' }, capacity(6))).toEqual({ count: null, correct: null })
  })
  it('flags count above the bank and correct above count separately', () => {
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '7', correct: '2' }, capacity(6)).count).toBe('aboveBank')
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '3', correct: '4' }, capacity(6)).correct).toBe('aboveCount')
  })
  it('flags empty, fractional, zero and missing bank', () => {
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '', correct: '1' }, capacity(6)).count).toBe('required')
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '2.5', correct: '1' }, capacity(6)).count).toBe('whole')
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '0', correct: '1' }, capacity(6)).count).toBe('belowOne')
    expect(levelIssues({ knowledgeLevel: 'FOUNDATION', count: '1', correct: '1' }, capacity(0))).toEqual({ count: 'noBank', correct: 'noBank' })
  })
})

describe('passRate', () => {
  it('is informational and only defined for valid pairs', () => {
    expect(passRate({ knowledgeLevel: 'FOUNDATION', count: '3', correct: '2' })).toBe(67)
    expect(passRate({ knowledgeLevel: 'FOUNDATION', count: '3', correct: '4' })).toBeNull()
  })
})

describe('memberPapers', () => {
  const workspace = { maxPaperItems: 10, scope: { memberLevels: [
    { id: 'senior', name: 'Senior', rank: 3, groups: [group('a', 'FOUNDATION'), group('b', 'INTERMEDIATE'), group('c', 'INTERMEDIATE')], readinessIssues: [] },
    { id: 'junior', name: 'Junior', rank: 1, groups: [group('a', 'FOUNDATION'), group('d', 'FOUNDATION')], readinessIssues: [] },
  ] } } as unknown as Pick<PolicyWorkspace, 'scope' | 'maxPaperItems'>
  it('sums the level count per required group, orders by rank and computes duration', () => {
    const papers = memberPapers(workspace, [{ knowledgeLevel: 'FOUNDATION', count: '3', correct: '2' }, { knowledgeLevel: 'INTERMEDIATE', count: '4', correct: '3' }], '45')
    expect(papers.map(p => [p.name, p.questions, p.seconds, p.over, p.skillCount])).toEqual([['Junior', 6, 270, false, 2], ['Senior', 11, 495, true, 3]])
    expect(papers[1].excess).toBe(1)
  })
  it('marks incomplete papers and unknown duration without inventing values', () => {
    const [junior] = memberPapers(workspace, [{ knowledgeLevel: 'FOUNDATION', count: '', correct: '' }], '')
    expect(junior).toMatchObject({ questions: 0, complete: false, seconds: null })
  })
})

describe('diffSnapshots', () => {
  const policy = (count: number, seconds: number) => ({ timeLimitSeconds: null, retakeWaitSeconds: 120, maxAttempts: 3, baselineTiming: { secondsPerQuestion: seconds },
    groups: [{ skillId: 'a', knowledgeLevel: 'FOUNDATION' as const, totalCount: count, requiredCorrectCount: 2, mandatoryRequired: false, allWrongVeto: false }] })
  it('reports only changed fields against the previous version', () => {
    const rows = diffSnapshots(snapshotFromPolicy(policy(3, 60)), snapshotFromPolicy(policy(4, 60))!)
    expect(rows.filter(r => r.changed).map(r => [r.before, r.after])).toEqual([['2/3', '2/4']])
  })
  it('has no previous values for the first version', () => {
    expect(diffSnapshots(null, snapshotFromPolicy(policy(3, 60))!).every(r => r.before === null && !r.changed)).toBe(true)
  })
  it('reads partial editor drafts without fabricating numbers', () => {
    const snapshot = snapshotFromEditor({ step: 1, completed: false, levels: [{ knowledgeLevel: 'FOUNDATION', totalCount: null, requiredCorrectCount: null }], timeLimitSeconds: null, retakeWaitSeconds: null, maxAttempts: null, timePerQuestionSeconds: null })!
    expect(diffSnapshots(null, snapshot).map(r => r.after)).toEqual(['—', '—', '—', '—'])
  })
})
