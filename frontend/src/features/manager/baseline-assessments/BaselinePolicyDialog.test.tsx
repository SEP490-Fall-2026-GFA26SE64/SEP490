import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BaselinePolicyDialog } from './BaselinePolicyDialog'
import { getPolicyWorkspace, runScopedCommand, type PolicyWorkspace, type ScopeGroup } from './scopedAssessmentPolicyApi'
import { AdaptiveBaselineApiError } from './adaptiveBaselineApi'

// Level comparison values keep their placeholders so the readable "correct · mandatory" wording is asserted.
const LEVEL_COPY: Record<string, string> = {
  'configReview.levelValue': '{c}/{q} correct',
  'configReview.levelValueMandatory': '{c}/{q} correct · {m} mandatory',
  'configReview.unitQuestions': '{n} questions',
  'configReview.unitSeconds': '{n}s',
  'configReview.unitAttempts': '{n} attempts',
  'configReview.unitMinutes': '{n} min',
  'configReview.unitWaitNone': 'No wait',
  'configReview.filterAll': 'All',
  'configReview.filterChanged': 'Changed ({n})',
}
vi.mock('../../../shared/i18n/LanguageContext', () => ({ useTranslation: () => ({ language: 'en', t: (key: string) => LEVEL_COPY[key] ?? key }) }))
vi.mock('./scopedAssessmentPolicyApi', async original => ({ ...await original<typeof import('./scopedAssessmentPolicyApi')>(), getPolicyWorkspace: vi.fn(), runScopedCommand: vi.fn() }))
afterEach(cleanup)
const hash = 'a'.repeat(64)
const group = (skillId: string): ScopeGroup => ({ requirement: { skillId, knowledgeLevel: 'FOUNDATION', outcomeCodes: [] }, skillName: skillId, skillVersion: 'v1', readinessIssues: [] })
function workspace(): PolicyWorkspace {
  const groups = [group('skill-a'), group('skill-b')]
  return { scope: { key: hash, purpose: 'BASELINE', ownerId: 'role', ownerName: 'Role', levelId: 'ALL_ROLE_LEVELS', levelName: 'All Role levels', rank: 0, ready: true, catalogHash: hash, groups, readinessIssues: [],
    memberLevels: [{ id: 'junior', name: 'Junior', rank: 1, groups: [groups[0]], readinessIssues: [] }, { id: 'senior', name: 'Senior', rank: 2, groups, readinessIssues: [] }] },
  draft: null, active: null, activationRevision: 0, versions: [], totalVersions: 0, capacities: [{ knowledgeLevel: 'FOUNDATION', skillCount: 2, maxQuestions: 12, limitingSkills: ['skill-b'] }], maxPaperItems: 20, abandonedDrafts: [], totalAbandonedDrafts: 0, groupCapacities: [] }
}
const policy = (count: number, correct: number, seconds: number) => ({ timeLimitSeconds: null, baselineTiming: { secondsPerQuestion: seconds }, retakeWaitSeconds: 60, maxAttempts: 3, groups: [{ skillId: 'skill-a', knowledgeLevel: 'FOUNDATION' as const, totalCount: count, requiredCorrectCount: correct, mandatoryRequired: false, allWrongVeto: false }] })
beforeEach(() => { vi.mocked(getPolicyWorkspace).mockReset().mockResolvedValue(workspace()); vi.mocked(runScopedCommand).mockReset() })
async function open(initialAction: 'configure' | 'view' = 'configure') {
  const close = vi.fn(), activated = vi.fn()
  render(<BaselinePolicyDialog scopeKey={hash} initialAction={initialAction} onClose={close} onActivated={activated} renderError={() => <p role="alert">Save failed</p>} />)
  if (initialAction === 'configure') await screen.findByLabelText('knowledgeLevel.FOUNDATION questions')
  return { close, activated }
}
const setCount = (value: string) => fireEvent.change(screen.getByLabelText('knowledgeLevel.FOUNDATION questions'), { target: { value } })
const setCorrect = (value: string) => fireEvent.change(screen.getByLabelText('knowledgeLevel.FOUNDATION correct'), { target: { value } })
// Activation is reachable only through the Review step; while editing the gate is the Review button.
const activate = () => screen.getByRole('button', { name: 'baselineConfig.review.open' }) as HTMLButtonElement

it('shows the live paper size per Role level and changes nothing on the server while editing', async () => {
  const { close } = await open(); setCount('8'); setCorrect('6')
  expect(within(screen.getByTestId('baseline-paper-junior')).getByText(/baselineConfig.paperQuestions/)).toBeTruthy()
  expect(screen.getByLabelText('Junior: baselineConfig.paperQuestions')).toBeTruthy()
  expect((screen.getByLabelText('knowledgeLevel.FOUNDATION correct') as HTMLInputElement).value).toBe('6')
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Unsaved changes' })).getByRole('button', { name: 'Discard changes' }))
  expect(close).toHaveBeenCalledWith(false)
  expect(runScopedCommand).not.toHaveBeenCalled()
})
it('marks invalid fields, explains bounds in the error panel and blocks activation', async () => {
  await open(); setCount('13')
  expect(screen.getByLabelText('knowledgeLevel.FOUNDATION questions').getAttribute('aria-invalid')).toBe('true')
  const errors = screen.getByRole('region', { name: 'baselineConfig.checksTitle' })
  expect(within(errors).getByText(/baselineConfig.issues.aboveBank/)).toBeTruthy()
  expect(screen.getByLabelText('knowledgeLevel.FOUNDATION questions').getAttribute('aria-describedby')).toBe('baseline-FOUNDATION-count-issue')
  expect(activate().disabled).toBe(true)
  setCount('5'); setCorrect('6')
  expect(within(screen.getByRole('region', { name: 'baselineConfig.checksTitle' })).getByText(/baselineConfig.issues.aboveCount/)).toBeTruthy()
  expect(screen.getByLabelText('knowledgeLevel.FOUNDATION correct').getAttribute('aria-invalid')).toBe('true')
  expect(activate().disabled).toBe(true)
  expect(screen.queryByText('baselineConfig.blockedReason')).toBeNull()
  expect(screen.queryByRole('columnheader', { name: 'baselineConfig.bank' })).toBeNull()
})
it('blocks activation when a Role level paper exceeds the server limit even if fields are within the bank', async () => {
  await open(); setCount('11'); setCorrect('8')
  // Senior has two Foundation Skills: 22 questions > maxPaperItems 20.
  expect(within(screen.getByTestId('baseline-paper-senior')).getByRole('alert').textContent).toBe('baselineConfig.paperOver')
  expect(activate().disabled).toBe(true)
  setCount('10')
  expect(within(screen.getByTestId('baseline-paper-senior')).queryByRole('alert')).toBeNull()
  expect(activate().disabled).toBe(false)
})
it('a failed Save draft keeps edits and never closes or activates', async () => {
  vi.mocked(runScopedCommand).mockRejectedValue(new AdaptiveBaselineApiError(422, 'POLICY_CONFIGURATION_REQUIRED'))
  const { close } = await open(); setCount('10'); setCorrect('7')
  fireEvent.click(screen.getByRole('button', { name: 'baselineConfig.saveDraft' }))
  await screen.findByText('Save failed')
  expect((screen.getByLabelText('knowledgeLevel.FOUNDATION correct') as HTMLInputElement).value).toBe('7')
  expect(close).not.toHaveBeenCalled()
  expect(runScopedCommand).toHaveBeenCalledTimes(1)
  expect(vi.mocked(runScopedCommand).mock.calls[0][0]).toMatchObject({ kind: 'progress', draftId: null, expectedRevision: 0, expectedActivationRevision: 0 })
})
it('Save & Activate saves first, then activates exactly the saved revision', async () => {
  const { activated } = await open(); setCount('10'); setCorrect('7')
  fireEvent.change(screen.getByLabelText('Seconds per question'), { target: { value: '30' } })
  const saved = workspace()
  saved.draft = { id: 'saved-draft', revision: 2, configuration: policy(10, 7, 30), catalogHash: hash, updatedAt: '2026-11-19T00:00:00Z', editorState: { step: 3, completed: true, levels: [{ knowledgeLevel: 'FOUNDATION', totalCount: 10, requiredCorrectCount: 7 }], timeLimitSeconds: null, timePerQuestionSeconds: 30, retakeWaitSeconds: 60, maxAttempts: 3 } }
  saved.activationRevision = 4
  vi.mocked(runScopedCommand).mockResolvedValueOnce(saved).mockResolvedValueOnce({ ...saved, draft: null })
  fireEvent.click(activate())
  expect(screen.queryByRole('button', { name: 'baselineConfig.review.open' })).toBeNull()
  expect(runScopedCommand).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'baselineConfig.saveActivate' }))
  await waitFor(() => expect(runScopedCommand).toHaveBeenCalledTimes(2))
  expect(vi.mocked(runScopedCommand).mock.calls[0][0]).toMatchObject({ kind: 'progress', editorState: { step: 3, completed: true, timePerQuestionSeconds: 30 } })
  expect(vi.mocked(runScopedCommand).mock.calls[1][0]).toMatchObject({ kind: 'activate', draftId: 'saved-draft', expectedRevision: 2, expectedActivationRevision: 4 })
  await waitFor(() => expect(activated).toHaveBeenCalledTimes(1))
})
it('Save draft in dirty-close persists progress once and closes only after success', async () => {
  const { close } = await open(); setCount('10'); setCorrect('7')
  fireEvent.change(screen.getByLabelText('Seconds per question'), { target: { value: '' } })
  const saved = workspace()
  saved.draft = { id: 'partial-draft', revision: 2, configuration: null, catalogHash: hash, updatedAt: '2026-11-19T00:00:00Z', editorState: { step: 1, completed: false, levels: [{ knowledgeLevel: 'FOUNDATION', totalCount: 10, requiredCorrectCount: 7 }], timeLimitSeconds: null, timePerQuestionSeconds: null, retakeWaitSeconds: 60, maxAttempts: 3 } }
  vi.mocked(runScopedCommand).mockResolvedValue(saved)
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Unsaved changes' })).getByRole('button', { name: 'Save draft' }))
  await waitFor(() => expect(close).toHaveBeenCalledWith(true))
  expect(runScopedCommand).toHaveBeenCalledTimes(1)
  // Incomplete timing keeps the draft as an unfinished checkpoint.
  expect(vi.mocked(runScopedCommand).mock.calls[0][0]).toMatchObject({ kind: 'progress', editorState: { step: 1, completed: false, timePerQuestionSeconds: null } })
})
it('history compares each version with the one it replaced', async () => {
  const value = workspace()
  value.versions = [
    { id: 'v1', version: 1, configuration: policy(3, 2, 60), catalogHash: hash, createdAt: '2026-11-01T00:00:00Z' },
    { id: 'v2', version: 2, configuration: policy(4, 2, 60), catalogHash: hash, createdAt: '2026-11-10T00:00:00Z' },
  ]
  value.totalVersions = 2; value.active = value.versions[1]
  vi.mocked(getPolicyWorkspace).mockResolvedValue(value)
  await open('view')
  const timeline = await screen.findByRole('region', { name: 'baselineConfig.history.timeline' })
  expect(within(timeline).getAllByRole('button').map(button => button.textContent)).toEqual([expect.stringContaining('v2'), expect.stringContaining('v1')])
  expect(document.querySelectorAll('tr[data-changed]')).toHaveLength(0)
  expect(screen.queryByText('3 questions')).toBeNull()
  expect(screen.getByText('4 questions')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Changed (1)' }))
  const changed = document.querySelectorAll('tr[data-changed]')
  expect(changed).toHaveLength(1)
  expect(changed[0].textContent).toContain('3 questions')
  expect(changed[0].textContent).toContain('4 questions')
  fireEvent.click(within(timeline).getAllByRole('button')[1])
  expect(screen.getByText('baselineConfig.history.firstVersion')).toBeTruthy()
  expect(runScopedCommand).not.toHaveBeenCalled()
})
it('Review compares the edited values with the active version, writes nothing, and Back keeps the edits', async () => {
  const value = workspace()
  value.active = { id: 'v1', version: 1, configuration: policy(3, 2, 60), catalogHash: hash, createdAt: '2026-11-01T00:00:00Z' }
  value.versions = [value.active]; value.totalVersions = 1
  vi.mocked(getPolicyWorkspace).mockResolvedValue(value)
  await open(); setCount('5'); setCorrect('4')
  fireEvent.click(activate())
  const review = screen.getByRole('region', { name: 'baselineConfig.review.title' })
  expect(within(review).getByText('baselineConfig.review.compare')).toBeTruthy()
  const foundation = within(review).getByRole('row', { name: /knowledgeLevel.FOUNDATION/ })
  expect(foundation.getAttribute('data-changed')).toBeNull()
  expect(within(foundation).queryByText('3 questions')).toBeNull(); expect(within(foundation).getByText('5 questions')).toBeTruthy()
  expect(within(foundation).getByText('4')).toBeTruthy()
  expect(review.textContent).not.toContain('%')
  // All settings including timing are visible up front without needing "Show all settings".
  expect(within(review).getByTestId('review-timing-seconds')).toBeTruthy()
  expect(within(review).getByText('60s')).toBeTruthy()
  fireEvent.click(within(review).getByRole('button', { name: 'Changed (1)' }))
  expect(foundation.getAttribute('data-changed')).toBe('true')
  expect(within(foundation).getByText('3 questions')).toBeTruthy()
  expect(within(foundation).getByText('2')).toBeTruthy(); expect(within(foundation).getByText('4')).toBeTruthy()
  expect(within(review).queryByTestId('review-timing-seconds')).toBeNull()
  expect(review.textContent).not.toContain('%')
  expect(screen.getByRole('complementary', { name: 'configReview.impactTitle' })).toBeTruthy()
  expect(screen.queryByLabelText('knowledgeLevel.FOUNDATION questions')).toBeNull()
  expect(runScopedCommand).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'baselineConfig.review.back' }))
  expect((screen.getByLabelText('knowledgeLevel.FOUNDATION questions') as HTMLInputElement).value).toBe('5')
  expect(screen.queryByRole('button', { name: 'baselineConfig.saveActivate' })).toBeNull()
})
