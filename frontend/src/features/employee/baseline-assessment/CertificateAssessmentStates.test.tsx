import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { readAttempt, readModuleHistory, readSkillScope, type SkillScopeHistory } from './baselineApi'
import { usePathwayAssessmentStates } from './usePathwayAssessmentStates'
import { submissionId, uiAttempt, uiPathway } from '../../../../system-tests/support/wf05UiFixtures'

vi.mock('./baselineApi', async original => ({ ...await original<typeof import('./baselineApi')>(), readSkillScope: vi.fn(), readAttempt: vi.fn(), readModuleHistory: vi.fn() }))
const clients: QueryClient[] = []
const plan = () => { const value = uiPathway(); value.steps = [value.steps[2]]; return value }
const target = () => ({ selectionId: plan().selectionId, selectionRevision: 4, stepId: 'concurrency', certificateSubmissionId: submissionId })
const history = (changes: Partial<SkillScopeHistory> = {}): SkillScopeHistory => ({ scope: { skillId: 'concurrency', knowledgeLevel: 'ADVANCED', skillVersion: 'v1' },
  items: [], activeAttempts: [], totalAttempts: 0, unresolvedAttempts: 0, page: 0, pageSize: 20, hasMore: false,
  previousAttemptId: null, maxAttempts: 10, retakeAvailableAt: null, policyIssue: null, observedAt: '2026-12-11T00:00:00Z', ...changes })
function mount(value = plan(), preview = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }); clients.push(client)
  const wrapper = ({ children }: { children: ReactNode }) => <WorkspaceSessionContext.Provider value={{ identity: { organizationId: 'ui-org', accountId: 'ui-learner', email: 'fixture@example.test', fullName: 'Fixture', organizationName: 'Test', roles: ['EMPLOYEE'] }, onSignOut: async () => {} }}><QueryClientProvider client={client}>{children}</QueryClientProvider></WorkspaceSessionContext.Provider>
  const hook = renderHook(() => usePathwayAssessmentStates(value, preview), { wrapper })
  return { ...hook, step: value.steps[0] }
}
beforeEach(() => { vi.resetAllMocks(); vi.mocked(readSkillScope).mockResolvedValue(history()); vi.mocked(readModuleHistory).mockResolvedValue([]) })
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()) })

it('approval alone is not an assessment pass and reading never requests module history', async () => {
  const { result, step } = mount()
  await waitFor(() => expect(result.current(step)).toBe('notStarted'))
  expect(readModuleHistory).not.toHaveBeenCalled(); expect(readAttempt).not.toHaveBeenCalled()
})
it('searches paginated shared history for the exact approved submission and reads its frozen outcome', async () => {
  const foreign = uiAttempt({ ...target(), certificateSubmissionId: 'other-submission' }, 'passed', 'foreign')
  const exact = uiAttempt(target(), 'passed', 'exact')
  vi.mocked(readSkillScope).mockImplementation(async (_locator, _signal, page = 0) => history(page === 0 ? { items: [foreign], hasMore: true } : { items: [exact], page }))
  vi.mocked(readAttempt).mockResolvedValue(exact)
  const { result, step } = mount()
  await waitFor(() => expect(result.current(step)).toBe('passed'))
  expect(readAttempt).toHaveBeenCalledTimes(1); expect(readAttempt).toHaveBeenCalledWith('exact', expect.any(AbortSignal))
  expect(readSkillScope).toHaveBeenCalledWith({ skillId: 'concurrency', knowledgeLevel: 'ADVANCED', skillVersion: 'v1' }, expect.any(AbortSignal), 1)
})
it.each(['failed', 'prerequisites', 'veto', 'active'] as const)('classifies certificate outcome %s through the shared classifier', async outcome => {
  const attempt = uiAttempt(target(), outcome)
  vi.mocked(readSkillScope).mockResolvedValue(history({ items: [attempt] })); vi.mocked(readAttempt).mockResolvedValue(attempt)
  const { result, step } = mount()
  await waitFor(() => expect(result.current(step)).toBe(outcome === 'active' ? 'inProgress' : outcome))
})
it.each([{ selectionId: 'different' }, { selectionRevision: 3 }, { stepId: 'different' }, { certificateSubmissionId: 'different' }])('ignores a non-matching certificate context %j', async change => {
  vi.mocked(readSkillScope).mockResolvedValue(history({ items: [uiAttempt({ ...target(), ...change })] }))
  const { result, step } = mount()
  await waitFor(() => expect(result.current(step)).toBe('notStarted'))
  expect(readAttempt).not.toHaveBeenCalled()
})
it('does not accept a different context returned by the exact-attempt endpoint', async () => {
  vi.mocked(readSkillScope).mockResolvedValue(history({ items: [uiAttempt(target())] }))
  vi.mocked(readAttempt).mockResolvedValue(uiAttempt({ ...target(), certificateSubmissionId: 'stale' }))
  const { result, step } = mount()
  await waitFor(() => expect(result.current(step)).toBe('unavailable'))
})
it.each(['PENDING', 'REJECTED'] as const)('does not load assessment eligibility for %s certificate evidence', async status => {
  const value = plan(); value.steps[0].certificateProgress!.status = status
  const { result, step } = mount(value)
  expect(result.current(step)).toBeNull(); expect(readSkillScope).not.toHaveBeenCalled()
})
it.each([true, false])('preview/archive remains read-only (preview=%s)', preview => {
  const value = plan(); value.archived = !preview
  const { result, step } = mount(value, preview)
  expect(result.current(step)).toBeNull(); expect(readSkillScope).not.toHaveBeenCalled()
})
