import type { RulePathway, RuleStep } from '../../src/shared/api/requirementPathway'
import type { BaselineAttempt } from '../../src/features/employee/baseline-assessment/baselineApi'

export const selectionId = '11111111-1111-4111-8111-111111111111'
export const submissionId = '22222222-2222-4222-8222-222222222222'
const date = '2026-12-11T00:00:00Z'
export function uiPathway(): RulePathway {
  const step = (id: string, level: 'FOUNDATION' | 'ADVANCED'): RuleStep => ({
    id, requirement: { skillId: 'java', skillName: 'Java', knowledgeLevel: level, skillVersion: 'v1', outcomeCodes: [], provision: 'MODULE_ONLY' },
    kind: 'REQUIRED', state: level === 'FOUNDATION' ? 'FULFILLED' : 'IN_PROGRESS', reason: 'OFFICIAL_EVIDENCE_ACCEPTED',
    fulfilledEvidenceId: level === 'FOUNDATION' ? 'evidence-foundation' : null, certificate: null, learningLocked: false, assessmentLocked: false,
    options: (level === 'FOUNDATION' ? ['foundation'] : ['advanced-A', 'advanced-B']).map(moduleId => ({ moduleId, moduleRevision: 1,
      contentVersion: 'v1', title: 'Java ' + moduleId, startedAt: null, completedAt: date })),
  })
  return { requestId: '33333333-3333-4333-8333-333333333333', selectionId, selectionRevision: 4,
    roleId: 'java-backend', roleName: 'Java Backend Developer', levelId: 'senior', levelName: 'Senior', generationStatus: 'SUCCEEDED', reviewStatus: 'APPROVED',
    reasonCode: null, revision: 7, contentHash: 'a'.repeat(64), archived: false, targetReleased: false,
    steps: [step('java-foundation', 'FOUNDATION'), step('java-advanced', 'ADVANCED'), {
      id: 'concurrency', requirement: { skillId: 'concurrency', skillName: 'Concurrency', knowledgeLevel: 'ADVANCED', skillVersion: 'v1', outcomeCodes: [], provision: 'CERTIFICATE_ONLY' },
      kind: 'REQUIRED', state: 'IN_PROGRESS', reason: 'CERTIFICATE_APPROVED_FOR_ASSESSMENT', fulfilledEvidenceId: null,
      certificate: { id: 'cert-concurrency', version: 'v1', name: 'Concurrency Certificate', referenceUrl: 'https://example.test/certificate' },
      certificateProgress: { submissionId, status: 'APPROVED' }, options: [], learningLocked: false, assessmentLocked: false,
    }], dependencies: [{ dependentStepId: 'concurrency', prerequisiteStepId: 'java-foundation', attemptId: 'baseline-fixture', groupId: 'foundation' }] }
}

export function uiAttempt(target: BaselineAttempt['target'], outcome: 'passed' | 'failed' | 'prerequisites' | 'veto' | 'active' = 'passed', id = 'paper-fixture'): BaselineAttempt & { target: BaselineAttempt['target'] & { roleName: string } } {
  return { id, target: { ...target, roleName: 'Java Backend Developer' }, purpose: 'SKILL_ASSESSMENT', state: outcome === 'active' ? 'IN_PROGRESS' : 'FINALIZED', revision: 3,
    startedAt: date, deadlineAt: '2026-12-11T00:10:00Z', observedAt: date, finishedAt: outcome === 'active' ? null : date,
    finishReason: outcome === 'active' ? null : 'SUBMITTED', previousAttemptId: null, expired: false, maxQuestions: 2, answeredCount: 2,
    items: [], jobPositionId: 'backend', jobPositionName: 'Backend', roleId: 'java-backend', roleName: 'Java Backend Developer', levelId: 'senior', levelName: 'Senior',
    groups: [{ id: 'main', role: 'MAIN', skillName: 'Java', requirement: { skillId: 'java', knowledgeLevel: 'ADVANCED', outcomeCodes: [] }, totalCount: 1, requiredCorrectCount: 1, mandatoryRequired: false },
      { id: 'prerequisite', role: 'PREREQUISITE', skillName: 'Foundation', requirement: { skillId: 'java', knowledgeLevel: 'FOUNDATION', outcomeCodes: [] }, totalCount: 1, requiredCorrectCount: 1, mandatoryRequired: false }],
    results: outcome === 'active' ? [] : ['main', 'prerequisite'].map(groupId => ({ groupId, correctCount: outcome === 'failed' || groupId === 'prerequisite' && outcome !== 'passed' ? 0 : 1,
      totalCount: 1, mandatorySatisfied: true, passed: outcome !== 'failed' && (groupId === 'main' || outcome === 'passed'), vetoTriggered: groupId === 'prerequisite' && outcome === 'veto', reasons: [] })) }
}
export function rawUiAttempt(value: BaselineAttempt) {
  return { ...value, attemptId: value.id,
    target: { stepId: null, moduleId: null, moduleRevision: null, certificateSubmissionId: null,
      jobPositionId: value.jobPositionId, jobPositionName: value.jobPositionName, roleId: value.roleId, roleName: value.roleName, levelId: value.levelId, levelName: value.levelName, ...value.target },
    questions: value.groups.map((group, index) => ({ position: index + 1, itemVersionId: value.id + '-q-' + index, groupId: group.id,
      prompt: 'Fixture question ' + (index + 1), mandatory: false, options: [{ id: 'A', text: 'A' }, { id: 'B', text: 'B' }],
      selectedOptionId: value.state === 'IN_PROGRESS' ? null : value.results.find(result => result.groupId === group.id)?.passed ? 'A' : 'B' })) }
}
