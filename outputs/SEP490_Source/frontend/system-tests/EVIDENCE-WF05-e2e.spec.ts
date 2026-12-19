import { expect, test } from '@playwright/test'
import {
  activateSkillSettings, answerPaper, assessCertificate, base, certificateDecision, certificateSubmit, chooseRole, expert,
  fixture, learn, manager, official, openWorkspacePage, pathwayPage, prepareBaseline, read, readRole,
  recording, requestPathway, reviewPathway, savedPathway, signIn, startBaseline, type Attempt, type Pathway,
} from './support/report5Wf05'

const scenario = {
  id: 'TC-WF05-E2E01',
  title: 'Complete a real adaptive pathway through learning and approved-certificate assessment',
  preconditions: ['Fresh entitled Employee, L&D Manager and assigned Expert in the isolated test workspace',
    'Published Role-Level with module alternatives, a certificate requirement and a learnable prerequisite'],
  expected: ['Required learning and certificate evidence satisfy all roots. The old diagnostic and failing papers remain in history.'],
}

test(scenario.id + ' ' + scenario.title, async ({ browser, baseURL }, info) => {
  test.setTimeout(600_000)
  const learner = fixture.learners.e2e
  test.skip(!learner || !fixture.answers || !fixture.baselineGaps?.length, 'Needs a fresh E2E learner, synthetic answers and the planned Baseline gaps')
  await recording(browser, baseURL, info, scenario, async (page, recorder) => {
    await signIn(page, learner)
    const role = await readRole(page, learner.role)
    expect(await official(page)).toEqual([])
    await signIn(page, manager)
    await prepareBaseline(page, role.id, 3, 2, 60)
    await signIn(page, expert)
    await activateSkillSettings(page)

    await recorder.step('Select the published target, save one Baseline answer and resume the same paper.')
    await signIn(page, learner)
    await chooseRole(page, learner)
    const started = await startBaseline(page)
    const question = started.questions[0]
    const group = started.groups.find(item => item.id === question.groupId)!
    const gap = fixture.baselineGaps!.some(goal => goal.skillId === group.requirement.skillId && goal.knowledgeLevel === group.requirement.knowledgeLevel)
    const option = question.options.find(option => gap ? option.id !== fixture.answers![question.itemVersionId] : option.id === fixture.answers![question.itemVersionId])!
    await page.getByRole('button', { name: /^Question 1\b/ }).first().click()
    await page.getByRole('radio', { name: option.text, exact: true }).check()
    await page.getByRole('button', { name: 'Next question', exact: true }).click()
    await expect.poll(async () => (await read<Attempt>(page, base + '/' + started.attemptId)).questions[0].selectedOptionId).toBe(option.id)
    const frozen = await read<Attempt>(page, base + '/' + started.attemptId)
    await openWorkspacePage(page, '/employee/overview')
    await expect(page.getByRole('main')).toBeVisible()
    const resumedPaper = await startBaseline(page)
    expect(resumedPaper.attemptId).toBe(started.attemptId)
    await expect(page.getByRole('radio').first()).toBeVisible()
    const resumed = await read<Attempt>(page, base + '/' + started.attemptId)
    expect(resumed.questions).toEqual(frozen.questions)
    expect(resumed.deadlineAt).toBe(started.deadlineAt)
    await page.getByRole('button', { name: /^Question 1\b/ }).first().click()
    const baseline = await answerPaper(page, resumed, 'gaps')
    expect(await official(page)).toEqual([])

    await recorder.step('Generate from the saved gaps and approve the current revision as the assigned Expert.')
    const { requestId } = await requestPathway(page)
    const pending = await savedPathway(page, requestId, view => view.reviewStatus === 'AWAITING_EXPERT_REVIEW')
    await signIn(page, expert)
    await reviewPathway(page, requestId, 'confirmation')
    await signIn(page, learner)
    const initial = await savedPathway(page, requestId, view => view.reviewStatus === 'APPROVED')
    expect(initial.revision).toBe(pending.revision)

    const first = initial.steps.find(step => !step.learningLocked && step.options.length > 0 &&
      step.requirement.skillId === fixture.baselineGaps![0].skillId)!
    expect(first, 'fixture contains the first unlocked learning requirement').toBeDefined()
    await recorder.step('Pass the first Skill Assessment and check the saved requirement.')
    const firstResult = await answerPaper(page, await learn(page, first), 'pass')
    expect(firstResult.results.every(group => group.passed)).toBe(true)
    const afterFirst = await savedPathway(page, requestId, view => view.steps.some(step => step.id === first.id && step.state === 'FULFILLED'))

    await recorder.step('Discover a real prerequisite gap and retain the original failed paper.')
    const main = afterFirst.steps.find(step => !step.learningLocked && step.options.length >= 2 &&
      step.requirement.skillId === fixture.baselineGaps![1].skillId)!
    expect(main, 'fixture contains the second learning requirement and its alternatives').toBeDefined()
    const fail = await answerPaper(page, await learn(page, main), 'prerequisite')
    const expanded = await savedPathway(page, requestId, view => view.steps.length > initial.steps.length)
    expect(expanded.steps.find(step => step.id === main.id)!.options[1].completedAt).toBeNull()
    const supplement = expanded.steps.find(step => !initial.steps.some(item => item.id === step.id))!
    const certificate = expanded.steps.find(step => step.certificate !== null)!
    expect(expanded.targetReleased).toBe(false)
    const item = await certificateSubmit(page, expanded, certificate, 'https://example.test/wf05/e2e-certificate')
    expect(item.status).toBe('PENDING')
    const beforeApproval = await official(page)
    await signIn(page, expert)
    await certificateDecision(page, item.id)
    await signIn(page, learner)
    expect(await official(page)).toEqual(beforeApproval)
    expect((await read<Pathway>(page, '/api/v1/employee/pathway'))
      .steps.find(step => step.id === certificate.id)?.state).not.toBe('FULFILLED')
    await answerPaper(page, await assessCertificate(page, certificate, item.id), 'pass')
    await savedPathway(page, requestId, view => view.steps.some(step => step.id === certificate.id && step.state === 'FULFILLED'))

    await recorder.step('Complete supplementary learning, then take a fresh full assessment and reopen history.')
    await answerPaper(page, await learn(page, supplement), 'pass')
    await savedPathway(page, requestId, view => view.steps.some(step => step.id === supplement.id && step.state === 'FULFILLED'))
    const fresh = await learn(page, main)
    expect(fresh.attemptId).not.toBe(fail.attemptId)
    expect(fresh.questions.every(question => question.selectedOptionId === null)).toBe(true)
    await answerPaper(page, fresh, 'pass')
    const done = await savedPathway(page, requestId, view => view.timing.state === 'COMPLETED')
    const required = done.steps.filter(step => step.kind === 'REQUIRED')
    expect(done.targetReleased).toBe(true)
    expect(required.every(step => step.state === 'FULFILLED' && step.fulfilledEvidenceId !== null)).toBe(true)
    expect(new Set(required.map(step => step.fulfilledEvidenceId)).size).toBe(required.length)
    expect((await read<Attempt>(page, base + '/' + baseline.attemptId)).results).toEqual(baseline.results)
    expect((await read<Attempt>(page, base + '/' + fail.attemptId)).results).toEqual(fail.results)

    await page.goto(pathwayPage)
    await page.getByRole('tab', { name: 'History', exact: true }).click()
    await expect(page.getByRole('row').filter({ hasText: learner.role })).toContainText('Completed')
    await recorder.expectedMet(scenario.expected[0], [page.locator('main')], scenario.id + '-history')
  })
})
