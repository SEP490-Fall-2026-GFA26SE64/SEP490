import { PathwayError, request, type PendingPathwayCommand } from './initialPathway'
import { workspaceFetch } from './workspaceFetch'
import { parseRuleCertificate, parseRuleRequirement, type KnowledgeLevel, type RuleCertificate, type RuleRequirement } from './requirementPathway'
export interface CertificateDefinition { id: string; version: string; skillId: string; skillName: string; knowledgeLevel: KnowledgeLevel; skillVersion: string; outcomeCodes: string[]; description?: string; name: string; referenceUrl: string; status: string; authoredBy: string; authoredAt: string }
export interface CertificateSubmission { learnerName: string | null; id: string; requestId: string; stepId: string; learnerId: string; revision: number; status: 'PENDING' | 'APPROVED' | 'REJECTED'; requirement: RuleRequirement; certificate: RuleCertificate; evidenceKind: 'LINK' | 'PDF' | 'IMAGE'; link: string | null; filename: string | null; mediaType: string | null; byteSize: number | null; submittedAt: string; replacesSubmissionId: string | null; decision: { decision: string; reason: string; expertId: string; decidedAt: string } | null }
export interface CertificateUpload { assetId: string; filename: string; mediaType: string; byteSize: number; sha256: string }
export interface CertificateExpected { revision: number; contentHash: string; stepId: string }
export interface PendingCertificateUpload { requestId: string; expected: CertificateExpected; file: File; sha256: string; key: string }
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error(); return v as Record<string, unknown> }
function text(v: unknown): string { if (typeof v !== 'string' || !v.trim()) throw Error(); return v }
function count(v: unknown): number { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw Error(); return v }
function nullable<T>(v: unknown, parse: (v: unknown) => T): T | null { return v === null ? null : parse(v) }
function list<T>(v: unknown, parse: (v: unknown) => T): T[] { if (!Array.isArray(v) || v.length > 100) throw Error(); return v.map(parse) }
function date(v: unknown): string { const result = text(v); if (!Number.isFinite(Date.parse(result))) throw Error(); return result }
function submission(v: unknown): CertificateSubmission {
  const s = object(v), status = text(s.status), evidenceKind = text(s.evidenceKind)
  if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status) || !['LINK', 'PDF', 'IMAGE'].includes(evidenceKind)) throw Error()
  const link = nullable(s.link, text), filename = nullable(s.filename, text), mediaType = nullable(s.mediaType, text), byteSize = nullable(s.byteSize, count)
  if (evidenceKind === 'LINK' ? !link || new URL(link).protocol !== 'https:' || filename !== null : link !== null || !filename || !mediaType || !byteSize || byteSize > 10485760) throw Error()
  return { learnerName: s.learnerName == null ? null : text(s.learnerName), id: text(s.id), requestId: text(s.requestId), stepId: text(s.stepId), learnerId: text(s.learnerId), revision: count(s.revision), status: status as CertificateSubmission['status'], requirement: parseRuleRequirement(s.requirement), certificate: parseRuleCertificate(s.certificate), evidenceKind: evidenceKind as CertificateSubmission['evidenceKind'], link, filename, mediaType, byteSize, submittedAt: date(s.submittedAt), replacesSubmissionId: nullable(s.replacesSubmissionId, text), decision: nullable(s.decision, v => { const d = object(v); return { decision: text(d.decision), reason: d.decision === 'APPROVED' && d.reason === '' ? '' : text(d.reason), expertId: text(d.expertId), decidedAt: date(d.decidedAt) } }) }
}
export const readCertificates = (offset: number, signal?: AbortSignal, search = '', level = '') => request(`expert/certificates?offset=${offset}&limit=20&q=${encodeURIComponent(search)}&level=${encodeURIComponent(level)}`, v => list(v, v => { const d = object(v), reference = parseRuleCertificate(d), knowledgeLevel = text(d.knowledgeLevel); if (!['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'].includes(knowledgeLevel)) throw Error(); return { ...reference, skillId: text(d.skillId), skillName: text(d.skillName), knowledgeLevel: knowledgeLevel as KnowledgeLevel, skillVersion: text(d.skillVersion), outcomeCodes: list(d.outcomeCodes, text), status: text(d.status), authoredBy: text(d.authoredBy), authoredAt: date(d.authoredAt) } satisfies CertificateDefinition }), { signal })
export const createCertificateCommand = (value: { skillId: string; knowledgeLevel: KnowledgeLevel; name: string; description: string; referenceUrl: string; expectedSkillVersion: string; replacesDefinitionId?: string | null }): PendingPathwayCommand => ({ path: 'expert/certificates', key: crypto.randomUUID(), body: JSON.stringify(value) })
export const sendCertificateDefinition = (command: PendingPathwayCommand) => request(command.path, v => { const value = object(v); return { id: text(value.id) } }, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': command.key }, body: command.body })
export const readCertificateHistory = (requestId: string, stepId: string, offset = 0, signal?: AbortSignal) => request(`employee/pathways/${encodeURIComponent(requestId)}/certificate-submissions?stepId=${encodeURIComponent(stepId)}&offset=${offset}&limit=20`, v => list(v, submission), { signal })
export const readCertificateReviewQueue = (offset: number, signal?: AbortSignal, status: 'PENDING' | 'REVIEWED' = 'PENDING') => request(`expert/certificate-submissions?offset=${offset}&limit=20&status=${status}`, v => list(v, submission), { signal })
export const readCertificateReview = (id: string, signal?: AbortSignal) => request('expert/certificate-submissions/' + encodeURIComponent(id), submission, { signal })
export const sendCertificateSubmission = (command: PendingPathwayCommand) => request(command.path, submission, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': command.key }, body: command.body })
export const prepareCertificateSubmission = (requestId: string, expected: CertificateExpected, link: string | null, assetId: string | null, replacesSubmissionId: string | null): PendingPathwayCommand => ({ path: `employee/pathways/${encodeURIComponent(requestId)}/certificate-submissions`, key: crypto.randomUUID(), body: JSON.stringify({ expected, link, assetId, replacesSubmissionId }) })
export const prepareCertificateDecision = (s: CertificateSubmission, decision: 'APPROVED' | 'REJECTED', reason: string): PendingPathwayCommand => ({ path: `expert/certificate-submissions/${encodeURIComponent(s.id)}/decision`, key: crypto.randomUUID(), body: JSON.stringify({ expectedRevision: s.revision, decision, reason }) })
export const certificateFilePath = (id: string, expert = false) => `/api/v1/${expert ? 'expert' : 'employee'}/certificate-submissions/${encodeURIComponent(id)}/file`
const evidenceMediaTypes = ['application/pdf', 'image/png', 'image/jpeg']
/** Reads private certificate evidence as a Blob so it can be previewed inline without changing the attachment-only download endpoint. */
export async function readCertificateFile(id: string, expert: boolean, signal?: AbortSignal): Promise<Blob> {
  let response: Response
  try { response = await (import.meta.env.VITE_LOCAL_BASELINE_DEMO_ENABLED === 'true' ? fetch : workspaceFetch)(certificateFilePath(id, expert), { credentials: 'same-origin', cache: 'no-store', signal }) }
  catch (cause) { if (signal?.aborted) throw cause; throw new PathwayError('NETWORK_ERROR') }
  if (!response.ok) {
    let code = response.status === 401 ? 'UNAUTHENTICATED' : response.status === 403 ? 'FORBIDDEN' : 'UNAVAILABLE'
    try { const body: unknown = await response.json(); if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'string') code = body.code } catch { /* keep status-derived code */ }
    throw new PathwayError(code, response.status)
  }
  const mediaType = (response.headers.get('Content-Type') ?? '').split(';')[0].trim().toLowerCase()
  if (!evidenceMediaTypes.includes(mediaType)) throw new PathwayError('INVALID_RESPONSE', response.status)
  const bytes = await response.arrayBuffer()
  return new Blob([bytes], { type: mediaType })
}
export async function uploadCertificate(command: PendingCertificateUpload): Promise<CertificateUpload> {
  const form = new FormData(); form.set('file', command.file); form.set('revision', String(command.expected.revision)); form.set('contentHash', command.expected.contentHash); form.set('stepId', command.expected.stepId); form.set('sha256', command.sha256)
  return request(`employee/pathways/${encodeURIComponent(command.requestId)}/certificate-uploads`, v => { const a = object(v); return { assetId: text(a.assetId), filename: text(a.filename), mediaType: text(a.mediaType), byteSize: count(a.byteSize), sha256: text(a.sha256) } }, { method: 'POST', headers: { 'Idempotency-Key': command.key }, body: form })
}
