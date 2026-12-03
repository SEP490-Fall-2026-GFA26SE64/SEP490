import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'

// Actual local sessions/APIs/database. No route interception, clock overrides or outcome seeding.
const ROOT = path.resolve(import.meta.dirname, '../../documents/testing/report_5/evidence/TC-WF05')
const RUN = process.env.WF05_RUN_ID ?? new Date().toISOString().replace(/[:.]/g, '-')
const OUT = path.join(ROOT, 'runs', RUN)
const SCOPE = '7f35d8b3a159dd15f4f62fb95ba32adb3d29608310e2817601d0c34af56af04e'
const POLICY = '/api/v1/assessment-policies/BASELINE/scopes/' + SCOPE
const ROLE = 'ROLE-F72E5464F9B3', LEVEL = 'LV-F72E5464F9B3-J'
const BASE = '/api/v1/employee/baseline-attempts'
const cases: EvidenceCase[] = [
  { id: 'TC-WF05-F01 / S01', title: 'Configure and activate a Role Baseline',
    preconditions: ['L&D Manager; published Application Developer Role; 3 approved questions per Skill/knowledge group.'],
    expected: ['Save 3 questions / 2 correct; 60 seconds per question, 1 minute retake wait, 3 attempts.', 'Reject zero counts and passing counts above the question count.', 'DRAFT becomes ACTIVE; saved policy covers all Role levels.'] },
  { id: 'TC-WF05-F02', title: 'Leave and resume the same frozen assessment',
    preconditions: ['Employee A owns an unfinished Baseline; a separate Employee B session is available.'],
    expected: ['New paper matches active counts and duration.', 'Saved answers, question order and original deadline survive reload and replacement policy.', 'Time spent away is deducted. Employee B cannot read A’s assessment.'] },
  { id: 'TC-WF05-F03 / S02', title: 'Submit or reach the real deadline exactly once',
    preconditions: ['A separate short active policy permits a real timeout without changing any started deadline.'],
    expected: ['Manual submission finalizes with SUBMITTED; natural expiry finalizes with DEADLINE.', 'Replays/reopening do not change results or create duplicate history entries.', 'Late answers cannot change results. Official evidence remains unchanged.'] },
]

function snapshot(value: any): any {
  if (Array.isArray(value)) return value.map(snapshot)
  if (value?.attemptId) return { ...value, id: value.attemptId, ...(value.questions ? { items: value.questions } : {}) }
  return value
}
async function get(page: Page, url: string) {
  const response = await page.request.get(url)
  expect(response.status(), `${url}: ${await response.text()}`).toBe(200)
  return snapshot(await response.json())
}
async function command(page: Page, url: string, data: unknown, method = 'POST', key: string = crypto.randomUUID()) {
  const csrf = await get(page, '/api/v1/workspace-auth/csrf')
  return page.request.fetch(url, { method, data, headers: { [csrf.headerName]: csrf.token, 'Idempotency-Key': key } })
}
async function login(context: BrowserContext, email: string, password: string) {
  const page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(/\/workspace\/[^/]+\/(ld-manager|employee)\//)
  // Setup sessions need cookies/API access only; avoid unrelated dashboard polling during recording.
  await page.goto('about:blank')
  return page
}
async function selectTarget(page: Page) {
  const current = await get(page, '/api/v1/employee/target-role-selection')
  if (current.selection) {
    expect(current.selection.role.id, 'Preserve existing target rather than resetting learner history').toBe(ROLE)
    return current.selection
  }
  const response = await command(page, '/api/v1/employee/target-role-selection', { roleId: ROLE, levelId: LEVEL, expectedCurrentSelectionId: null }, 'PUT')
  expect(response.status(), await response.text()).toBe(200)
  const selected = await response.json()
  return selected.selection ?? selected
}
async function officialEvidence(page: Page) {
  const all: unknown[] = []
  for (let index = 0; index < 100; index++) {
    const data = await get(page, '/api/v1/employee/knowledge-profile?page=' + index)
    all.push(...data.items.filter((x: { kind: string }) => x.kind === 'EVIDENCE'))
    if (!data.hasMore) return all
  }
  throw new Error('Profile pagination did not finish')
}
// The asynchronous outcome worker advances the optimistic revision after finalization.
// Compare immutable questions, answers, scores, state, reason and timestamps, not that technical counter.
const stable = (value: Record<string, unknown>) => { const { observedAt: _observedAt, revision: _revision, ...rest } = value; return rest }

test('Baseline feature evidence — F01–F03 and S01–S02, real local persistence', async ({ browser, baseURL }, info) => {
  expect(baseURL).toBe('http://127.0.0.1:8088')
  mkdirSync(OUT, { recursive: true })
  const contexts: BrowserContext[] = []
  let recorder: EvidenceRecorder | undefined
  const checks: { id: string; status: string; detail?: unknown }[] = []
  const runtimeErrors: string[] = []
  try {
    const managerContext = await browser.newContext({ baseURL }), aContext = await browser.newContext({ baseURL }), bContext = await browser.newContext({ baseURL })
    contexts.push(managerContext, aContext, bContext)
    console.log('WF05: authenticating real local actors')
    const manager = await login(managerContext, 'manager@technova.com', process.env.WF05_MANAGER_PASSWORD ?? 'Password123!')
    const employeeA = await login(aContext, 'employee@technova.com', process.env.WF05_EMPLOYEE_PASSWORD ?? 'Password123!')
    const employeeB = await login(bContext, 'employee-se@workspace.dev.invalid', process.env.WF05_PEER_PASSWORD ?? 'Workspace-Development-490!')
    await selectTarget(employeeA); await selectTarget(employeeB)
    const beforeA = await officialEvidence(employeeA), beforeB = await officialEvidence(employeeB)
    console.log('WF05: preconditions ready; starting recorder')
    recorder = await EvidenceRecorder.start(browser, baseURL, path.resolve('test-results/evidence-wf05', RUN, 'raw-video'), OUT, 1800)
    const r = recorder, page = r.page
    page.on('pageerror', error => runtimeErrors.push(error.message))
    async function actor(context: BrowserContext, url: string) {
      await r.useSession(await context.cookies()); await page.goto(url, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('main')).toBeVisible()
    }
    async function policyDialog() {
      await actor(managerContext, '/ld-manager/baseline-assessments?status=ALL')
      const row = page.getByRole('row').filter({ has: page.getByText('Application Developer', { exact: true }) })
      await expect(row).toBeVisible()
      const configure = row.getByRole('button', { name: /Configure|Edit|View/i }).first()
      await configure.click()
      const dialog = page.getByRole('dialog', { name: 'Baseline configuration', exact: true })
      await expect(dialog.getByLabel('Foundation questions', { exact: true }).or(dialog.getByLabel('Seconds per question', { exact: true })).or(dialog.getByRole('button', { name: 'Configure', exact: true })).first()).toBeVisible()
      if (await dialog.getByRole('button', { name: 'Configure', exact: true }).isVisible()) await dialog.getByRole('button', { name: 'Configure', exact: true }).click()
      const questions = dialog.getByLabel('Foundation questions', { exact: true })
      if (await questions.isVisible() && await questions.isDisabled()) await dialog.getByRole('button', { name: 'Back', exact: true }).click()
      if (!await dialog.getByLabel('Foundation questions', { exact: true }).isVisible() && await dialog.getByLabel('Seconds per question', { exact: true }).isVisible()) await dialog.getByRole('button', { name: 'Back', exact: true }).click()
      await expect(dialog.getByLabel('Foundation questions', { exact: true })).toBeVisible()
      return dialog
    }
    async function fillPolicy(count: string, correct: string, seconds: string) {
      const d = page.getByRole('dialog', { name: 'Baseline configuration', exact: true })
      for (const level of ['Foundation', 'Intermediate', 'Advanced']) {
        await d.getByLabel(level + ' questions', { exact: true }).fill(count)
        await d.getByLabel(level + ' correct', { exact: true }).fill(correct)
      }
      await d.getByRole('button', { name: 'Next', exact: true }).click()
      await d.getByLabel('Seconds per question', { exact: true }).fill(seconds)
      await d.getByLabel('Retake wait (minutes)', { exact: true }).fill('1')
      await d.getByLabel('Maximum attempts', { exact: true }).fill('3')
      await r.expectedMet('Timing and retake values are visible before review.', [d.getByLabel('Seconds per question'), d.getByLabel('Retake wait (minutes)'), d.getByLabel('Maximum attempts')], `TC-WF05-policy-timing-${count}q-${seconds}s`)
      await d.getByRole('button', { name: 'Next', exact: true }).click()
      return d
    }
    async function activate(d: ReturnType<Page['getByRole']>) {
      const response = page.waitForResponse(response => response.url().endsWith('/activation') && response.request().method() === 'POST', { timeout: 120_000 })
      await d.getByRole('button', { name: 'Save & Activate', exact: true }).click()
      const res = await response; expect(res.status(), await res.text()).toBe(200)
      const w = await res.json(); expect(w.active).not.toBeNull(); expect(w.draft).toBeNull()
      await expect(d).not.toBeVisible()
      await expect(page.getByRole('row').filter({ hasText: 'Application Developer' })).toContainText('Active')
      return w
    }
    await actor(managerContext, '/ld-manager/baseline-assessments')
    console.log('WF05: recording F01')
    await r.intro('Baseline assessment — real local evidence', cases, 'TC-WF05')
    await r.section(1, 3, cases[0], ['Application Developer / Junior; all Role levels share one policy.'])
    await r.step('L&D: configure and activate the Role policy through the actual UI.')
    await policyDialog()
    const d = await fillPolicy('3', '2', '60')
    // Save the genuine draft before activation to prove the DRAFT state.
    await d.getByRole('button', { name: 'Back', exact: true }).click()
    // Defaults already match F01. Make a genuine temporary draft edit so closing offers Save draft.
    await d.getByLabel('Seconds per question', { exact: true }).fill('61')
    await d.getByRole('button', { name: 'Close', exact: true }).click()
    const unsavedDialog = page.getByRole('dialog', { name: 'Unsaved changes', exact: true })
    if (await unsavedDialog.isVisible()) await unsavedDialog.getByRole('button', { name: 'Save draft', exact: true }).click()
    await expect(d).not.toBeVisible()
    const draft = await get(manager, POLICY)
    expect(draft.draft).not.toBeNull()
    checks.push({ id: 'S01-DRAFT', status: 'Passed', detail: { draftId: draft.draft.id, revision: draft.draft.revision } })
    await r.expectedMet('Draft is persisted before activation.', [page.getByRole('row').filter({ hasText: 'Application Developer' })], 'TC-WF05-S01-01-draft')
    await policyDialog()
    // Saved at step 2; return to Questions to demonstrate validation.
    const dlg = page.getByRole('dialog', { name: 'Baseline configuration', exact: true })
    if (await dlg.getByLabel('Seconds per question', { exact: true }).isVisible()) await dlg.getByRole('button', { name: 'Back', exact: true }).click()
    const activeBeforeInvalid = (await get(manager, POLICY)).active
    for (const [field, value, name] of [['questions', '0', 'zero-questions'], ['correct', '0', 'zero-pass-mark'], ['correct', '4', 'pass-above-count']]) {
      await r.step('Reject invalid configuration: ' + name)
      await dlg.getByLabel('Foundation ' + field, { exact: true }).fill(value)
      await dlg.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(dlg.getByRole('alert')).toBeVisible()
      expect((await get(manager, POLICY)).active).toEqual(activeBeforeInvalid)
      await r.expectedMet('Invalid input is blocked; the active policy is unchanged.', [dlg.getByRole('alert')], 'TC-WF05-F01-' + name)
      await dlg.getByLabel('Foundation questions', { exact: true }).fill('3')
      await dlg.getByLabel('Foundation correct', { exact: true }).fill('2')
    }
    await r.step('Review the corrected valid values, then save and activate the exact revision.')
    const review = await fillPolicy('3', '2', '60')
    await r.expectedMet('Review the valid values before saving and activation.', [review], 'TC-WF05-F01-policy-review')
    const active = await activate(review)
    expect(active.active.configuration.baselineTiming.secondsPerQuestion).toBe(60)
    expect(active.active.configuration.retakeWaitSeconds).toBe(60)
    expect(active.active.configuration.maxAttempts).toBe(3)
    expect(active.active.configuration.groups.every((g: any) => g.totalCount === 3 && g.requiredCorrectCount === 2)).toBe(true)
    expect(active.scope.memberLevels).toHaveLength(3)
    await r.expectedMet('ACTIVE policy is saved with 3 questions / 2 correct, 60 seconds per question.', [page.getByRole('row').filter({ hasText: 'Application Developer' })], 'TC-WF05-F01-active')
    checks.push({ id: 'TC-WF05-F01', status: 'Passed' }, { id: 'TC-WF05-S01', status: 'Passed' })
    await r.passed(cases[0])

    console.log('WF05: recording F02')
    await r.section(2, 3, cases[1], ['Employee A; 3 questions per group × 60 seconds.'])
    await actor(aContext, '/employee/upskilling?tab=roles')
    await r.step('Employee A opens their Baseline and saves answers before leaving.')
    const start = page.getByRole('button', { name: /^(Start|Retake).*Baseline|^Start assessment$|^Take required baseline$/i }).first()
    const resume = page.getByRole('link', { name: 'Resume baseline', exact: true })
    await expect(start.or(resume)).toBeVisible()
    let started: any
    if (await resume.isVisible()) {
      // An interrupted evidence run may leave its own paper pending. Preserve and resume it.
      await resume.click()
      await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
      started = await get(page, BASE + '/' + page.url().split('/').at(-1))
    } else {
      const startResponse = page.waitForResponse(res => res.url().endsWith(BASE) && res.request().method() === 'POST')
      await start.click(); const startedResponse = await startResponse
      expect(startedResponse.status(), await startedResponse.text()).toBe(200)
      started = snapshot(await startedResponse.json())
    }
    await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
    expect(started.state).toBe('IN_PROGRESS')
    expect(started.items.length).toBe(started.groups.reduce((sum: number, g: any) => sum + g.totalCount, 0))
    expect(Date.parse(started.deadlineAt) - Date.parse(started.startedAt)).toBe(started.items.length * 60_000)
    const initialAnswered = started.items.filter((i: any) => i.selectedOptionId !== null).length
    const firstPending = started.items.find((i: any) => i.selectedOptionId === null).position
    for (let index = 0; index < 2; index++) {
      await page.getByRole('radio').first().check()
      const saved = page.waitForResponse(res => res.url().endsWith('/answers') && res.request().method() === 'POST')
      await page.getByRole('button', { name: 'Next question', exact: true }).click()
      expect((await saved).status()).toBe(200)
      await expect(page.getByText('Question ' + (firstPending + index + 1), { exact: true })).toBeVisible()
    }
    const savedAttempt = await get(page, BASE + '/' + started.id)
    expect(savedAttempt.items.filter((i: any) => i.selectedOptionId !== null)).toHaveLength(initialAnswered + 2)
    await r.expectedMet('Two choices are acknowledged by the server; the original deadline is running.', [page.locator('main')], 'TC-WF05-F02-saved-answers')
    await page.goto('/employee/overview')
    await r.step('L&D activates a replacement: 1 question per group, 6 seconds per question. The existing paper must remain frozen.')
    await policyDialog(); const replacement = await activate(await fillPolicy('1', '1', '6'))
    expect(replacement.active.id).not.toBe(active.active.id)
    await r.expectedMet('Replacement policy applies to new papers only.', [page.getByRole('row').filter({ hasText: 'Application Developer' })], 'TC-WF05-S01-replacement-active')
    await actor(aContext, '/employee/baseline-assessment/' + started.id)
    await expect(page.getByRole('radio').first()).toBeVisible()
    const resumed = await get(page, BASE + '/' + started.id)
    expect(resumed.items).toEqual(savedAttempt.items)
    expect(resumed.groups).toEqual(savedAttempt.groups)
    expect(resumed.deadlineAt).toBe(started.deadlineAt)
    expect(Date.parse(resumed.observedAt)).toBeGreaterThan(Date.parse(savedAttempt.observedAt))
    await r.step('Employee A resumes: identical paper, saved choices and original deadline; time away is deducted.')
    const firstQuestion = page.getByRole('button', { name: /Question 1\b/i }).first()
    if (await firstQuestion.count()) await firstQuestion.click()
    await r.expectedMet('Questions, saved choices and deadline are unchanged after the replacement.', [page.locator('main')], 'TC-WF05-F02-resumed')
    await actor(bContext, '/employee/baseline-assessment/' + started.id)
    const denied = await page.request.get(BASE + '/' + started.id)
    expect([403, 404]).toContain(denied.status())
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByRole('alert')).toBeVisible()
    await r.step('Employee B: the backend denies access to Employee A’s private paper.')
    await r.expectedMet('A different Employee cannot read this assessment.', [page.getByRole('alert')], 'TC-WF05-F02-owner-denied')
    checks.push({ id: 'TC-WF05-F02', status: 'Passed', detail: { attemptId: started.id, deadline: started.deadlineAt, savedAnswers: 2, peerStatus: denied.status() } })
    await r.passed(cases[1])

    console.log('WF05: recording F03 and natural deadline expiry')
    await r.section(3, 3, cases[2], ['Manual submit for A; a separate real short paper for B. No deadline edits or clock mocking.'])
    await actor(aContext, '/employee/baseline-assessment/' + started.id)
    await expect(page.getByRole('radio').first()).toBeVisible()
    await r.step('Employee A submits and confirms. Reopening and replaying the exact command must retain one result.')
    const submit = page.waitForRequest(req => req.url().endsWith('/submit') && req.method() === 'POST')
    await page.getByRole('button', { name: 'Submit assessment', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Confirm/i }).click()
    const submittedRequest = await submit
    await expect.poll(async () => (await get(page, BASE + '/' + started.id)).state).toBe('FINALIZED')
    const manual = await get(page, BASE + '/' + started.id + '/result')
    expect(manual.finishReason).toBe('SUBMITTED')
    const replay = await command(page, BASE + '/' + started.id + '/submit', submittedRequest.postDataJSON(), 'POST', submittedRequest.headers()['idempotency-key'])
    expect(replay.status(), await replay.text()).toBe(200)
    expect(stable(await get(page, BASE + '/' + started.id + '/result'))).toEqual(stable(manual))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('summary').filter({ hasText: 'Attempt details' }).click()
    await expect(page.getByText('Submitted by you.', { exact: true })).toBeVisible()
    await r.expectedMet('FINALIZED / SUBMITTED: the stored result survives replay and refresh.', [page.locator('main')], 'TC-WF05-F03-submitted')
    await actor(bContext, '/employee/upskilling?tab=roles')
    await r.step('Employee B starts a new paper using the replacement policy; leave unanswered questions for real timeout.')
    const bStart = page.waitForResponse(res => res.url().endsWith(BASE) && res.request().method() === 'POST')
    await page.getByRole('button', { name: /^(Start|Retake).*Baseline|^Start assessment$|^Take required baseline$/i }).first().click()
    const bStartedResponse = await bStart; expect(bStartedResponse.status(), await bStartedResponse.text()).toBe(200)
    const bStarted = snapshot(await bStartedResponse.json())
    expect(bStarted.items.length).toBeLessThan(started.items.length)
    expect(Date.parse(bStarted.deadlineAt) - Date.parse(bStarted.startedAt)).toBe(bStarted.items.length * 6000)
    await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
    await page.getByRole('radio').first().check()
    const answerRequest = page.waitForRequest(req => req.url().endsWith('/answers') && req.method() === 'POST')
    await page.getByRole('button', { name: 'Next question', exact: true }).click()
    const capturedAnswer = await answerRequest
    await expect.poll(async () => (await get(page, BASE + '/' + bStarted.id)).items.filter((x: any) => x.selectedOptionId !== null).length).toBe(1)
    await r.expectedMet('New paper uses the new shorter policy; one answer is saved, remaining questions unanswered.', [page.locator('main')], 'TC-WF05-F03-before-timeout')
    await r.step('Wait for the original server deadline. The browser clock and database deadline are unchanged.')
    await expect.poll(async () => (await get(page, BASE + '/' + bStarted.id)).state, { timeout: 150_000, intervals: [2000] }).toBe('FINALIZED')
    const timed = await get(page, BASE + '/' + bStarted.id + '/result')
    expect(timed.finishReason).toBe('DEADLINE')
    expect(timed.items.filter((i: any) => i.selectedOptionId !== null)).toHaveLength(1)
    expect(timed.results.reduce((sum: number, g: any) => sum + g.correctCount, 0)).toBeLessThanOrEqual(1)
    const late = await command(page, BASE + '/' + bStarted.id + '/answers', capturedAnswer.postDataJSON())
    expect([200, 409, 422]).toContain(late.status())
    const afterLate = await get(page, BASE + '/' + bStarted.id + '/result')
    expect(stable(afterLate)).toEqual(stable(timed))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('summary').filter({ hasText: 'Attempt details' }).click()
    await expect(page.getByText('Time expired. Unanswered questions received no points.', { exact: true })).toBeVisible()
    await r.expectedMet('FINALIZED / DEADLINE: late answers do not change the saved result.', [page.locator('main')], 'TC-WF05-S02-deadline')
    for (const [owner, attempt] of [[employeeA, manual], [employeeB, timed]] as const) {
      const history = await get(owner, BASE + '/history?page=0&size=20&purpose=BASELINE')
      expect(history.filter((x: any) => x.id === attempt.id)).toHaveLength(1)
    }
    expect(await officialEvidence(employeeA)).toEqual(beforeA)
    expect(await officialEvidence(employeeB)).toEqual(beforeB)
    await r.step('Compare official evidence before and after both Baselines: no achievement was added or removed.')
    await actor(aContext, '/employee/my-mastery')
    await expect(page.getByRole('heading').first()).toBeVisible()
    await r.expectedMet('Baseline diagnostics are saved separately; official evidence is unchanged for both Employees.', [page.locator('main')], 'TC-WF05-F03-achievements-unchanged')
    expect(runtimeErrors).toEqual([])
    checks.push({ id: 'TC-WF05-F03', status: 'Passed', detail: { submitted: manual.id, timedOut: timed.id, lateAnswerStatus: late.status(), existingOfficialEvidenceA: beforeA.length, existingOfficialEvidenceB: beforeB.length } }, { id: 'TC-WF05-S02', status: 'Passed' })
    await r.passed(cases[2])
    await info.attach('case-results', { body: JSON.stringify(checks, null, 2), contentType: 'application/json' })
  } finally {
    writeFileSync(path.join(OUT, 'case-results.json'), JSON.stringify({ run: RUN, url: baseURL, mockApis: false, clockOverrides: false, checks, runtimeErrors, completed: checks.some(c => c.id === 'TC-WF05-S02') }, null, 2))
    if (recorder) await recorder.finish(path.join(OUT, 'videos', 'TC-WF05-baseline-assessment.webm'))
    for (const context of contexts) await context.close()
    console.log('WF05 evidence run:', OUT)
  }
})
