import path from 'node:path'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import {
  BANK, bankWrite, confirmQuestionAction, createQuestionDraft, EMPLOYEE, EXPERT, helperPage, LD, openBank, openQuestionDetails,
  questionByPrompt, questionMenu, requireStack, runId, searchQuestion, signIn, ws,
} from './wf0304Stack'

/*
 * System-test evidence for WF-04 Question Bank: TC-WF04-ST01 – ST06 of
 * documents/testing/report_5/An/System-Test, recorded as ONE video with one section per test case.
 * Runs on the isolated alg-report5-an stack. ST04 prepares its submitted question in an unrecorded browser.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF03-04')
const RAW = path.resolve('test-results', 'evidence-wf0304', 'videos-raw-wf04')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const RUN = runId()
const PROMPT = `R5 ${RUN}: Which command lists the running containers?`
const INCOMPLETE = `R5 ${RUN}: Which flag publishes a container port? (incomplete)`
const RETURN_PROMPT = `R5 ${RUN}: Which command removes a stopped container?`
const FULL = { options: ['docker ps', 'docker images', 'docker build', 'docker pull'] as [string, string, string, string], explanation: 'docker ps lists the running containers.' }
const RETURN_FULL = { options: ['docker rm', 'docker stop', 'docker kill', 'docker pause'] as [string, string, string, string], explanation: 'docker rm removes a stopped container.' }
const RETURN_REASON = 'Option D is not plausible; replace it with docker restart.'
const RETIRE_REASON = 'Superseded by the docker container ls question.'
const CONFIRM_REASON = 'Retirement approved after review.'

const c = (id: string, title: string, preconditions: string[], expected: string[]): EvidenceCase => ({ id, title, preconditions, expected })
const ST01 = c('TC-WF04-ST01', 'Expert creates a complete question and saves it as a draft',
  ['Expert Le Van Dat is signed in.', 'The MicroSkill Docker with level Foundation is active in Lotus Digital.'],
  ['"Draft saved." is shown.', 'The question is listed with a server-generated code Q-…, skill Docker, level Foundation, Le Van Dat and status Draft.'])
const ST02 = c('TC-WF04-ST02', 'Expert submits an incomplete question',
  ['Expert Le Van Dat is signed in.', 'A draft without answer options exists (saved in this step).'],
  ['Submit is rejected with "Four nonempty distinct choices required".', 'The question remains Draft.'])
const ST03 = c('TC-WF04-ST03', 'Expert submits; L&D marks the version reviewed and approves it',
  ['The complete draft of ST01 exists.', 'L&D Manager Bui Thanh Quan can sign in.'],
  ['After Submit the question is Pending review.', '"Approve & publish" stays disabled until "Mark this version reviewed".', 'After "Confirm approval" the question is Published, reviewed by the L&D Manager.'])
const ST04 = c('TC-WF04-ST04', 'L&D Manager returns a submitted question with a reason',
  ['A second complete question of Le Van Dat is submitted (prepared outside the video).', 'L&D Manager is signed in.'],
  ['Confirm stays disabled while the reason is empty.', 'After Confirm the question is Draft and the history shows the reason.'])
const ST05 = c('TC-WF04-ST05', 'Expert requests retirement; L&D confirms it',
  ['The question of ST03 is Published.', 'Expert and L&D Manager can sign in.'],
  ['After the Expert request the question is still Published with a pending retirement request.', 'After L&D "Confirm availability request" the question is Retired.'])
const ST06 = c('TC-WF04-ST06', 'Employee cannot open the Question Bank',
  ['Employee Pham An is signed in.'],
  ['Both Question Bank routes show "Your authenticated role cannot enter this workspace." and no question content.', 'GET /api/v1/question-bank returns HTTP 403 "Question Bank staff access required".'])
const CASES = [ST01, ST02, ST03, ST04, ST05, ST06]
const TOTAL = CASES.length

test.describe.configure({ mode: 'serial' })

test.describe('WF-04 system tests (TC-WF04-ST01 – ST06)', () => {
  let r: EvidenceRecorder
  let page: Page
  let browserRef: Browser
  let base = ''

  test.beforeAll(async ({ browser, baseURL }) => {
    requireStack(baseURL)
    browserRef = browser
    base = baseURL!
    r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
    page = r.page
    await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
    await page.goto('/login')
    await r.intro('WF-04 Question Bank management — System tests', CASES, 'TC-WF04')
  })

  test.afterAll(async () => {
    await r?.finish(path.join(EVIDENCE, 'videos', 'TC-WF04-system-tests.webm'))
  })

  test('TC-WF04-ST01 Expert creates a complete question draft', async () => {
    test.setTimeout(240_000)
    await r.section(1, TOTAL, ST01, [`Account: ${EXPERT}`, `Prompt: ${PROMPT}`, `Options: ${FULL.options.join(' · ')} (correct A)`, 'MicroSkill: Docker · Level: Foundation'])
    await r.step('Sign in as Expert and open Assessment Bank')
    await signIn(page, EXPERT)
    await r.step('Click "Create question", fill the prompt, four options, correct answer, explanation, skill and level, then "Save draft"')
    await createQuestionDraft(page, PROMPT, FULL)
    const notice = page.getByText('Draft saved.', { exact: true }).first()
    await expect(notice).toBeVisible()
    await r.expectedMet('"Draft saved." is shown', [notice], 'TC-WF04-ST01-draft-saved')
    await r.step('Search the question in the Question Bank Directory')
    const row = await searchQuestion(page, PROMPT)
    for (const text of ['Docker', 'Foundation', 'Le Van Dat', 'Draft']) await expect(row).toContainText(text)
    const { question, latest } = await questionByPrompt(page.request, PROMPT)
    expect(question.code).toMatch(/^Q-[0-9A-F]{8}-/)
    expect(latest).toMatchObject({ number: 1, state: 'DRAFT' })
    await expect(row).toContainText(question.code.slice(0, 9))
    await r.expectedMet(`Listed as ${question.code.slice(0, 9)}… · Docker · Foundation · Le Van Dat · Draft`, [row], 'TC-WF04-ST01-draft-row')
    await r.passed(ST01)
  })

  test('TC-WF04-ST02 Incomplete question cannot be submitted', async () => {
    test.setTimeout(240_000)
    await r.section(2, TOTAL, ST02, [`Prompt: ${INCOMPLETE}`, 'Answer options: empty · Correct answer: none', 'MicroSkill: Docker · Level: Foundation'])
    await r.step('Create a draft with only prompt, skill and level, then "Save draft"')
    await createQuestionDraft(page, INCOMPLETE)
    const row = await searchQuestion(page, INCOMPLETE)
    await r.step('Open the row menu and click "Submit"')
    const rejected = bankWrite(page)
    await questionMenu(page, row, 'Submit')
    expect((await rejected).status()).toBe(400)
    const alert = page.getByRole('alert').filter({ hasText: 'Four nonempty distinct choices required' }).first()
    await expect(alert).toBeVisible()
    await expect(row).toContainText('Draft')
    const { latest } = await questionByPrompt(page.request, INCOMPLETE)
    expect(latest.state).toBe('DRAFT')
    await r.expectedMet('HTTP 400 "Four nonempty distinct choices required"; the question stays Draft', [alert, row], 'TC-WF04-ST02-rejected')
    await r.passed(ST02)
  })

  test('TC-WF04-ST03 Expert submits, L&D reviews and approves', async () => {
    test.setTimeout(240_000)
    await r.section(3, TOTAL, ST03, [`Question: ${PROMPT}`, `Expert: ${EXPERT}`, `L&D Manager: ${LD}`])
    await r.step('As Expert, open the row menu and click "Submit"')
    await openBank(page)
    let row = await searchQuestion(page, PROMPT)
    const submitted = bankWrite(page)
    await questionMenu(page, row, 'Submit')
    expect((await submitted).status()).toBeLessThan(300)
    await expect(row).toContainText('Pending review', { timeout: 20_000 })
    await r.expectedMet('The question is "Pending review"', [row], 'TC-WF04-ST03-pending-review')
    await r.step('Sign in as L&D Manager, search the question and open "View details"')
    await signIn(page, LD)
    await openBank(page, 'ld-manager')
    row = await searchQuestion(page, PROMPT)
    const details = await openQuestionDetails(page, row)
    const approve = details.getByRole('button', { name: 'Approve & publish' })
    await expect(approve).toBeDisabled()
    await r.expectedMet('"Approve & publish" is disabled before the version is marked reviewed', [approve], 'TC-WF04-ST03-approve-disabled')
    await r.step('Click "Mark this version reviewed"')
    const viewed = bankWrite(page)
    await details.getByRole('button', { name: 'Mark this version reviewed' }).click()
    expect((await viewed).status()).toBeLessThan(300)
    await expect(approve).toBeEnabled({ timeout: 20_000 })
    await r.step('Click "Approve & publish" and "Confirm approval"')
    await approve.click()
    expect((await confirmQuestionAction(page, undefined, 'Confirm approval')).status()).toBeLessThan(300)
    await expect(details.getByText('Published', { exact: true }).first()).toBeVisible({ timeout: 20_000 })
    const { latest } = await questionByPrompt(page.request, PROMPT)
    expect(latest.state).toBe('PUBLISHED')
    expect(latest.reviewedBy).toBeTruthy()
    await details.getByRole('button', { name: 'Close', exact: true }).first().click()
    await expect(row).toContainText('Published', { timeout: 20_000 })
    await r.expectedMet('The question is Published (reviewed by the L&D Manager)', [row], 'TC-WF04-ST03-published')
    await r.passed(ST03)
  })

  test('TC-WF04-ST04 L&D returns a question with a reason', async () => {
    test.setTimeout(300_000)
    const helper = await helperPage(browserRef, base, EXPERT)
    await createQuestionDraft(helper, RETURN_PROMPT, RETURN_FULL)
    const helperRow = await searchQuestion(helper, RETURN_PROMPT)
    const submitted = bankWrite(helper)
    await questionMenu(helper, helperRow, 'Submit')
    expect((await submitted).status()).toBeLessThan(300)
    await helper.context().close()
    await r.section(4, TOTAL, ST04, [`Question: ${RETURN_PROMPT} (submitted by Le Van Dat)`, `Reason: "${RETURN_REASON}"`])
    await r.step('Search the submitted question and open "View details"')
    await openBank(page, 'ld-manager')
    const row = await searchQuestion(page, RETURN_PROMPT)
    await expect(row).toContainText('Pending review')
    const details = await openQuestionDetails(page, row)
    await r.step('Click "Return with reason" and leave the reason empty')
    await details.getByRole('button', { name: 'Return with reason' }).click()
    const confirm = page.getByRole('dialog', { name: 'Confirm question action' })
    await expect(confirm.getByRole('button', { name: 'Confirm', exact: true })).toBeDisabled()
    await r.expectedMet('Confirm is disabled while the reason is empty', [confirm], 'TC-WF04-ST04-reason-required')
    await r.step('Enter the reason and click "Confirm"')
    expect((await confirmQuestionAction(page, RETURN_REASON)).status()).toBeLessThan(300)
    await r.step('Open "History & versions"')
    await details.getByRole('tab', { name: 'History & versions' }).click()
    const reason = details.getByText(RETURN_REASON).first()
    await expect(reason).toBeVisible({ timeout: 20_000 })
    await expect(details.getByText('Returned for changes').first()).toBeVisible()
    const { latest, history } = await questionByPrompt(page.request, RETURN_PROMPT)
    expect(latest.state).toBe('DRAFT')
    expect(history.some(h => h.reason === RETURN_REASON)).toBe(true)
    await r.expectedMet('Returned to Draft; history shows "Returned for changes" with the reason', [reason], 'TC-WF04-ST04-returned')
    await details.getByRole('button', { name: 'Close', exact: true }).first().click()
    await expect(row).toContainText('Draft')
    await r.passed(ST04)
  })

  test('TC-WF04-ST05 Expert requests retirement, L&D confirms', async () => {
    test.setTimeout(240_000)
    await r.section(5, TOTAL, ST05, [`Question: ${PROMPT} (Published in ST03)`, `Expert reason: "${RETIRE_REASON}"`, `L&D reason: "${CONFIRM_REASON}"`])
    await r.step('Sign in as Expert, open the row menu and click "Request retirement"')
    await signIn(page, EXPERT)
    await openBank(page)
    let row = await searchQuestion(page, PROMPT)
    await questionMenu(page, row, 'Request retirement')
    await r.step('Enter the reason and click "Confirm"')
    expect((await confirmQuestionAction(page, RETIRE_REASON)).status()).toBeLessThan(300)
    await expect(row).toContainText('Published')
    let state = await questionByPrompt(page.request, PROMPT)
    expect(state.question.retired).toBe(false)
    expect(state.question.request).toBeTruthy()
    await r.expectedMet('Still Published; a retirement request is pending', [row], 'TC-WF04-ST05-requested')
    await r.step('Sign in as L&D Manager, open "View details" and click "Confirm availability request"')
    await signIn(page, LD)
    await openBank(page, 'ld-manager')
    row = await searchQuestion(page, PROMPT)
    const details = await openQuestionDetails(page, row)
    await details.getByRole('button', { name: 'Confirm availability request' }).click()
    await r.step('Enter the reason and click "Confirm"')
    expect((await confirmQuestionAction(page, CONFIRM_REASON)).status()).toBeLessThan(300)
    const retired = details.getByText('Retired', { exact: true }).first()
    await expect(retired).toBeVisible({ timeout: 20_000 })
    state = await questionByPrompt(page.request, PROMPT)
    expect(state.question.retired).toBe(true)
    expect(state.history.some(h => h.action === 'RETIRE_CONFIRMED')).toBe(true)
    await r.expectedMet('Status Retired (RETIRE_CONFIRMED recorded)', [retired], 'TC-WF04-ST05-retired')
    await details.getByRole('button', { name: 'Close', exact: true }).first().click()
    await r.passed(ST05)
  })

  test('TC-WF04-ST06 Employee is blocked from the Question Bank', async () => {
    await r.section(6, TOTAL, ST06, [`Account: ${EMPLOYEE}`, 'Routes: /expert/assessment-bank and /ld-manager/question-bank'])
    await r.step('Sign in as Employee and open the Expert Assessment Bank route')
    await signIn(page, EMPLOYEE)
    const blocked = page.getByText('Your authenticated role cannot enter this workspace.')
    for (const route of ['/expert/assessment-bank', '/ld-manager/question-bank']) {
      await page.goto(ws(route), { waitUntil: 'domcontentloaded' })
      await expect(blocked).toBeVisible({ timeout: 30_000 })
      await expect(page.getByText(PROMPT)).toHaveCount(0)
      await expect(page.getByTestId('question-row')).toHaveCount(0)
    }
    await r.expectedMet('Both routes: "Your authenticated role cannot enter this workspace." — no questions or answers', [blocked], 'TC-WF04-ST06-blocked')
    await r.step('Request the Question Bank API as Employee')
    const denied = await page.request.get(BANK)
    expect(denied.status()).toBe(403)
    expect((await denied.json()).message).toBe('Question Bank staff access required')
    await r.expectedMet('GET /api/v1/question-bank → HTTP 403 "Question Bank staff access required"', [blocked], 'TC-WF04-ST06-api-403')
    await r.passed(ST06)
  })
})
