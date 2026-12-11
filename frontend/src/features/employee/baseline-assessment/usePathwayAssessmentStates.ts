import { useContext } from 'react'
import { useQueries, type Query } from '@tanstack/react-query'
import type { RuleModuleOption, RulePathway, RuleStep } from '../../../shared/api/requirementPathway'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { readAttempt, readModuleHistory, readSkillScope, type BaselineAttempt } from './baselineApi'

export type AssessmentState = 'loading' | 'unavailable' | 'notStarted' | 'inProgress' | 'failed' | 'passed' | 'prerequisites' | 'veto'
const optionKey = (step: RuleStep, option: RuleModuleOption) => `${step.id}:${option.moduleId}:${option.moduleRevision}`
export const targetFor = (pathway: RulePathway, step: RuleStep, option: RuleModuleOption) => ({ selectionId: pathway.selectionId, selectionRevision: pathway.selectionRevision, stepId: step.id, moduleId: option.moduleId, moduleRevision: option.moduleRevision })

/** Read the latest assessment for this approved submission, without creating a new attempt. */
async function readCertificateAssessment(pathway: RulePathway, step: RuleStep, signal: AbortSignal): Promise<BaselineAttempt[]> {
  const { skillId, knowledgeLevel, skillVersion } = step.requirement
  if (!skillVersion || !step.certificateProgress?.submissionId) throw new Error('Missing certificate assessment context')
  const matches = (target: BaselineAttempt['target']) => target.selectionId === pathway.selectionId &&
    target.selectionRevision === pathway.selectionRevision && target.stepId === step.id &&
    target.certificateSubmissionId === step.certificateProgress?.submissionId
  for (let page = 0; page <= 10000; page++) {
    const history = await readSkillScope({ skillId, knowledgeLevel, skillVersion }, signal, page)
    const latest = history.items.find(item => matches(item.target))
    if (latest) {
      const attempt = await readAttempt(latest.id, signal)
      if (attempt.purpose !== 'SKILL_ASSESSMENT' || !matches(attempt.target)) throw new Error('Certificate assessment context mismatch')
      return [attempt]
    }
    if (!history.hasMore) return []
  }
  throw new Error('Certificate assessment history limit')
}

/** Read exact assessment contexts only for completed learning or approved certificates. */
export function usePathwayAssessmentStates(pathway: RulePathway, preview: boolean) {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const options = pathway.steps.flatMap(step => step.options.filter(option => option.completedAt && step.state !== 'BYPASSED').map(option => ({ step, option })))
  const queries = useQueries({ queries: options.map(({ option }) => ({
    queryKey: ['moduleSkillAttempts', identity?.organizationId, identity?.accountId, option.moduleId, option.moduleRevision],
    queryFn: ({ signal }: { signal: AbortSignal }) => readModuleHistory(option.moduleId, option.moduleRevision, signal),
    enabled: !preview && !pathway.archived && Boolean(identity?.accountId), retry: false, staleTime: 0, gcTime: 0,
    refetchInterval: (query: Query<BaselineAttempt[]>) => query.state.data?.some(attempt => attempt.state === 'IN_PROGRESS') ? 5000 : false,
  })) })
  const certificates = pathway.steps.filter(step => step.requirement.provision === 'CERTIFICATE_ONLY' &&
    step.certificateProgress?.status === 'APPROVED' && step.state !== 'BYPASSED')
  const certificateQueries = useQueries({ queries: certificates.map(step => ({
    queryKey: ['certificateSkillAttempts', identity?.organizationId, identity?.accountId, pathway.selectionId,
      pathway.selectionRevision, step.id, step.certificateProgress?.submissionId],
    queryFn: ({ signal }: { signal: AbortSignal }) => readCertificateAssessment(pathway, step, signal),
    enabled: !preview && !pathway.archived && Boolean(identity?.accountId), retry: false, staleTime: 0, gcTime: 0,
    refetchInterval: (query: Query<BaselineAttempt[]>) => query.state.error ? false :
      query.state.data?.some(attempt => attempt.state === 'IN_PROGRESS') ? 5000 : 30000,
  })) })
  const certificateStates = new Map<string, AssessmentState>()
  certificates.forEach((step, index) => {
    const query = certificateQueries[index]
    certificateStates.set(step.id, query.isError ? 'unavailable' : query.isPending ? 'loading' : moduleAssessmentState(query.data ?? [], pathway, step))
  })
  const states = new Map<string, AssessmentState>()
  options.forEach(({ step, option }, index) => {
    const query = queries[index]
    states.set(optionKey(step, option), query.isError ? 'unavailable' : query.isPending ? 'loading' : moduleAssessmentState(query.data ?? [], pathway, step))
  })
  return (step: RuleStep, option?: RuleModuleOption): AssessmentState | null => {
    if (preview || pathway.archived) return null
    if (step.requirement.provision === 'CERTIFICATE_ONLY') return certificateStates.get(step.id) ?? null
    if (step.requirement.provision !== 'MODULE_ONLY') return null
    if (option && !option.completedAt) return null
    if (step.state === 'BYPASSED') return null
    if (option) return option.completedAt ? states.get(optionKey(step, option)) ?? 'loading' : null
    const available = step.options.filter(item => item.completedAt).map(item => states.get(optionKey(step, item)) ?? 'loading')
    const priority: AssessmentState[] = ['passed', 'prerequisites', 'inProgress', 'veto', 'failed', 'unavailable', 'loading', 'notStarted']
    return priority.find(state => available.includes(state)) ?? null
  }
}

/** Minimal attempt shape used for classification; employee attempts and L&D report attempts both satisfy it. */
export interface AttemptOutcomeLike {
  target: { selectionId: string | null; selectionRevision: number; stepId?: string | null }
  state: string
  results: { groupId: string; passed: boolean; vetoTriggered: boolean }[]
  groups: { id: string; role: string }[]
}

/** Same exact-context outcome classification for Pathway, Overview and Profile. */
export function moduleAssessmentState(attempts: AttemptOutcomeLike[], pathway: Pick<RulePathway, 'selectionId' | 'selectionRevision'>, step: Pick<RuleStep, 'id'>): AssessmentState {
  const attempt = attempts.find(item => item.target.selectionId === pathway.selectionId && item.target.selectionRevision === pathway.selectionRevision && item.target.stepId === step.id)
  return !attempt ? 'notStarted' : attempt.state === 'IN_PROGRESS' ? 'inProgress'
    : attempt.results.some(result => attempt.groups.some(group => group.id === result.groupId && group.role === 'MAIN') && !result.passed) ? 'failed'
    : attempt.results.some(result => result.vetoTriggered) ? 'veto'
    : attempt.results.length > 0 && attempt.results.every(result => result.passed && !result.vetoTriggered) ? 'passed'
    : attempt.results.some(result => attempt.groups.some(group => group.id === result.groupId && group.role === 'MAIN') && result.passed)
      && !attempt.results.some(result => result.vetoTriggered) ? 'prerequisites' : 'failed'
}
