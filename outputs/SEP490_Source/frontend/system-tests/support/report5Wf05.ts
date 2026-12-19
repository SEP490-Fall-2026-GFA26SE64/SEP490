import { expect, type Browser, type Page, type TestInfo } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { EvidenceRecorder, type EvidenceCase } from '../evidenceRecorder'

export const rolesPage = '/employee/upskilling?tab=roles'
export const pathwayPage = '/employee/pathway?view=role'
export const base = '/api/v1/employee/baseline-attempts'
export const selection = '/api/v1/employee/target-role-selection'
export const pathway = '/api/v1/employee/pathway'
export const requests = '/api/v1/employee/initial-pathway-requests'
export const review = '/api/v1/expert/initial-pathways'
export const riasec = '/api/v1/employee/riasec'
const skillConfig = '/api/v1/assessment-policies/SKILL_ASSESSMENT/shared'

type Reference = { id: string; name: string }
type Role = Reference & { levels: Reference[] }
type Selection = { selectionId: string; revision: number; role: Role; levelId: string }
type PolicyWorkspace = {
  draft: { id: string; revision: number } | null
  active: { id: string; configuration: { baselineTiming: { secondsPerQuestion: number } } } | null
  activationRevision: number
  scope: { key: string; catalogHash: string; groups: { requirement: { knowledgeLevel: string } }[] }
}
type Question = { itemVersionId: string; position: number; groupId: string; selectedOptionId: string | null;
  mandatory: boolean; options: { id: string; text: string }[] }
type Group = { id: string; role: 'TARGET' | 'MAIN' | 'PREREQUISITE';
  requirement: { skillId: string; knowledgeLevel: string }; requiredCorrectCount: number }
export type Attempt = {
  attemptId: string; revision: number; state: string; finishReason: string | null; startedAt: string; deadlineAt: string;
  questions: Question[]; groups: Group[]; results: { groupId: string; passed: boolean; reasons: string[]; correctCount: number }[]
}
export type Pathway = {
  requestId: string; generationStatus: string; reviewStatus: string; revision: number; contentHash: string;
  reasonCode: string | null;
  roleId: string; levelId: string; targetReleased: boolean; timing: { state: string };
  steps: { id: string; kind: string; state: string; fulfilledEvidenceId: string | null; learningLocked: boolean;
    requirement: { skillId: string; skillName: string; knowledgeLevel: string };
    options: { moduleId: string; moduleRevision: number; title: string; contentVersion: string; completedAt: string | null }[];
    certificate: { name: string } | null }[]
}
type Credentials = { email: string; password?: string }
type LearningGoal = { skillId: string; knowledgeLevel: string }
export type Learner = Credentials & { role: string; level: string; baselineGaps?: LearningGoal[] }
type Plan = {
  manager?: Credentials
  expert?: Credentials
  learners: Record<string, Learner>
  answers?: Record<string, string>
  certificateTarget?: LearningGoal
  baselineGaps?: LearningGoal[]
  failingGenerationRequest?: string
  aiFailure?: Credentials
  unavailable?: Record<string, string>
}
const fixturePath = process.env.WF05_FIXTURE_FILE
if (!fixturePath) throw new Error('WF05_FIXTURE_FILE must identify fresh synthetic users in the isolated test stack.')
export const fixture: Plan = JSON.parse(readFileSync(path.resolve(fixturePath), 'utf8')) as Plan

export const manager = fixture.manager ?? { email: 'manager@technova.com' }
export const expert = fixture.expert ?? { email: 'expert@technova.com' }

export async function signIn(page: Page, credentials: Credentials) {
  await page.context().clearCookies()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const response = await command(page, 'POST', '/api/v1/workspace-auth/sign-in', {
    email: credentials.email,
    password: credentials.password ?? process.env.WF05_TEST_PASSWORD ?? 'Password123!',
  })
  expect(response.status(), 'sign in to the isolated test workspace').toBe(200)
}

export async function read<T>(page: Page, pathname: string): Promise<T> {
  const response = await page.request.get(pathname)
  expect(response.status(), pathname).toBe(200)
  const text = await response.text()
  return (text ? JSON.parse(text) : null) as T
}

export async function openWorkspacePage(page: Page, pathname: string) {
  const prefix = new URL(page.url()).pathname.match(/^\/workspace\/[^/]+/)?.[0] ?? ''
  await page.goto(prefix + pathname, { waitUntil: 'domcontentloaded' })
  const target = pathname.split('?')[0]
  await page.waitForURL(url => url.pathname.endsWith(target), { waitUntil: 'domcontentloaded' })
}

export async function command(page: Page, method: string, pathname: string, data?: unknown, key = crypto.randomUUID()) {
  const csrf = await read<{ headerName: string; token: string }>(page, '/api/v1/workspace-auth/csrf')
  return page.request.fetch(pathname, { method, data, headers: { [csrf.headerName]: csrf.token, 'Idempotency-Key': key } })
}

export async function chooseRole(page: Page, learner: Learner) {
  const current = (await read<{ selection: Selection | null }>(page, selection)).selection
  if (current?.role.name === learner.role && current.role.levels.find(level => level.id === current.levelId)?.name === learner.level) {
    return current
  }
  await openWorkspacePage(page, rolesPage + '&search=' + encodeURIComponent(learner.role))
  const row = page.getByRole('row').filter({ has: page.getByText(learner.role, { exact: true }) })
  await row.getByRole('button', { name: current?.role.name === learner.role ? 'Choose a level' : 'Choose Role', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Confirm Role' })
  await dialog.getByRole('radio', { name: new RegExp(learner.level, 'i') }).check()
  await expect(dialog.getByText(/\d+ months?/).first()).toBeVisible()
  const changed = page.waitForResponse(r => new URL(r.url()).pathname === selection && r.request().method() === 'PUT')
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
  expect((await changed).status()).toBe(200)
  await expect(dialog).toBeHidden()
  const saved = await read<{ selection: Selection }>(page, selection)
  expect(saved.selection.role.name).toBe(learner.role)
  expect(saved.selection.role.levels.find(level => level.id === saved.selection.levelId)?.name).toBe(learner.level)
  return saved.selection
}

/** Role policy setup for tests that start after staff configuration. */
export async function prepareBaseline(page: Page, roleId: string, count: number, passing: number, seconds: number) {
  const directory = await read<{ rows: { scope: { key: string; ownerId: string }; status: string }[] }>(
    page, '/api/v1/assessment-policies/BASELINE/scopes?status=ALL&owner=' + encodeURIComponent(roleId))
  const scope = directory.rows.find(row => row.scope.ownerId === roleId && row.status !== 'WAITING')?.scope
  expect(scope, 'The published Role must have a configurable Baseline scope in the manager workspace').toBeDefined()
  const url = '/api/v1/assessment-policies/BASELINE/scopes/' + scope!.key
  const state = await read<PolicyWorkspace>(page, url)
  const levels = [...new Set(state.scope.groups.map(group => group.requirement.knowledgeLevel))]
  const saved = await command(page, 'PUT', url + '/draft/editor', {
    commandKey: crypto.randomUUID(), draftId: state.draft?.id ?? null, expectedRevision: state.draft?.revision ?? 0,
    expectedCatalogHash: state.scope.catalogHash, expectedActivationRevision: state.activationRevision,
    editorState: { step: 3, completed: true, levels: levels.map(knowledgeLevel => ({ knowledgeLevel, totalCount: count, requiredCorrectCount: passing })),
      timeLimitSeconds: null, retakeWaitSeconds: 0, maxAttempts: 10, timePerQuestionSeconds: seconds },
  })
  expect(saved.status(), await saved.text()).toBe(200)
  const draft = (await saved.json() as PolicyWorkspace).draft!
  const response = await command(page, 'POST', url + '/activation', {
    commandKey: crypto.randomUUID(), draftId: draft.id, expectedRevision: draft.revision,
    expectedActivationRevision: state.activationRevision, expectedCatalogHash: state.scope.catalogHash,
  })
  expect(response.status(), await response.text()).toBe(200)
  return await response.json() as PolicyWorkspace
}

export async function readRole(page: Page, name: string) {
  const catalog = await read<Role[]>(page, '/api/v1/employee/target-roles?search=' + encodeURIComponent(name))
  const role = catalog.find(item => item.name === name)
  expect(role, 'published role in fixture').toBeDefined()
  return role!
}

export async function startBaseline(page: Page) {
  await openWorkspacePage(page, rolesPage)
  const start = page.getByRole('button', { name: /^(Start|Retake).*Baseline|^Start assessment$|^Take required baseline$/i }).first()
  const resume = page.getByRole('link', { name: 'Resume baseline', exact: true })
  await expect(start.or(resume)).toBeVisible()
  if (await resume.isVisible()) {
    await resume.click()
    await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
    return read<Attempt>(page, base + '/' + new URL(page.url()).pathname.split('/').at(-1))
  }
  const response = page.waitForResponse(r => new URL(r.url()).pathname === base && r.request().method() === 'POST')
  await start.click()
  const started = await response
  expect(started.status(), await started.text()).toBe(200)
  await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
  return await started.json() as Attempt
}

export async function finishPaper(page: Page) {
  await page.getByRole('button', { name: 'Submit assessment', exact: true }).click()
  const response = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/submit') && r.request().method() === 'POST')
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm submission' }).click()
  const submitted = await response
  expect(submitted.status(), await submitted.text()).toBe(200)
  return await submitted.json() as Attempt
}

export async function requestPathway(page: Page) {
  await openWorkspacePage(page, rolesPage)
  await page.getByRole('button', { name: 'Request pathway', exact: true }).click()
  const response = page.waitForResponse(r => new URL(r.url()).pathname === requests && r.request().method() === 'POST')
  await page.getByRole('dialog').getByRole('button', { name: 'Send request', exact: true }).click()
  const submitted = await response
  const acceptedAt = performance.now()
  expect(submitted.status(), await submitted.text()).toBe(202)
  const accepted = await submitted.json() as { requestId: string }
  return { ...accepted, acceptedAt }
}

export async function savedPathway(page: Page, id: string, predicate: (view: Pathway) => boolean) {
  let saved: Pathway | undefined
  await expect.poll(async () => {
    saved = await read<Pathway>(page, requests + '/' + id)
    return predicate(saved)
  }, { timeout: 80_000, intervals: [250] }).toBe(true)
  return saved!
}

export async function reviewPathway(page: Page, id: string, decision: 'confirmation' | 'rejection') {
  await openWorkspacePage(page, '/expert/pathway-review/' + id)
  const selected = decision === 'confirmation' ? /^(Approve|Confirm approval)$/i : /^Reject pathway$/i
  await page.getByRole('main').getByRole('button', { name: selected }).first().click()
  const dialog = page.getByRole('dialog')
  if (decision === 'rejection') await dialog.getByRole('textbox').fill('The selected provision needs review.')
  const response = page.waitForResponse(r => new URL(r.url()).pathname === review + '/' + id + '/' + decision)
  await dialog.getByRole('button', { name: decision === 'confirmation' ? /^Approve$/i : /^Reject pathway$/i }).click()
  const result = await response
  expect(result.status(), await result.text()).toBe(200)
  await expect(dialog).toBeHidden()
}

export async function official(page: Page) {
  const evidence: unknown[] = []
  for (let index = 0; index < 100; index++) {
    const current = await read<{ items: { kind: string }[]; hasMore: boolean }>(page, '/api/v1/employee/knowledge-profile?page=' + index)
    evidence.push(...current.items.filter(item => item.kind === 'EVIDENCE'))
    if (!current.hasMore) return evidence
  }
  throw new Error('Official evidence did not finish paginating')
}

async function openPathwayChoice(page: Page, step: Pathway['steps'][number], title: string) {
  await openWorkspacePage(page, pathwayPage)
  const choices = page.locator('[id$="-choices-' + step.id + '"]')
  const group = page.locator('.employee-graph-skill').filter({ has: choices })
  const skill = group.locator('.employee-graph-skill-node')
  await expect(skill).toHaveCount(1)
  if (await skill.getAttribute('aria-expanded') !== 'true') await skill.click()
  const branch = group.locator('.employee-graph-branch').filter({ has: choices })
  const node = branch.locator(':scope > .employee-graph-requirement')
  if (await node.getAttribute('aria-expanded') !== 'true') await node.click()
  await branch.getByRole('button').filter({ has: page.getByText(title, { exact: true }) }).first().click()
  return page.getByRole('dialog', { name: title, exact: true })
}

/** Only an explicit learner action starts the assessment of the approved submission. */
export async function assessCertificate(page: Page, step: Pathway['steps'][number], submissionId: string) {
  const details = await openPathwayChoice(page, step, step.certificate!.name)
  const action = details.getByRole('button', { name: /^(Take|Start|Retake|Open|Resume) Skill Assessment$/i }).first()
  await expect(action).toBeEnabled()
  const response = page.waitForResponse(r => new URL(r.url()).pathname === base && r.request().method() === 'POST')
  await action.click()
  const started = await response
  expect(started.status(), await started.text()).toBe(200)
  const paper = await started.json() as Attempt & { target: { stepId: string; certificateSubmissionId: string } }
  expect(paper.target).toMatchObject({ stepId: step.id, certificateSubmissionId: submissionId })
  await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
  return paper
}

export async function learn(page: Page, step: Pathway['steps'][number]) {
  const option = step.options[0]
  let details = await openPathwayChoice(page, step, option.title)
  const open = details.getByRole('link', { name: 'Open module', exact: true })
  await expect(open).toHaveAttribute('href', new RegExp('/employee/modules/' + encodeURIComponent(option.moduleId) + '$'))
  const assessment = /Open Skill Assessment|Take Skill Assessment|Start Skill Assessment|Retake Skill Assessment/i
  if (!step.options[0].completedAt) {
    await open.click()
    await page.waitForURL(/\/employee\/modules\//)
    const complete = page.getByRole('button', { name: 'Mark as completed', exact: true })
    const back = page.getByRole('button', { name: 'Back to Pathway', exact: true })
    await expect(complete.first().or(back)).toBeVisible()
    for (let lesson = 0; lesson < 30 && await complete.first().isVisible(); lesson++) {
      const end = page.locator('.learner-reading-body + [aria-hidden="true"]')
      const video = page.locator('video').first()
      if (await video.isVisible()) {
        await video.evaluate(async (player: HTMLVideoElement) => { await player.play() })
        await expect(complete.first()).toBeEnabled({ timeout: 120_000 })
      } else {
        await expect(end).toBeAttached()
        await expect.poll(async () => {
          await end.evaluate(marker => marker.scrollIntoView({ block: 'center' }))
          return complete.first().isEnabled()
        }, { timeout: 20_000, message: 'reading becomes eligible after the lesson end is visible' }).toBe(true)
      }
      await complete.first().click()
      await expect(page.getByRole('button', { name: 'Lesson completed', exact: true })).toBeVisible()
      const next = page.getByRole('button', { name: 'Next lesson', exact: true })
      if (!await next.isVisible()) break
      await next.click()
    }
    await back.click()
    details = await openPathwayChoice(page, step, option.title)
  }
  const action = details.getByRole('button', { name: assessment }).first()
  await expect(action).toBeEnabled()
  const response = page.waitForResponse(r => new URL(r.url()).pathname === base && r.request().method() === 'POST')
  await action.click()
  const started = await response
  expect(started.status(), await started.text()).toBe(200)
  await page.waitForURL(/baseline-assessment\/[0-9a-f-]+/)
  return await started.json() as Attempt
}

export async function answerPaper(page: Page, paper: Attempt, mode: 'pass' | 'prerequisite' | 'veto' | 'mandatory' | 'gaps', goals = fixture.baselineGaps) {
  const keys = fixture.answers ?? {}
  const failedGroup = paper.groups.find(group => group.role === 'PREREQUISITE')
  if (mode === 'prerequisite' || mode === 'veto') expect(failedGroup, 'fixture contains a prerequisite').toBeDefined()
  let inGroup = 0
  let missedMandatory = false
  for (const [index, question] of paper.questions.entries()) {
    await expect(page.getByRole('button', { name: new RegExp(`^Question ${question.position}:`) })).toHaveAttribute('aria-current', 'step')
    const key = keys[question.itemVersionId]
    expect(key, 'known answer for synthetic bank question ' + question.itemVersionId).toBeDefined()
    const group = paper.groups.find(g => g.id === question.groupId)
    const mandatory = mode === 'mandatory' && group?.role === 'MAIN' && question.mandatory && !missedMandatory
    if (mandatory) missedMandatory = true
    const gap = mode === 'gaps' && goals?.some(goal => goal.skillId === group?.requirement.skillId && goal.knowledgeLevel === group.requirement.knowledgeLevel)
    const fail = gap || mandatory || (question.groupId === failedGroup?.id &&
      (mode === 'veto' || (mode === 'prerequisite' && ++inGroup >= failedGroup.requiredCorrectCount)))
    const choice = question.options.find(option => fail ? option.id !== key : option.id === key)
    expect(choice).toBeDefined()
    const selected = page.getByRole('radio', { name: choice!.text, exact: true })
    await selected.check()
    await expect(selected).toBeChecked()
    const next = page.getByRole('button', { name: 'Next question', exact: true })
    if (index < paper.questions.length - 1) {
      await next.click()
      await expect.poll(async () => {
        const saved = await read<Attempt>(page, base + '/' + paper.attemptId)
        return saved.questions.find(item => item.position === question.position)?.selectedOptionId
      }).toBe(choice!.id)
    }
  }
  if (mode === 'mandatory') expect(missedMandatory, 'fixture has a mandatory MAIN question').toBe(true)
  return finishPaper(page)
}

export async function activateSkillSettings(page: Page) {
  await page.goto('/expert/skill-assessment-config')
  const configure = page.getByRole('button', { name: /^(Create configuration|Continue draft)$/i }).first()
  await configure.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Review', exact: true }).click()
  const request = page.waitForResponse(r => new URL(r.url()).pathname === skillConfig + '/commands' &&
    r.request().postDataJSON()?.action === 'SAVE_ACTIVATE', { timeout: 120_000 })
  await dialog.getByRole('button', { name: /Save & activate/i }).click()
  const saved = await request
  expect(saved.status(), await saved.text()).toBe(200)
  const policy = await read<{ active: { id: string } | null }>(page, skillConfig)
  expect(policy.active?.id).toBeTruthy()
}

export async function certificateSubmit(page: Page, current: Pathway, step: Pathway['steps'][number], link: string) {
  const details = await openPathwayChoice(page, step, step.certificate!.name)
  await details.getByRole('button', { name: 'Submit certificate evidence', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('tab', { name: 'Link', exact: true }).click()
  await dialog.getByLabel('HTTPS evidence link').fill(link)
  const result = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/' + current.requestId + '/certificate-submissions')
    && r.request().method() === 'POST')
  await dialog.getByRole('button', { name: 'Submit evidence', exact: true }).click()
  const submitted = await result
  expect(submitted.status(), await submitted.text()).toBe(201)
  await expect(dialog.getByText('Awaiting Expert review', { exact: true })).toBeVisible()
  return await submitted.json() as { id: string; status: string; revision: number }
}

export async function certificateDecision(page: Page, id: string, reject = false) {
  const detailUrl = '/api/v1/expert/certificate-submissions/' + id
  const submission = await read<{ learnerName: string; submittedAt: string; requirement: { skillName: string } }>(page, detailUrl)
  await openWorkspacePage(page, '/expert/certificates?tab=review')
  await expect(page.getByText('Certificate evidence review', { exact: true })).toBeVisible()
  const submittedAt = await page.evaluate(timestamp => new Date(timestamp).toLocaleString('en'), submission.submittedAt)
  const row = page.getByRole('row').filter({ hasText: submission.learnerName })
    .filter({ hasText: submission.requirement.skillName }).filter({ has: page.getByRole('cell', { name: submittedAt, exact: true }) })
  const [loaded] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === detailUrl && r.request().method() === 'GET'),
    row.getByRole('button', { name: 'Review', exact: true }).click(),
  ])
  expect(loaded.status()).toBe(200)
  const dialog = page.getByRole('dialog', { name: 'Review certificate evidence' })
  if (reject) {
    await expect(dialog.getByRole('button', { name: 'Reject evidence', exact: true })).toBeDisabled()
    await dialog.getByLabel('Notes / Reason (required to reject)').fill('Unreadable evidence')
  }
  await dialog.getByRole('button', { name: reject ? 'Reject evidence' : 'Approve evidence', exact: true }).click()
  const response = page.waitForResponse(r => new URL(r.url()).pathname === detailUrl + '/decision' && r.request().method() === 'POST')
  await page.getByRole('dialog', { name: 'Confirm evidence decision' }).getByRole('button', { name: 'Confirm', exact: true }).click()
  const result = await response
  expect(result.status(), await result.text()).toBe(200)
}

export async function openPendingPathway(page: Page, learner: Learner) {
  await signIn(page, learner)
  const target = await chooseRole(page, learner)
  let baseline: Attempt
  if (learner.baselineGaps?.length) {
    baseline = await completeBaselineForGaps(page, target, learner.baselineGaps)
  } else {
    await startBaseline(page)
    baseline = await finishPaper(page)
  }
  expect(baseline.results.some(result => !result.passed)).toBe(true)
  const accepted = await requestPathway(page)
  const pending = await savedPathway(page, accepted.requestId, item => item.reviewStatus === 'AWAITING_EXPERT_REVIEW')
  return { baseline, pending, acceptedAt: accepted.acceptedAt }
}

export async function completeBaselineForGaps(page: Page, target: Pick<Selection, 'selectionId' | 'revision'>, gaps: LearningGoal[]) {
  const response = await command(page, 'POST', base, {
    purpose: 'BASELINE', expectedSelectionId: target.selectionId, expectedSelectionRevision: target.revision,
  })
  expect(response.status(), await response.text()).toBe(200)
  let paper = await response.json() as Attempt
  const omitted = new Set(paper.groups.filter(group => gaps.some(goal => goal.skillId === group.requirement.skillId &&
    goal.knowledgeLevel === group.requirement.knowledgeLevel)).map(group => group.id))
  expect(omitted.size, 'all planned gaps must appear on the Baseline').toBe(gaps.length)
  for (const question of paper.questions.filter(item => !omitted.has(item.groupId))) {
    const correct = fixture.answers?.[question.itemVersionId]
    expect(correct, 'answer in the synthetic question bank').toBeDefined()
    const answer = await command(page, 'POST', base + '/' + paper.attemptId + '/answers', {
      expectedRevision: paper.revision, position: question.position, itemVersionId: question.itemVersionId, selectedOptionId: correct,
    })
    expect(answer.status(), await answer.text()).toBe(200)
    paper = await answer.json() as Attempt
  }
  const submitted = await command(page, 'POST', base + '/' + paper.attemptId + '/submit', { expectedRevision: paper.revision })
  expect(submitted.status(), await submitted.text()).toBe(200)
  const baseline = await submitted.json() as Attempt
  expect(baseline.results.filter(group => !group.passed).map(group => group.groupId).sort()).toEqual([...omitted].sort())
  return baseline
}

export async function recording(browser: Browser, baseURL: string | undefined, info: TestInfo, scenario: EvidenceCase,
  action: (page: Page, recorder: EvidenceRecorder) => Promise<void>) {
  const root = path.dirname(info.outputPath('case.json'))
  const pause = Number(process.env.EVIDENCE_PAUSE ?? '3000')
  if (!Number.isFinite(pause) || pause < 0) throw new Error('EVIDENCE_PAUSE must be a nonnegative number')
  const videoDir = process.env.WF05_VERIFY_ONLY === '1' ? undefined : path.join(root, 'raw')
  const recorder = await EvidenceRecorder.start(browser, baseURL, videoDir, root, pause)
  recorder.page.setDefaultTimeout(20_000)
  recorder.page.setDefaultNavigationTimeout(60_000)
  const errors: string[] = []
  recorder.page.on('pageerror', error => errors.push(error.message))
  try {
    await recorder.page.goto('/login', { waitUntil: 'domcontentloaded' })
    await recorder.intro(scenario.title, [scenario], 'TC-WF05')
    await recorder.section(1, 1, scenario, scenario.preconditions)
    await action(recorder.page, recorder)
    expect(errors).toEqual([])
    await recorder.passed(scenario)
  } finally {
    await recorder.finish(path.join(root, scenario.id + '.webm'))
  }
}
