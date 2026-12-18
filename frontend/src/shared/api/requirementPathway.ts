import { request, type PendingPathwayCommand } from './initialPathway'
export const rulePathwaysEnabled = import.meta.env.VITE_LOCAL_BASELINE_DEMO_ENABLED !== 'true'
export type KnowledgeLevel = 'FOUNDATION' | 'INTERMEDIATE' | 'ADVANCED'
export interface PathwayTiming { state: string; durationMonths: number | null; startedAt: string | null; deadlineAt: string | null; completedAt: string | null; onTime: boolean | null; observedAt: string }
function timing(value: unknown): PathwayTiming { const v = object(value); return { state: oneOf(v.state, ['NOT_STARTED', 'LEGACY_UNTIMED', 'IN_PROGRESS', 'OVERDUE', 'COMPLETED'] as const), durationMonths: nullable(v.durationMonths, count), startedAt: nullable(v.startedAt, timestamp), deadlineAt: nullable(v.deadlineAt, timestamp), completedAt: nullable(v.completedAt, timestamp), onTime: nullable(v.onTime, bool), observedAt: timestamp(v.observedAt) } }
export interface RuleRequirement { skillId: string; skillName: string; knowledgeLevel: KnowledgeLevel; skillVersion: string | null; outcomeCodes: string[]; provision: 'MODULE_ONLY' | 'CERTIFICATE_ONLY' | 'UNCONFIGURED' }
export interface RuleModuleOption { moduleId: string; moduleRevision: number; contentVersion: string; title: string; startedAt: string | null; completedAt: string | null }
export interface RuleCertificate { id: string; version: string; name: string; referenceUrl: string; description?: string }
export interface RuleStep { id: string; requirement: RuleRequirement; kind: 'REQUIRED' | 'PARALLEL_SUPPLEMENT'; state: 'NEEDS_SUPPLEMENTATION' | 'NEEDS_EXPERT_ACTION' | 'IN_PROGRESS' | 'FULFILLED' | 'ASSESSED_SATISFIED' | 'BYPASSED'; reason: string; fulfilledEvidenceId: string | null; options: RuleModuleOption[]; certificate: RuleCertificate | null; certificateProgress?: { submissionId: string; status: 'PENDING' | 'APPROVED' | 'REJECTED' } | null; learningLocked: boolean; assessmentLocked?: boolean; sourceBypassId?: string | null; bypassOrigin?: { requestId: string; roleName: string; levelName: string } | null }
export interface RuleDependency { prerequisiteStepId: string; dependentStepId: string; attemptId: string; groupId: string }
export interface RulePathway { requestId: string; selectionId: string; selectionRevision: number; roleId: string; roleName: string; levelId: string; levelName: string; generationStatus: string; reviewStatus: string; reasonCode: string | null; revision: number | null; contentHash: string | null; archived: boolean; targetReleased: boolean; steps: RuleStep[]; dependencies: RuleDependency[]; timing?: PathwayTiming | null }
export interface RulePreview { selectionId: string; selectionRevision: number; roleId: string; levelId: string; inputHash: string; baselineRequired: boolean; required: RuleRequirement[]; parallelCount: number; currentRequestId: string | null }
export interface RuleReviewSummary { requestId: string; learnerId: string; learnerName: string; roleName: string; levelName: string; generationStatus: string; reviewStatus: string; reasonCode: string | null; revision: number | null; contentHash: string | null }
export interface RuleValidation { revision: number; contentHash: string | null; valid: boolean; issues: { stepId: string | null; reason: string; blocking: boolean; moduleId?: string | null; moduleRevision?: number | null }[] }
export interface RuleCandidate { stepId: string; module: RuleModuleOption & { outcomeCodes: string[]; skillVersion: string } }
export interface RuleRelatedModule { skillId: string; knowledgeLevel: KnowledgeLevel; module: RuleCandidate['module'] }
export interface RuleModuleSelection { stepId: string; options: { moduleId: string; moduleRevision: number; contentVersion: string }[]; certificateIncluded?: boolean }
export interface RuleReviewDuration { state: 'ESTIMATED' | 'STARTED' | 'LEGACY_UNTIMED' | 'UNAVAILABLE'; durationMonths: number | null }
export interface RuleReviewDetail { duration?: RuleReviewDuration; status: RuleReviewSummary; plan: { steps: RuleStep[]; dependencies: RuleDependency[] }; validation: RuleValidation; archived: boolean; candidates: RuleCandidate[]; related: RuleRelatedModule[]; reorderableStepIds: string[]; bypassableStepIds?: string[]; certificateCandidates?: {stepId:string;certificate:RuleCertificate}[] }
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error(); return v as Record<string, unknown> }
function text(v: unknown): string { if (typeof v !== 'string' || !v.trim()) throw Error(); return v }
function count(v: unknown): number { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw Error(); return v }
function bool(v: unknown): boolean { if (typeof v !== 'boolean') throw Error(); return v }
function nullable<T>(v: unknown, parse: (v: unknown) => T): T | null { return v === null ? null : parse(v) }
function list<T>(v: unknown, parse: (v: unknown) => T): T[] { if (!Array.isArray(v) || v.length > 100000) throw Error(); return v.map(parse) }
function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T { const value = text(v); if (!allowed.includes(value as T)) throw Error(); return value as T }
function timestamp(v: unknown): string { const value = text(v); if (!Number.isFinite(Date.parse(value))) throw Error(); return value }
function requirement(v: unknown): RuleRequirement {
  const r = object(v), provision = oneOf(r.provision, ['MODULE_ONLY', 'CERTIFICATE_ONLY', 'UNCONFIGURED'] as const)
  const skillVersion = nullable(r.skillVersion, text), outcomeCodes = [] as string[]
  if (provision !== 'UNCONFIGURED' && (!skillVersion)) throw Error()
  return { skillId: text(r.skillId), skillName: text(r.skillName), knowledgeLevel: oneOf(r.knowledgeLevel, ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'] as const), skillVersion, outcomeCodes, provision }
}
function certificate(v: unknown): RuleCertificate { const c = object(v), url = new URL(text(c.referenceUrl)); if (url.protocol !== 'https:' || url.username || url.password) throw Error(); return { id: text(c.id), version: text(c.version), name: text(c.name), referenceUrl: url.href, description: c.description == null ? '' : typeof c.description === 'string' && c.description.length <= 6000 ? c.description : (() => { throw Error() })() } }
export const parseRuleRequirement = requirement
export const parseRuleCertificate = certificate
export const parseRulePathway = (v: unknown) => pathway(v)
function step(v: unknown, review = false): RuleStep {
  const s = object(v)
  const origin = s.bypassOrigin == null ? null : object(s.bypassOrigin)
  const progress = s.certificateProgress == null ? null : object(s.certificateProgress)
  return { id: text(s.id), requirement: requirement(s.requirement), kind: oneOf(s.kind, ['REQUIRED', 'PARALLEL_SUPPLEMENT'] as const), state: oneOf(s.state, ['NEEDS_SUPPLEMENTATION', 'NEEDS_EXPERT_ACTION', 'IN_PROGRESS', 'FULFILLED', 'ASSESSED_SATISFIED', 'BYPASSED'] as const), reason: text(s.reason), fulfilledEvidenceId: nullable(s.fulfilledEvidenceId, text),
    options: list(s.options, v => { const o = object(v), revision = count(o.moduleRevision); if (!revision) throw Error(); return { moduleId: text(o.moduleId), moduleRevision: revision, contentVersion: text(o.contentVersion), title: text(o.title), startedAt: nullable(o.startedAt ?? null, timestamp), completedAt: nullable(o.completedAt ?? null, timestamp) } }),
    certificate: nullable(s.certificate, certificate), certificateProgress: progress ? { submissionId: text(progress.submissionId), status: oneOf(progress.status, ['PENDING', 'APPROVED', 'REJECTED'] as const) } : null, learningLocked: review || bool(s.learningLocked), assessmentLocked: review || bool(s.assessmentLocked ?? s.learningLocked), sourceBypassId: nullable(s.sourceBypassId ?? null, text), bypassOrigin: origin ? { requestId: text(origin.requestId), roleName: text(origin.roleName), levelName: text(origin.levelName) } : null }
}
function dependency(v: unknown): RuleDependency { const d = object(v); return { prerequisiteStepId: text(d.prerequisiteStepId), dependentStepId: text(d.dependentStepId), attemptId: text(d.attemptId), groupId: text(d.groupId) } }
function pathway(v: unknown): RulePathway | null {
  if (v === null) return null
  const p = object(v)
  return { requestId: text(p.requestId), selectionId: text(p.selectionId), selectionRevision: count(p.selectionRevision), roleId: text(p.roleId), roleName: text(p.roleName), levelId: text(p.levelId), levelName: text(p.levelName), generationStatus: text(p.generationStatus), reviewStatus: text(p.reviewStatus), reasonCode: nullable(p.reasonCode, text), revision: nullable(p.revision, count), contentHash: nullable(p.contentHash, text), archived: bool(p.archived), targetReleased: bool(p.targetReleased), timing: p.timing == null ? null : timing(p.timing), steps: list(p.steps, v => step(v)), dependencies: list(p.dependencies, dependency) }
}
// Spring's Optional.empty current view is HTTP200 with no body. Only this nullable read permits it.
export const readRulePathway = (id?: string | null, signal?: AbortSignal) => request(id ? 'employee/pathways/' + encodeURIComponent(id) : 'employee/pathway', pathway, { signal }, !id)
export interface PathwayHistoryItem { requestId: string; roleName: string; levelName: string; jobPositionName: string | null; state: 'COMPLETED' | 'CANCELLED'; endedAt: string; timing: PathwayTiming }
export const readPathwayHistory = (page: number, signal?: AbortSignal) => request(`employee/pathways/history?offset=${(page - 1) * 12}&limit=12`, value => {
  const p = object(value)
  return { total: count(p.total), items: list(p.items, value => {
    const item = object(value)
    return { requestId: text(item.requestId), roleName: text(item.roleName), levelName: text(item.levelName), jobPositionName: nullable(item.jobPositionName, text), state: oneOf(item.state, ['COMPLETED', 'CANCELLED'] as const), endedAt: timestamp(item.endedAt), timing: timing(item.timing) } satisfies PathwayHistoryItem
  }) }
}, { signal })
export interface BypassedGap { bypassId: string; sourceRequestId: string; roleName: string; levelName: string; requirement: RuleRequirement; reason: string; expertId: string; decidedAt: string; achieved: boolean; options: { moduleId: string; moduleRevision: number; title: string }[]; certificate: RuleCertificate | null }
export const readBypassedGaps = (signal?: AbortSignal) => request('employee/bypassed-gaps', value => list(value, item => {
  const gap = object(item)
  return { bypassId: text(gap.bypassId), sourceRequestId: text(gap.sourceRequestId), roleName: text(gap.roleName), levelName: text(gap.levelName), requirement: requirement(gap.requirement), reason: text(gap.reason), expertId: text(gap.expertId), decidedAt: timestamp(gap.decidedAt), achieved: bool(gap.achieved), options: list(gap.options, item => { const option = object(item); return { moduleId: text(option.moduleId), moduleRevision: count(option.moduleRevision), title: text(option.title) } }), certificate: nullable(gap.certificate, certificate) } satisfies BypassedGap
}), { signal })
export const readRulePreview = (roleId: string, levelId: string, signal?: AbortSignal) => request('employee/role-gaps?roleId=' + encodeURIComponent(roleId) + '&levelId=' + encodeURIComponent(levelId), v => { const p = object(v); return { selectionId: text(p.selectionId), selectionRevision: count(p.selectionRevision), roleId: text(p.roleId), levelId: text(p.levelId), inputHash: text(p.inputHash), baselineRequired: bool(p.baselineRequired), required: list(p.required, requirement), parallelCount: count(p.parallelCount), currentRequestId: nullable(p.currentRequestId, text) } satisfies RulePreview }, { signal })
export const ruleConfirmation = (p: RulePreview): PendingPathwayCommand => ({ path: 'employee/initial-pathway-requests', key: crypto.randomUUID(), body: JSON.stringify({ roleId: p.roleId, levelId: p.levelId, expectedSelectionId: p.selectionId, expectedSelectionRevision: p.selectionRevision, expectedInputHash: p.inputHash }) })
function summary(v: unknown): RuleReviewSummary { const s = object(v); return { requestId: text(s.requestId), learnerId: text(s.learnerId), learnerName: text(s.learnerName), roleName: text(s.roleName), levelName: text(s.levelName), generationStatus: text(s.generationStatus), reviewStatus: text(s.reviewStatus), reasonCode: nullable(s.reasonCode, text), revision: nullable(s.revision, count), contentHash: nullable(s.contentHash, text) } }
function validation(v: unknown): RuleValidation { const r = object(v); return { revision: count(r.revision), contentHash: nullable(r.contentHash, text), valid: bool(r.valid), issues: list(r.issues, v => { const i = object(v); return { stepId: nullable(i.stepId, text), reason: text(i.reason), blocking: bool(i.blocking), ...(i.moduleId == null ? {} : { moduleId: text(i.moduleId), moduleRevision: count(i.moduleRevision) }) } }) } }
export const readRuleReviewQueue = (offset: number, signal?: AbortSignal) => request(`expert/initial-pathways?offset=${offset}&limit=20`, v => list(v, summary), { signal })
function candidate(v: unknown): RuleCandidate { const c = object(v), m = object(c.module); return { stepId: text(c.stepId), module: { moduleId: text(m.moduleId), moduleRevision: count(m.moduleRevision), contentVersion: text(m.contentVersion), title: text(m.title), outcomeCodes: list(m.outcomeCodes, text), skillVersion: text(m.skillVersion), startedAt: null, completedAt: null } } }
function related(v: unknown): RuleRelatedModule { const r = object(v); return { skillId: text(r.skillId), knowledgeLevel: oneOf(r.knowledgeLevel, ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'] as const), module: candidate({ stepId: 'related', module: r.module }).module } }
function reviewDuration(value: unknown): RuleReviewDuration { const d = object(value); return { state: oneOf(d.state, ['ESTIMATED', 'STARTED', 'LEGACY_UNTIMED', 'UNAVAILABLE'] as const), durationMonths: nullable(d.durationMonths, count) } }
export const readRuleReview = (id: string, signal?: AbortSignal) => request('expert/initial-pathways/' + encodeURIComponent(id), v => { const d = object(v), p = object(d.plan); return { duration: d.duration == null ? undefined : reviewDuration(d.duration), status: summary(d.status), plan: { steps: list(p.steps, v => step(v, true)), dependencies: list(p.dependencies, dependency) }, validation: validation(d.validation), archived: bool(d.archived), candidates: list(d.candidates, candidate), related: list(d.related ?? [], related), reorderableStepIds: list(d.reorderableStepIds ?? [], text), bypassableStepIds: list(d.bypassableStepIds ?? [], text), certificateCandidates: list(d.certificateCandidates ?? [], value => {const c=object(value);return {stepId:text(c.stepId),certificate:certificate(c.certificate)}}) } satisfies RuleReviewDetail }, { signal })
export const moduleSelectionBody = (detail: RuleReviewDetail, selections: RuleModuleSelection[], stepOrder?: string[]) => ({ ...(stepOrder ? { stepOrder } : {}), expected: { revision: detail.status.revision, contentHash: detail.status.contentHash }, selections })
export const moduleSelectionCommand = (id: string, detail: RuleReviewDetail, selections: RuleModuleSelection[], stepOrder?: string[]): PendingPathwayCommand => ({ path: `expert/initial-pathways/${encodeURIComponent(id)}/module-selection`, key: crypto.randomUUID(), body: JSON.stringify(moduleSelectionBody(detail, selections, stepOrder)) })
export const checkModuleSelection = (id: string, detail: RuleReviewDetail, selections: RuleModuleSelection[], stepOrder?: string[]) => request(`expert/initial-pathways/${encodeURIComponent(id)}/module-selection/check`, v => validation(object(v).validation), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(moduleSelectionBody(detail, selections, stepOrder)) })
export function ruleReviewCommand(id: string, detail: RuleReviewDetail, action: 'confirmation' | 'refresh' | 'bypasses' | 'rejection', stepId?: string, reason?: string): PendingPathwayCommand {
  const expected = { revision: detail.status.revision, contentHash: detail.status.contentHash }
  return { path: `expert/initial-pathways/${encodeURIComponent(id)}/${action}`, key: crypto.randomUUID(), body: JSON.stringify(action === 'bypasses' ? { expected, stepId, reason } : action === 'rejection' ? { expected, reason } : expected) }
}
