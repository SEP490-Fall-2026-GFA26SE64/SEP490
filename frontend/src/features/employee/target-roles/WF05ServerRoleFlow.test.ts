import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'
import { chooseCurrentRole, currentRoles, prepareRoleChoice, readRoleFlow } from './currentRoleFlowApi'
vi.mock('../../../shared/api/workspaceFetch', () => ({ workspaceFetch: vi.fn() }))
const role = { id: 'R1', code: 'R1', name: 'Role', scope: 'Scope', jobPositionId: 'J1', jobPositionName: 'Job', catalogVersion: 'v1', fingerprint: 'a'.repeat(64), levels: [{ id: 'ACTUAL-MEMBER-ID', code: 'L', name: 'Level', rank: 1, context: 'Context', attainmentRule: 'ALL', duration: '3 months', skills: [{ id: 'A', code: 'A', name: 'A', requiredKnowledgeLevels: ['FOUNDATION'], mandatory: true }] }] }
// Current flow also reads assignment/catalog context. Each HTTP call gets a fresh body;
// sharing one Response would accidentally test an already-consumed body fallback.
function selectionResponse(value: unknown, status = 200) {
  vi.mocked(workspaceFetch).mockImplementation(async (input, init) => {
    if (input === '/api/v1/employee/target-role-selection') {
      if (value instanceof Error) throw value
      return new Response(JSON.stringify(value), { status })
    }
    if (input === '/api/v1/workspace-auth/current') return Response.json({ email: 'employee@wf05.test', organizationId: 'org-wf05', roles: ['EMPLOYEE'] })
    if (input === '/api/v1/employee/target-roles' && init?.method === 'GET') return Response.json([role])
    return Response.json({ code: 'NOT_FOUND' }, { status: 404 })
  })
}
beforeEach(() => { vi.stubEnv('VITE_LOCAL_BASELINE_DEMO_ENABLED', 'false'); vi.mocked(workspaceFetch).mockReset() })
afterEach(() => { localStorage.clear(); vi.unstubAllEnvs() })
it('WF05 regression: the Role catalog retains server member-Level IDs without reconstruction or numeric targets', async () => {
  vi.mocked(workspaceFetch).mockResolvedValue(new Response(JSON.stringify([role]), { status: 200 }))
  const result = await currentRoles()
  expect(result[0].levels[0].id).toBe('ACTUAL-MEMBER-ID')
  expect(result[0].levels[0].skills[0].requiredKnowledgeLevels).toEqual(['FOUNDATION'])
  expect(result[0].levels[0].skills[0].requiredScore).toBeUndefined()
  expect(workspaceFetch).toHaveBeenCalledTimes(1)
  expect(workspaceFetch).toHaveBeenCalledWith('/api/v1/employee/target-roles', expect.objectContaining({ method: 'GET' }))
})
it('WF05 regression: server selection/readiness/target lock remain authoritative despite browser selection keys', async () => {
  localStorage.setItem('alg_employee_active_role_employee@wf05.test', JSON.stringify({ roleId: 'FAKE', levelId: 'FAKE' }))
  const selected = { selectionId: 'SERVER-SELECTION', role, revision: 4, selectedAt: '2026-11-16T00:00:00Z', available: true, levelId: 'ACTUAL-MEMBER-ID' }
  selectionResponse({ selection: selected, progress: { state: 'BASELINE_REQUIRED', requiredCount: 1, coveredCount: 0, attemptId: null, baselineVersion: 1 }, placement: null, targetLocked: true })
  const result = await readRoleFlow()
  expect(result.selection?.selectionId).toBe('SERVER-SELECTION')
  expect(result.selection?.levelId).toBe('ACTUAL-MEMBER-ID')
  expect(result.progress.state).toBe('BASELINE_REQUIRED')
  expect(result.targetLocked).toBe(true)
  expect(vi.mocked(workspaceFetch).mock.calls.filter(([url]) => url === '/api/v1/employee/target-role-selection')).toHaveLength(1)
})
it('WF05 regression: denied selection propagates its server conflict without local success or browser writes', async () => {
  const before = localStorage.length
  selectionResponse({ code: 'TARGET_ROLE_LEVEL_LOCKED' }, 409)
  const command = prepareRoleChoice('R1', 'CURRENT', 'ACTUAL-MEMBER-ID')
  await expect(chooseCurrentRole(command)).rejects.toMatchObject({ code: 'TARGET_ROLE_LEVEL_LOCKED', status: 409 })
  expect(localStorage.length).toBe(before)
  expect(workspaceFetch).toHaveBeenCalledWith('/api/v1/employee/target-role-selection', expect.objectContaining({ method: 'PUT', body: command.body, headers: expect.objectContaining({ 'Idempotency-Key': command.key }) }))
})
it('WF05 regression: unavailable server state remains an error rather than fabricated READY', async () => {
  selectionResponse(new Error('offline'))
  await expect(readRoleFlow()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
})
it.each([403, 409, 500])('WF05 regression: selection HTTP %i never becomes an unlocked local view', async status => {
  localStorage.setItem('alg_employee_active_role_employee@wf05.test', JSON.stringify({ roleId: 'R1', levelId: 'ACTUAL-MEMBER-ID' }))
  selectionResponse({ code: 'SERVER_DENIED' }, status)
  await expect(readRoleFlow()).rejects.toMatchObject({ code: 'SERVER_DENIED', status })
})
it('WF05 regression: malformed server state remains unavailable', async () => {
  selectionResponse({ selection: null, progress: { state: 'READY' } })
  await expect(readRoleFlow()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
})
