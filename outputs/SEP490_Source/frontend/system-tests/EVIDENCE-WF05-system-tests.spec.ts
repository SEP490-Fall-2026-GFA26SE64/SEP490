import { expect, test, type Page } from '@playwright/test'
import {
  activateSkillSettings, answerPaper, assessCertificate, base, certificateDecision, certificateSubmit, chooseRole, command,
  expert, finishPaper, fixture, learn, manager, official, openPendingPathway, openWorkspacePage, pathway, pathwayPage,
  prepareBaseline, read, readRole, recording, requestPathway, requests, review, reviewPathway, riasec, rolesPage,
  savedPathway, selection, signIn, startBaseline, type Attempt, type Learner, type Pathway,
} from './support/report5Wf05'

const titles = [
  'Activate Baseline and resume its frozen paper',
  'Reject invalid Baseline and finalize at deadline',
  'Choose a published target and keep previous evidence',
  'Keep the bound target while work is unfinished',
  'Generate a pathway and approve the saved revision',
  'Recover failed generation and retain rejection history',
  'Fulfill required supplementation and pass a new assessment',
  'Keep alternative progress separate and retain prior proof after veto',
  'Activate Skill settings and qualify through assessment and certificate',
  'Reject a wrong mandatory answer and replace rejected certificate evidence',
  'Save RIASEC scores and show grounded Job Position suggestions',
  'Fence stale RIASEC draft edits and recover from AI failure',
] as const

function define(number: number, sample: string, expected: string,
  run: (page: Page, learner: Learner) => Promise<void>,
  prerequisites: () => string | undefined = () => undefined) {
  const id = 'TC-WF05-ST' + String(number).padStart(2, '0')
  const scenario = { id, title: titles[number - 1], preconditions: ['Isolated workspace and fixture: ' + sample], expected: [expected] }
  test(id + ' ' + scenario.title, async ({ browser, baseURL }, info) => {
    const learner = fixture.learners[sample]
    const missing = fixture.unavailable?.[id] ?? prerequisites()
    test.skip(!learner || Boolean(missing), missing ?? 'Missing isolated learner fixture: ' + sample)
    await recording(browser, baseURL, info, scenario, async (page, recorder) => {
      await recorder.step(scenario.title)
      await run(page, learner)
      await recorder.expectedMet(expected, [page.locator('main')], id + '-verified')
    })
  })
}

async function baselinePolicyDialog(page: Page, role: string) {
  await page.goto('/ld-manager/baseline-assessments?status=ALL&search=' + encodeURIComponent(role))
  const scopes = await read<{ rows: { scope: { ownerName: string }; status: string }[] }>(page,
    '/api/v1/assessment-policies/BASELINE/scopes?status=ALL&search=' + encodeURIComponent(role))
  expect(scopes.rows.find(entry => entry.scope.ownerName === role && entry.status !== 'WAITING'),
    'The isolated workspace must have a configurable Baseline scope for ' + role).toBeDefined()
  const row = page.getByRole('row').filter({ has: page.getByText(role, { exact: true }) })
  await row.getByRole('button', { name: /Configure|Edit|View/i }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Baseline configuration', exact: true })
  const configure = dialog.getByRole('button', { name: 'Configure', exact: true })
  await expect(dialog.getByLabel('Foundation questions').or(configure)
    .or(dialog.getByLabel('Seconds per question')).first()).toBeVisible()
  if (await configure.isVisible()) await configure.click()
  return dialog
}

define(1, 'baseline', 'The saved answer, frozen questions and deadline survive resume. Submission preserves official evidence.', async (page, learner) => {
  await signIn(page, manager)
  const dialog = await baselinePolicyDialog(page, learner.role)
  for (const level of ['Foundation', 'Intermediate', 'Advanced']) {
    const question = dialog.getByLabel(level + ' questions', { exact: true })
    if (!await question.count()) continue
    await question.fill('3')
    await dialog.getByLabel(level + ' correct', { exact: true }).fill('2')
  }
  await dialog.getByLabel('Seconds per question').fill('60')
  await dialog.getByLabel('Wait before retake (minutes)').fill('1')
  await dialog.getByLabel('Maximum attempts').fill('3')
  await dialog.getByRole('button', { name: 'Review', exact: true }).click()
  const activation = page.waitForResponse(r => r.url().endsWith('/activation') && r.request().method() === 'POST', { timeout: 120_000 })
  await dialog.getByRole('button', { name: 'Save & Activate', exact: true }).click()
  expect((await activation).status()).toBe(200)
  await expect(dialog).toBeHidden()

  await signIn(page, learner)
  const current = await read<{ selection: { role: { name: string }; levelId: string } | null }>(page, selection)
  if (current.selection?.role.name !== learner.role) await chooseRole(page, learner)
  const before = await official(page)
  const started = await startBaseline(page)
  expect(Date.parse(started.deadlineAt) - Date.parse(started.startedAt)).toBe(started.questions.length * 60_000)
  await page.getByRole('radio').first().check()
  const save = page.waitForResponse(r => r.url().endsWith('/answers') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Next question', exact: true }).click()
  expect((await save).status()).toBe(200)
  const saved = await read<Attempt>(page, base + '/' + started.attemptId)
  expect(saved.questions.filter(q => q.selectedOptionId !== null)).toHaveLength(1)
  await openWorkspacePage(page, '/employee/overview')
  await expect(page.getByRole('main')).toBeVisible()
  const resumedPaper = await startBaseline(page)
  expect(resumedPaper.attemptId).toBe(started.attemptId)
  await expect(page.getByRole('radio').first()).toBeVisible()
  const resumed = await read<Attempt>(page, base + '/' + started.attemptId)
  expect(resumed.questions).toEqual(saved.questions)
  expect(resumed.deadlineAt).toBe(started.deadlineAt)
  const result = await finishPaper(page)
  expect(result.finishReason).toBe('SUBMITTED')
  await page.reload()
  await expect(page.locator('summary').filter({ hasText: 'Attempt details' })).toBeVisible()
  const history = await read<Attempt[]>(page, base + '/history?purpose=BASELINE')
  expect(history.filter(item => item.attemptId === started.attemptId)).toHaveLength(1)
  expect(await official(page)).toEqual(before)
})

define(2, 'deadline', 'Invalid counts leave active settings intact. Deadline finalizes once and late answers cannot change the result.', async (page, learner) => {
  await signIn(page, learner)
  const selected = await readRole(page, learner.role)
  await signIn(page, manager)
  const active = await prepareBaseline(page, selected.id, 1, 1, 5)
  const dialog = await baselinePolicyDialog(page, learner.role)
  const foundation = dialog.getByLabel('Foundation questions', { exact: true })
  await foundation.fill('0')
  await expect(foundation).toHaveAttribute('aria-invalid', 'true')
  await expect(dialog.getByRole('button', { name: 'Review', exact: true })).toBeDisabled()
  const installed = await read<{ active: { id: string } }>(page,
    '/api/v1/assessment-policies/BASELINE/scopes/' + active.scope.key)
  expect(installed.active.id).toBe(active.active!.id)
  await signIn(page, learner)
  const current = await read<{ selection: { role: { name: string } } | null }>(page, selection)
  if (current.selection?.role.name !== learner.role) await chooseRole(page, learner)
  const started = await startBaseline(page)
  expect(Date.parse(started.deadlineAt) - Date.parse(started.startedAt)).toBe(started.questions.length * 5000)
  const url = base + '/' + started.attemptId
  await expect.poll(async () => (await read<Attempt>(page, url)).state, { timeout: 160_000 }).toBe('FINALIZED')
  const timed = await read<Attempt>(page, url)
  expect(timed.finishReason).toBe('DEADLINE')
  const question = started.questions[0]
  const late = await command(page, 'POST', url + '/answers', { expectedRevision: started.revision,
    position: question.position, itemVersionId: question.itemVersionId, selectedOptionId: question.options[0].id })
  expect(late.status()).toBe(200)
  expect((await read<Attempt>(page, url)).results).toEqual(timed.results)
  await page.reload()
  await page.locator('summary').filter({ hasText: 'Attempt details' }).click()
  await expect(page.getByText('Time expired. Unanswered questions received no points.', { exact: true })).toBeVisible()
})

define(3, 'change', 'The selected member level survives reload, with existing official evidence preserved.', async (page, learner) => {
  await signIn(page, learner)
  const before = await official(page)
  expect(before.length, 'fixture must contain real prior official evidence').toBeGreaterThan(0)
  const previous = await read<{ selection: { selectionId: string } | null }>(page, selection)
  const changed = await chooseRole(page, learner)
  expect(changed.selectionId).not.toBe(previous.selection?.selectionId)
  await page.reload()
  await expect(page.getByText(learner.role, { exact: true }).first()).toBeVisible()
  expect((await read<{ selection: typeof changed }>(page, selection)).selection).toEqual(changed)
  expect(await official(page)).toEqual(before)
})

define(4, 'lock', 'The UI and employee API both keep the original role and level during an active assessment and pending pathway.', async (page, learner) => {
  await signIn(page, learner)
  const chosen = await chooseRole(page, learner)
  const other = await readRole(page, fixture.learners.alternative?.role ?? 'Application Developer')
  const level = other.levels.find(candidate => other.id !== chosen.role.id || candidate.id !== chosen.levelId)!
  expect(level).toBeDefined()
  await startBaseline(page)
  const paperUrl = page.url()
  await page.goto(rolesPage + '&search=' + encodeURIComponent(other.name))
  const row = page.getByRole('row').filter({ has: page.getByText(other.name, { exact: true }) })
  await expect(row.getByRole('button', { name: /^(Choose Role|Choose a level)$/i })).toBeDisabled()
  const change = { roleId: other.id, levelId: level.id, expectedCurrentSelectionId: chosen.selectionId }
  const active = await command(page, 'PUT', selection, change)
  expect(active.status()).toBe(409)
  expect(await active.json()).toMatchObject({ code: 'ASSESSMENT_IN_PROGRESS' })
  await page.goto(paperUrl)
  await finishPaper(page)
  const pending = await requestPathway(page)
  const bound = await command(page, 'PUT', selection, change)
  expect(bound.status()).toBe(409)
  expect(await bound.json()).toMatchObject({ code: 'TARGET_ROLE_LEVEL_LOCKED' })
  await page.reload()
  expect((await read<{ selection: { selectionId: string }; targetLocked: boolean }>(page, selection)))
    .toMatchObject({ selection: { selectionId: chosen.selectionId }, targetLocked: true })
  expect((await read<Pathway>(page, requests + '/' + pending.requestId)).roleId).toBe(chosen.role.id)
})

define(5, 'approve', 'The assigned Expert saves, checks and approves the proposal. The learner sees the saved choices after reload.', async (page, learner) => {
  const { pending } = await openPendingPathway(page, learner)
  await signIn(page, expert)
  const reviewUrl = review + '/' + pending.requestId
  const proposal = await read<{ status: { revision: number }; plan: Pick<Pathway, 'steps'> }>(page, reviewUrl)
  const step = proposal.plan.steps.find(item => item.options.length >= 2)
  expect(step, 'The generated proposal must contain an alternative').toBeDefined()
  const excluded = step!.options[0]
  await page.goto('/expert/pathway-review/' + pending.requestId)
  const saving = page.waitForResponse(response => new URL(response.url()).pathname === reviewUrl + '/module-selection')
  await page.getByRole('button', { name: 'Exclude: ' + excluded.title, exact: true }).first().click()
  expect((await saving).status()).toBe(200)
  const saved = await read<typeof proposal>(page, reviewUrl)
  expect(saved.status.revision).toBeGreaterThan(proposal.status.revision)
  const expected = saved.plan.steps.find(item => item.id === step!.id)!.options
  expect(expected.map(item => item.moduleId)).toEqual(step!.options.filter(item => item.moduleId !== excluded.moduleId).map(item => item.moduleId))
  const checked = page.waitForResponse(response => new URL(response.url()).pathname === reviewUrl + '/module-selection/check')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  expect(await (await checked).json()).toMatchObject({ validation: { valid: true } })
  await reviewPathway(page, pending.requestId, 'confirmation')
  await signIn(page, learner)
  const approved = await savedPathway(page, pending.requestId, item => item.reviewStatus === 'APPROVED')
  expect(approved.revision).toBe(saved.status.revision)
  expect(approved.steps.find(item => item.id === step!.id)?.options.map(item => item.moduleId)).toEqual(expected.map(item => item.moduleId))
  await page.goto(pathwayPage)
  await expect(page.getByText(approved.steps[0].requirement.skillName, { exact: true }).first()).toBeVisible()
  await page.reload()
  expect((await read<Pathway>(page, pathway)).steps).toEqual(approved.steps)
})

define(6, 'reject', 'The rejected request stays in history. Explicit retry recovers the same failed request.', async (page, learner) => {
  const retryLearner = fixture.learners.retry
  await signIn(page, retryLearner)
  const id = fixture.failingGenerationRequest!
  const failed = await read<Pathway>(page, requests + '/' + id)
  expect(['FAILED_RETRYABLE', 'BLOCKED']).toContain(failed.generationStatus)
  if (failed.generationStatus === 'BLOCKED') expect(failed.reasonCode).toBe('RETRY_EXHAUSTED')
  await page.goto(pathwayPage)
  const retry = page.waitForResponse(response => new URL(response.url()).pathname === requests + '/' + id + '/retry' &&
    response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Retry generation' }).click()
  expect((await retry).status()).toBe(202)
  const recovered = await savedPathway(page, id, item => item.generationStatus === 'SUCCEEDED')
  expect(recovered.requestId).toBe(id)
  await page.reload()
  expect((await read<Pathway>(page, pathway)).requestId).toBe(id)
  const { pending } = await openPendingPathway(page, learner)
  await signIn(page, expert)
  await reviewPathway(page, pending.requestId, 'rejection')
  await signIn(page, learner)
  await page.goto(pathwayPage)
  const rejected = await read<Pathway>(page, requests + '/' + pending.requestId)
  expect(rejected.reviewStatus).toBe('REJECTED')
}, () => fixture.learners.retry && fixture.failingGenerationRequest ? undefined : 'Needs an isolated request with an observed retryable generation failure')

async function approved(page: Page, learner: Learner) {
  const { pending } = await openPendingPathway(page, learner)
  await signIn(page, expert)
  await reviewPathway(page, pending.requestId, 'confirmation')
  await signIn(page, learner)
  return savedPathway(page, pending.requestId, item => item.reviewStatus === 'APPROVED')
}

const needsAnswers = () => fixture.answers ? undefined : 'Synthetic question answer fixture is required'

define(7, 'supplement', 'Real learning fulfills the prerequisite and a fresh MAIN paper completes the pathway without rewriting the original result.', async (page, learner) => {
  test.setTimeout(600_000)
  const current = await approved(page, learner)
  const main = current.steps.find(step => step.options.length && !step.learningLocked)!
  const initial = await answerPaper(page, await learn(page, main), 'prerequisite')
  const expanded = await savedPathway(page, current.requestId, view => view.steps.some(s => !current.steps.some(old => old.id === s.id)))
  const supplement = expanded.steps.find(step => !current.steps.some(old => old.id === step.id))!
  await answerPaper(page, await learn(page, supplement), 'pass')
  const updated = await savedPathway(page, current.requestId, view => view.steps.some(s => s.id === supplement.id && s.state === 'FULFILLED'))
  const renewed = await learn(page, updated.steps.find(step => step.id === main.id)!)
  expect(renewed.attemptId).not.toBe(initial.attemptId)
  await answerPaper(page, renewed, 'pass')
  await savedPathway(page, current.requestId, view => view.timing.state === 'COMPLETED')
  expect((await read<Attempt>(page, base + '/' + initial.attemptId)).results).toEqual(initial.results)
  await page.goto(pathwayPage)
  await expect(page.getByText('Completed', { exact: true }).first()).toBeVisible()
}, needsAnswers)

define(8, 'veto', 'Each alternative keeps its own completion; veto preserves historical official evidence.', async (page, learner) => {
  const current = await approved(page, learner)
  const [priorGoal, mainGoal] = learner.baselineGaps ?? []
  const previous = current.steps.find(step => step.requirement.skillId === priorGoal?.skillId &&
    step.options.length > 0 && !step.learningLocked)
  const main = current.steps.find(step => step.requirement.skillId === mainGoal?.skillId &&
    step.options.length >= 2 && !step.learningLocked)
  expect(previous, 'fixture contains a separate requirement to earn earlier proof').toBeDefined()
  expect(main, 'fixture contains two choices for the prerequisite assessment').toBeDefined()
  await answerPaper(page, await learn(page, previous!), 'pass')
  await savedPathway(page, current.requestId, view =>
    view.steps.some(step => step.id === previous!.id && step.fulfilledEvidenceId !== null))
  const before = await official(page)
  expect(before.length).toBeGreaterThan(0)
  const paper = await learn(page, main!)
  const result = await answerPaper(page, paper, 'veto')
  const prerequisite = paper.groups.find(group => group.role === 'PREREQUISITE')
  expect(result.results.find(group => group.groupId === prerequisite?.id)).toMatchObject({ passed: false, correctCount: 0 })
  const refreshed = await read<Pathway>(page, pathway)
  const options = refreshed.steps.find(step => step.id === main!.id)!.options
  expect(options[0].completedAt).not.toBeNull()
  expect(options[1].completedAt).toBeNull()
  const history = await Promise.all(options.slice(0, 2).map(option => {
    const query = new URLSearchParams({ moduleId: option.moduleId, moduleRevision: String(option.moduleRevision), learningContext: 'ROLE' })
    return read<{ scope: unknown; totalAttempts: number; maxAttempts: number; retakeAvailableAt: string | null;
      items: { attemptId: string; target: { moduleId: string } }[] }>(page, base + '/skill-scope/history?' + query)
  }))
  const [first, alternative] = history
  expect(first.items).toContainEqual(expect.objectContaining({ attemptId: paper.attemptId,
    target: expect.objectContaining({ moduleId: options[0].moduleId }) }))
  expect(alternative).toMatchObject({ scope: first.scope, totalAttempts: first.totalAttempts,
    maxAttempts: first.maxAttempts, retakeAvailableAt: first.retakeAvailableAt })
  expect(await official(page)).toEqual(before)
  await page.goto(pathwayPage)
  await expect(page.getByText(main!.requirement.skillName, { exact: true }).first()).toBeVisible()
}, () => needsAnswers() ?? (fixture.learners.veto?.baselineGaps?.length === 2 ? undefined :
  'Needs one requirement for earlier proof and one with two learning choices'))

define(9, 'qualify', 'Skill settings activate; module and approved-certificate assessments qualify their exact requirements.', async (page, learner) => {
  await signIn(page, expert)
  await activateSkillSettings(page)
  const current = await approved(page, learner)
  const main = current.steps.find(step => step.options.length && !step.learningLocked)!
  const cert = current.steps.find(step => step.certificate)!
  const result = await answerPaper(page, await learn(page, main), 'pass')
  expect(result.results.every(group => group.passed)).toBe(true)
  await savedPathway(page, current.requestId, view => view.steps.some(s => s.id === main.id && s.fulfilledEvidenceId))
  const item = await certificateSubmit(page, current, cert, 'https://example.test/wf05/valid')
  const beforeReview = await official(page)
  await signIn(page, expert)
  await certificateDecision(page, item.id)
  await signIn(page, learner)
  expect(await official(page)).toEqual(beforeReview)
  const afterReview = await read<Pathway>(page, pathway)
  expect(afterReview.steps.find(s => s.id === cert.id)?.state).not.toBe('FULFILLED')
  const certificateResult = await answerPaper(page, await assessCertificate(page, cert, item.id), 'pass')
  expect(certificateResult.results.every(group => group.passed)).toBe(true)
  await savedPathway(page, current.requestId, view => view.steps.some(s => s.id === cert.id && s.state === 'FULFILLED'))
  expect((await official(page)).length).toBe(beforeReview.length + 1)
  await page.goto(pathwayPage)
}, needsAnswers)

define(10, 'mandatory', 'A wrong mandatory answer fails, and rejected certificate history is retained with the pending replacement.', async (page, learner) => {
  const current = await approved(page, learner)
  const main = current.steps.find(step => step.options.length && !step.learningLocked)!
  const cert = current.steps.find(step => step.certificate)!
  const prior = await official(page)
  const failed = await answerPaper(page, await learn(page, main), 'mandatory')
  expect(failed.results.some(group => !group.passed && group.reasons.includes('MANDATORY_NOT_SATISFIED'))).toBe(true)
  const first = await certificateSubmit(page, current, cert, 'https://example.test/wf05/unreadable')
  await signIn(page, expert)
  await certificateDecision(page, first.id, true)
  await signIn(page, learner)
  const second = await certificateSubmit(page, current, cert, 'https://example.test/wf05/corrected')
  expect(second.id).not.toBe(first.id)
  const history = await read<{ id: string; status: string; replacesSubmissionId: string | null; decision: { reason: string } | null }[]>(
    page, '/api/v1/employee/pathways/' + current.requestId + '/certificate-submissions?stepId=' + cert.id)
  expect(history).toMatchObject([{ id: second.id, status: 'PENDING', replacesSubmissionId: first.id },
    { id: first.id, status: 'REJECTED', decision: { reason: 'Unreadable evidence' } }])
  expect(await official(page)).toEqual(prior)
}, needsAnswers)

type RiasecView = { draft: { draftId: string | null; answers: Record<string, number>; revision: number; editorId: string };
  currentId: string | null; activePositionIds: string[]; results: { id: string; scores: Record<string, number>; aiStatus: string; deletedAt: string | null;
    recommendations?: { position: { id: string }; explanation: string }[] }[] }
const riasecPage = '/employee/overview?tab=riasec'

async function openRiasec(page: Page) {
  await page.goto(riasecPage)
  const state = await read<RiasecView>(page, riasec)
  await page.getByRole('button', { name: state.draft.draftId ? 'Continue assessment' : 'Start assessment', exact: true }).click()
  if (!state.draft.draftId) await page.getByRole('dialog', { name: 'New assessment' }).getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByRole('radio').first()).toBeVisible()
}

define(11, 'riasec', 'RIASEC persists six raw scores and real Local AI suggests eligible positions only.', async (page, learner) => {
  await signIn(page, learner)
  const before = await read<{ selection: unknown }>(page, selection)
  const previousEvidence = await official(page)
  await openRiasec(page)
  await page.getByRole('radio', { name: 'Unsure', exact: true }).check()
  await expect.poll(async () => Object.keys((await read<RiasecView>(page, riasec)).draft.answers).length).toBe(1)
  await openRiasec(page)
  await expect(page.getByRole('radio', { name: 'Unsure', exact: true })).toBeChecked()
  for (let item = 1; item < 60; item++) {
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('radio', { name: 'Unsure', exact: true }).check()
  }
  await expect.poll(async () => Object.keys((await read<RiasecView>(page, riasec)).draft.answers).length).toBe(60)
  await page.getByRole('button', { name: 'Review answers', exact: true }).click()
  await page.getByRole('button', { name: 'Complete assessment', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Complete assessment', exact: true }).click()
  await expect.poll(async () => (await read<RiasecView>(page, riasec)).results[0]?.aiStatus,
    { timeout: 180_000 }).toBe('SUCCEEDED')
  const after = await read<RiasecView>(page, riasec)
  const result = after.results.find(item => item.id === after.currentId)!
  expect(Object.values(result.scores)).toEqual([20, 20, 20, 20, 20, 20])
  expect(result.recommendations?.length).toBeGreaterThan(0)
  expect(result.recommendations!.length).toBeLessThanOrEqual(3)
  for (const item of result.recommendations!) {
    expect(after.activePositionIds).toContain(item.position.id)
    expect(item.explanation.length).toBeGreaterThan(0)
  }
  await page.goto(riasecPage)
  await expect(page.getByRole('button', { name: 'Result history' })).toBeVisible()
  expect((await read<{ selection: unknown }>(page, selection)).selection).toEqual(before.selection)
  expect(await official(page)).toEqual(previousEvidence)
})

define(12, 'riasec-peer', 'A taken-over draft fences prior edits. Failure is visible with a current-result retry and recovery keeps the saved score.', async (page, learner) => {
  await signIn(page, learner)
  await openRiasec(page)
  await page.getByRole('radio', { name: 'Unsure', exact: true }).check()
  await expect.poll(async () => Object.keys((await read<RiasecView>(page, riasec)).draft.answers).length).toBe(1)
  const old = (await read<RiasecView>(page, riasec)).draft
  const second = await page.context().newPage()
  try {
    await openRiasec(second)
    const takeover = (await read<RiasecView>(second, riasec)).draft
    expect(takeover.revision).toBeGreaterThan(old.revision)
    expect(takeover.answers).toEqual(old.answers)
    const stale = await command(page, 'PUT', riasec + '/draft', old)
    expect(stale.status()).toBe(409)
    expect(await stale.json()).toMatchObject({ code: 'DRAFT_CHANGED' })
  } finally {
    await second.close()
  }

  const peer = await read<RiasecView>(page, riasec)
  await signIn(page, fixture.aiFailure!)
  await page.goto(riasecPage)
  const before = await read<RiasecView>(page, riasec)
  const failed = before.results.find(item => item.id === before.currentId)!
  expect(failed.aiStatus).toBe('FAILED')
  expect(peer.results.some(item => item.id === failed.id)).toBe(false)
  const history = page.getByRole('dialog', { name: 'RIASEC result history' })
  await page.getByRole('button', { name: 'Result history' }).click()
  await history.getByRole('listitem').filter({ hasText: failed.id }).getByRole('button', { name: /^Deactivate:/ }).click()
  await page.getByRole('dialog', { name: 'Deactivate' }).getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(async () => (await read<RiasecView>(page, riasec)).results.find(item => item.id === failed.id)?.deletedAt).toBeTruthy()
  const invalidRetry = await command(page, 'POST', riasec + '/results/' + failed.id + '/retry')
  expect(invalidRetry.status()).toBe(409)
  await history.getByRole('listitem').filter({ hasText: failed.id }).getByRole('button', { name: /^Recover:/ }).click()
  await page.getByRole('dialog', { name: 'Recover' }).getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(async () => (await read<RiasecView>(page, riasec)).results.find(item => item.id === failed.id)?.deletedAt).toBeNull()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Result history' })).toBeVisible()
  expect((await read<RiasecView>(page, riasec)).results.find(item => item.id === failed.id)?.scores).toEqual(failed.scores)
  const other = await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin })
  try {
    const peerPage = await other.newPage()
    await signIn(peerPage, learner)
    const foreign = await command(peerPage, 'POST', riasec + '/results/' + failed.id + '/restore')
    expect(foreign.status()).toBe(404)
    expect((await read<RiasecView>(peerPage, riasec)).results.some(item => item.id === failed.id)).toBe(false)
  } finally {
    await other.close()
  }
  const retry = page.waitForResponse(response => response.url().endsWith('/' + failed.id + '/retry') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Retry AI suggestions' }).click()
  expect((await retry).status()).toBe(200)
  const retried = await read<RiasecView>(page, riasec)
  expect(retried.currentId).toBe(failed.id)
  expect(retried.results.find(item => item.id === failed.id)?.scores).toEqual(failed.scores)
}, () => fixture.aiFailure ? undefined : 'Needs a real isolated RIASEC worker failure fixture')
