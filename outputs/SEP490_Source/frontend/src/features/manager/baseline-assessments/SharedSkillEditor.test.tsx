import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SharedSkillEditor } from './SharedSkillEditor'
import { SharedSkillHistory } from './SharedSkillHistory'
import { readSharedSkill, sendSharedSkill, type SharedConfiguration, type SharedWorkspace } from './sharedSkillAssessmentApi'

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
vi.mock('./sharedSkillAssessmentApi', async original => ({ ...await original<typeof import('./sharedSkillAssessmentApi')>(), readSharedSkill: vi.fn(), sendSharedSkill: vi.fn() }))
afterEach(cleanup)

const rule = (totalCount: number, requiredCorrectCount: number, mandatoryCount: number, allWrongVeto = false) => ({ totalCount, requiredCorrectCount, mandatoryCount, allWrongVeto })
const config = (foundation = 6, seconds = 60): SharedConfiguration => ({ name: 'Lotus skill assessment', levels: { FOUNDATION: rule(foundation, 4, 1), INTERMEDIATE: rule(5, 3, 1), ADVANCED: rule(4, 3, 0) }, prerequisite: rule(3, 2, 0, true), secondsPerQuestion: seconds, maxAttempts: 3, retakeWaitSeconds: 600 })
const cap = (level: string) => ({ level, maxQuestions: 6, mandatoryQuestions: 2, skillCount: 7, skippedSkills: 0, limitingSkills: ['Spring Boot', 'SQL', 'Docker'] })
function workspace(): SharedWorkspace {
  const active = { id: 'v1', version: 1, configuration: config(), createdAt: '2026-12-01T00:00:00Z' }
  return { draft: null, active, versions: [active], totalVersions: 1, activationRevision: 3, capacities: ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED', 'PREREQUISITE'].map(cap), capacityHash: 'hash', defaults: config(), legacyActiveScopes: 0 }
}
beforeEach(() => { vi.mocked(readSharedSkill).mockReset().mockResolvedValue(workspace()); vi.mocked(sendSharedSkill).mockReset() })
function open(value = workspace()) { const onClose = vi.fn(); render(<SharedSkillEditor initial={value} onClose={onClose} />); return onClose }
const field = (level: string, kind: 'questions' | 'correct' | 'mandatory') => screen.getByLabelText(`${level} skillConfig.aria.${kind === 'questions' ? 'count' : kind}`) as HTMLInputElement
const set = (level: string, kind: 'questions' | 'correct' | 'mandatory', value: string) => fireEvent.change(field(level, kind), { target: { value } })
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

it('keeps an over-limit value, explains it in the error panel and blocks saving and review', () => {
  open(); set('knowledgeLevel.FOUNDATION', 'questions', '8')
  expect(field('knowledgeLevel.FOUNDATION', 'questions').value).toBe('8')
  expect(field('knowledgeLevel.FOUNDATION', 'questions').getAttribute('aria-invalid')).toBe('true')
  const errors = screen.getByRole('region', { name: 'skillConfig.checksTitle' })
  expect(within(errors).getByText(/skillConfig.issues.aboveBank/)).toBeTruthy()
  expect(field('knowledgeLevel.FOUNDATION', 'questions').getAttribute('aria-describedby')).toBe('skill-FOUNDATION-count-issue')
  set('knowledgeLevel.INTERMEDIATE', 'mandatory', '3')
  expect(within(errors).getByText(/skillConfig.issues.aboveMandatoryBank/)).toBeTruthy()
  expect(field('knowledgeLevel.INTERMEDIATE', 'mandatory').getAttribute('aria-invalid')).toBe('true')
  expect(button('skillConfig.saveDraft').disabled).toBe(true)
  expect(button('skillConfig.review.open').disabled).toBe(true)
  expect(screen.queryByText('skillConfig.blockedReason')).toBeNull()
  expect(screen.queryByRole('columnheader', { name: 'skillConfig.bank' })).toBeNull()
  expect(sendSharedSkill).not.toHaveBeenCalled()
})

it('updates the summary live and Review compares with the active version without writing; Back keeps edits', () => {
  open(); set('knowledgeLevel.FOUNDATION', 'questions', '5'); fireEvent.change(screen.getByLabelText('Seconds per question'), { target: { value: '30' } })
  expect(within(screen.getByTestId('skill-summary-FOUNDATION')).getByText(/skillConfig.summaryQuestions/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'skillConfig.saveActivate' })).toBeNull()
  fireEvent.click(button('skillConfig.review.open'))
  const review = screen.getByRole('region', { name: 'skillConfig.review.title' })
  const foundation = within(review).getByRole('row', { name: /knowledgeLevel.FOUNDATION/ })
  expect(foundation.getAttribute('data-changed')).toBeNull()
  expect(within(foundation).queryByText('6 questions')).toBeNull(); expect(within(foundation).getByText('5 questions')).toBeTruthy()
  expect(review.textContent).not.toContain('%')
  // All levels and timing cards are shown up front; user can filter to Changed only.
  expect(within(review).getByRole('row', { name: /knowledgeLevel.INTERMEDIATE/ }).getAttribute('data-changed')).toBeNull()
  expect(within(review).getByTestId('review-timing-seconds').getAttribute('data-changed')).toBeNull()
  expect(within(review).getByTestId('review-timing-attempts').getAttribute('data-changed')).toBeNull()
  fireEvent.click(within(review).getByRole('button', { name: 'Changed (2)' }))
  expect(foundation.getAttribute('data-changed')).toBe('true')
  expect(within(foundation).getByText('6 questions')).toBeTruthy()
  expect(within(review).getByTestId('review-timing-seconds').getAttribute('data-changed')).toBe('true')
  expect(within(review).queryByRole('row', { name: /knowledgeLevel.INTERMEDIATE/ })).toBeNull()
  expect(within(review).queryByTestId('review-timing-attempts')).toBeNull()
  expect(screen.getByRole('complementary', { name: 'configReview.impactTitle' })).toBeTruthy()
  expect(sendSharedSkill).not.toHaveBeenCalled()
  fireEvent.click(button('skillConfig.review.back'))
  expect(field('knowledgeLevel.FOUNDATION', 'questions').value).toBe('5')
})

it('Save & Activate is sent only from Review with the reviewed configuration and expected revisions', async () => {
  const onClose = open(); set('knowledgeLevel.FOUNDATION', 'questions', '5')
  vi.mocked(sendSharedSkill).mockResolvedValue({ ...workspace() })
  fireEvent.click(button('skillConfig.review.open'))
  fireEvent.click(button('skillConfig.saveActivate'))
  await waitFor(() => expect(onClose).toHaveBeenCalledWith('SAVE_ACTIVATE'))
  expect(vi.mocked(sendSharedSkill).mock.calls[0][0]).toMatchObject({ action: 'SAVE_ACTIVATE', draftId: null, expectedRevision: 0, expectedActivationRevision: 3, capacityHash: 'hash',
    configuration: { levels: { FOUNDATION: { totalCount: 5, requiredCorrectCount: 4, mandatoryCount: 1 } }, prerequisite: { allWrongVeto: true } } })
})

it('Save draft from the editor sends the typed values and a failed save keeps them', async () => {
  const onClose = open(); set('knowledgeLevel.ADVANCED', 'correct', '2')
  vi.mocked(sendSharedSkill).mockRejectedValueOnce(new Error('offline'))
  fireEvent.click(button('skillConfig.saveDraft'))
  await screen.findByText('skillConfig.errors.NETWORK_ERROR')
  expect(field('knowledgeLevel.ADVANCED', 'correct').value).toBe('2')
  expect(onClose).not.toHaveBeenCalled()
  vi.mocked(sendSharedSkill).mockResolvedValueOnce(workspace())
  fireEvent.click(button('skillConfig.retry'))
  await waitFor(() => expect(onClose).toHaveBeenCalledWith('SAVE_DRAFT'))
  expect(vi.mocked(sendSharedSkill).mock.calls[0][0].commandKey).toBe(vi.mocked(sendSharedSkill).mock.calls[1][0].commandKey)
  expect(vi.mocked(sendSharedSkill).mock.calls[0][0].configuration?.levels.ADVANCED.requiredCorrectCount).toBe(2)
})

it('abandons a saved draft only after confirmation', async () => {
  const value = workspace(); value.draft = { id: 'draft-1', revision: 2, configuration: config(4), updatedAt: '2026-12-09T00:00:00Z' }
  const onClose = open(value)
  expect(field('knowledgeLevel.FOUNDATION', 'questions').value).toBe('4')
  vi.mocked(sendSharedSkill).mockResolvedValue({ ...value, draft: null })
  fireEvent.click(button('skillConfig.abandon'))
  expect(sendSharedSkill).not.toHaveBeenCalled()
  fireEvent.click(button('skillConfig.confirm'))
  await waitFor(() => expect(onClose).toHaveBeenCalledWith('ABANDON'))
  expect(vi.mocked(sendSharedSkill).mock.calls[0][0]).toMatchObject({ action: 'ABANDON', draftId: 'draft-1', expectedRevision: 2, configuration: null })
})

it('history compares a draft with the active version and each version with the one it replaced', () => {
  const value = workspace(), v2 = { id: 'v2', version: 2, configuration: config(5, 45), createdAt: '2026-12-05T00:00:00Z' }
  value.active = v2; value.versions = [v2, value.versions[0]]; value.totalVersions = 2
  value.draft = { id: 'draft-1', revision: 1, configuration: config(4, 45), updatedAt: '2026-12-09T00:00:00Z' }
  render(<SharedSkillHistory workspace={value} selectedId="v2" onClose={() => {}} />)
  const timeline = screen.getByRole('region', { name: 'skillConfig.history.timeline' })
  expect(within(timeline).getAllByRole('button').map(item => item.textContent)).toEqual([expect.stringContaining('skillConfig.history.draft'), expect.stringContaining('v2'), expect.stringContaining('v1')])
  expect(screen.getByTestId('review-timing-seconds').getAttribute('data-changed')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Changed (2)' }))
  expect(screen.getByTestId('review-timing-seconds').getAttribute('data-changed')).toBe('true')
  fireEvent.click(within(timeline).getAllByRole('button')[0])
  expect(screen.getByRole('row', { name: /knowledgeLevel.FOUNDATION/ }).getAttribute('data-changed')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Changed (1)' }))
  expect(screen.getByRole('row', { name: /knowledgeLevel.FOUNDATION/ }).getAttribute('data-changed')).toBe('true')
  expect(screen.queryByTestId('review-timing-seconds')).toBeNull()
  fireEvent.click(within(timeline).getAllByRole('button')[2])
  expect(screen.getByText('skillConfig.history.first')).toBeTruthy()
})
