import path from 'node:path'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import {
  confirmDialog, createModuleDraft, csrfPost, EXPERT, fillModuleDetails, helperPage, LD, MODULES, moduleByTitle, openApprovalRequest,
  openModules, PEER_EXPERT, requireStack, rowAction, runId, searchModule, signIn, submitModuleViaUi,
} from './wf0304Stack'

/*
 * System-test evidence for WF-03 Learning Module management: TC-WF03-ST01 – ST06 of
 * documents/testing/report_5/An/System-Test, recorded as ONE video with one section per test case.
 * Runs on the isolated alg-report5-an stack. ST06 prepares its submitted module in an unrecorded browser.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF03-04')
const RAW = path.resolve('test-results', 'evidence-wf0304', 'videos-raw-wf03')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const RUN = runId()
const TITLE = `R5 Docker basics ${RUN}`
const RETURN_TITLE = `R5 Docker volumes ${RUN}`
const FEEDBACK = 'Add a hands-on exercise that mounts a named volume.'

const c = (id: string, title: string, preconditions: string[], expected: string[]): EvidenceCase => ({ id, title, preconditions, expected })
const ST01 = c('TC-WF03-ST01', 'Expert creates a module with one skill, a knowledge level and a lesson',
  ['Expert Le Van Dat is signed in.', 'The skill Docker is active and approved in Lotus Digital.'],
  ['"Draft saved" is shown after "Save draft".', 'The module is listed with Le Van Dat as responsible Expert, skill Docker, level Foundation and status Draft.'])
const ST02 = c('TC-WF03-ST02', 'Expert cannot continue or save a module without the required skill and level',
  ['Expert Le Van Dat is signed in.'],
  ['With only a title, "Save draft" and "Next →" stay disabled.', 'After Cancel no module with that title exists.'])
const ST03 = c('TC-WF03-ST03', 'Responsible Expert submits the draft module for review',
  ['The draft module of ST01 exists.'],
  ['After "Submit for review" → Confirm, the module status is "Pending review".', 'The module has revision 1 in state SUBMITTED.'])
const ST04 = c('TC-WF03-ST04', 'A peer Expert can only view a module owned by another Expert',
  ['The submitted module of ST03 is owned by Le Van Dat.', 'Peer Expert Duong Hanh is signed in.'],
  ['The row menu offers only "Details & history" (no Edit / Submit / Delete).', 'A direct submit request by the peer is rejected with HTTP 403.'])
const ST05 = c('TC-WF03-ST05', 'L&D Manager reviews the submitted module and approves it',
  ['The submitted module of ST03 is in the approval queue.', 'L&D Manager Bui Thanh Quan is signed in.'],
  ['The review dialog shows the exact submitted revision 1 and the responsible Expert.', 'After "Approve and release" → Confirm, the module is Published in the Module Directory.'])
const ST06 = c('TC-WF03-ST06', 'L&D Manager returns a module with mandatory feedback',
  ['A second module of Le Van Dat is submitted (prepared outside the video).', 'L&D Manager is signed in.'],
  ['Confirm is blocked while the feedback is empty.', 'After Confirm with feedback the module shows "Changes requested" and the Expert sees the feedback.'])
const CASES = [ST01, ST02, ST03, ST04, ST05, ST06]
const TOTAL = CASES.length

test.describe.configure({ mode: 'serial' })

test.describe('WF-03 system tests (TC-WF03-ST01 – ST06)', () => {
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
    await r.intro('WF-03 Learning Module management — System tests', CASES, 'TC-WF03')
  })

  test.afterAll(async () => {
    await r?.finish(path.join(EVIDENCE, 'videos', 'TC-WF03-system-tests.webm'))
  })

  test('TC-WF03-ST01 Expert creates a module draft', async () => {
    test.setTimeout(240_000)
    await r.section(1, TOTAL, ST01, [`Account: ${EXPERT}`, `Title: ${TITLE}`, 'Type: Lesson and practice · Skill: Docker · Level: Foundation',
      'Lesson: "Containers and images" (text)'])
    await r.step('Sign in as Expert and open Modules')
    await signIn(page, EXPERT)
    await openModules(page)
    await r.step('Click "Create module", enter the title, choose skill Docker and level Foundation')
    await page.getByRole('button', { name: 'Create module' }).click()
    await fillModuleDetails(page, TITLE)
    await r.step('Click "Next →" and write the text lesson')
    const editor = page.getByRole('dialog', { name: 'Module editor' })
    await editor.getByRole('button', { name: 'Next →' }).click()
    await editor.getByRole('textbox', { name: 'Lesson title' }).fill('Containers and images')
    await editor.getByRole('textbox', { name: 'Reading content' }).click()
    await page.keyboard.type('A container runs an image. Build an image with docker build and start it with docker run.')
    await r.step('Click "Save draft"')
    await editor.getByRole('button', { name: 'Save draft' }).click()
    await expect(editor).toBeHidden({ timeout: 90_000 })
    const toast = page.getByText(/^Draft saved\./).first()
    await expect(toast).toBeVisible({ timeout: 30_000 })
    await r.expectedMet('"Draft saved" is shown', [toast], 'TC-WF03-ST01-draft-saved')
    await r.step('Search the module in the Module Directory')
    const row = await searchModule(page, TITLE)
    await expect(row).toContainText('Le Van Dat')
    await expect(row).toContainText('Docker')
    await expect(row).toContainText('Foundation')
    await expect(row).toContainText('Draft')
    await r.expectedMet('Listed: Le Van Dat · Docker · Foundation · Draft', [row], 'TC-WF03-ST01-draft-row')
    await r.passed(ST01)
  })

  test('TC-WF03-ST02 Module without skill and level cannot be saved', async () => {
    await r.section(2, TOTAL, ST02, [`Title only: ${TITLE} (incomplete)`, 'Skill: not selected · Level: not selected'])
    await openModules(page)
    const before = (await (await page.request.get(`${MODULES}/modules?search=${encodeURIComponent(`${TITLE} (incomplete)`)}`)).json()).total
    await r.step('Click "Create module" and enter only the title')
    await page.getByRole('button', { name: 'Create module' }).click()
    const editor = page.getByRole('dialog', { name: 'Module editor' })
    await editor.getByRole('textbox', { name: 'Title' }).fill(`${TITLE} (incomplete)`)
    const save = editor.getByRole('button', { name: 'Save draft' })
    const next = editor.getByRole('button', { name: 'Next →' })
    await expect(save).toBeDisabled()
    await expect(next).toBeDisabled()
    await r.expectedMet('"Save draft" and "Next →" are disabled', [save, next], 'TC-WF03-ST02-buttons-disabled')
    await r.step('Click "Cancel"')
    await editor.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(editor).toBeHidden()
    const after = (await (await page.request.get(`${MODULES}/modules?search=${encodeURIComponent(`${TITLE} (incomplete)`)}`)).json()).total
    expect(before).toBe(0)
    expect(after).toBe(0)
    await r.expectedMet('No module was created (search total 0 → 0)', [page.getByRole('heading', { name: 'Module Directory' })], 'TC-WF03-ST02-not-created')
    await r.passed(ST02)
  })

  test('TC-WF03-ST03 Responsible Expert submits the module', async () => {
    await r.section(3, TOTAL, ST03, [`Module: ${TITLE}`, 'Action: Submit for review'])
    await openModules(page)
    const row = await searchModule(page, TITLE)
    await r.step('Open the row menu and click "Submit for review"')
    await rowAction(page, row, 'Submit for review')
    await r.step('Click "Confirm"')
    expect((await confirmDialog(page)).status()).toBe(200)
    await expect(row).toContainText('Pending review', { timeout: 20_000 })
    const doc = await moduleByTitle(page.request, TITLE)
    expect(doc.revisions.at(-1)).toMatchObject({ number: 1, state: 'SUBMITTED' })
    await r.expectedMet('Status "Pending review"; revision 1 is SUBMITTED', [row], 'TC-WF03-ST03-pending-review')
    await r.passed(ST03)
  })

  test('TC-WF03-ST04 Peer Expert has read-only access', async () => {
    await r.section(4, TOTAL, ST04, [`Account: ${PEER_EXPERT}`, `Module owned by Le Van Dat: ${TITLE}`])
    await r.step('Sign in as the peer Expert and search the module')
    await signIn(page, PEER_EXPERT)
    await openModules(page)
    const row = await searchModule(page, TITLE)
    await r.step('Open the row menu')
    await row.getByRole('button', { name: /^Actions for / }).click()
    const details = page.getByText('Details & history', { exact: true }).last()
    await expect(details).toBeVisible()
    for (const forbidden of ['Edit', 'Submit for review', 'Delete draft']) await expect(page.getByText(forbidden, { exact: true })).toHaveCount(0)
    await r.expectedMet('Only "Details & history" is offered to the peer Expert', [details], 'TC-WF03-ST04-read-only-menu')
    await page.keyboard.press('Escape')
    await r.step('Send a direct submit request as the peer Expert')
    const doc = await moduleByTitle(page.request, TITLE)
    const denied = await csrfPost(page.request, `${MODULES}/modules/${doc.id}/actions`, { expectedVersion: doc.lockVersion, action: 'submit', feedback: null })
    expect(denied.status()).toBe(403)
    expect((await denied.json()).message).toBe('Only the responsible Expert can manage this module')
    await r.expectedMet('Direct submit by the peer → HTTP 403 "Only the responsible Expert can manage this module"', [row], 'TC-WF03-ST04-api-403')
    await r.passed(ST04)
  })

  test('TC-WF03-ST05 L&D Manager approves and releases the module', async () => {
    test.setTimeout(240_000)
    await r.section(5, TOTAL, ST05, [`Account: ${LD}`, `Module: ${TITLE} (revision 1)`, 'Decision: Approve and release'])
    await r.step('Sign in as L&D Manager and open Modules → approval queue')
    await signIn(page, LD)
    await r.step('Click "Review request" on the module')
    const review = await openApprovalRequest(page, TITLE)
    const overview = review.getByRole('region', { name: 'Request overview' })
    await expect(overview).toContainText('Le Van Dat')
    await expect(overview).toContainText('Publish revision')
    await r.expectedMet('Exact submitted revision 1 of Le Van Dat is shown', [overview.getByText('Revision 1', { exact: true })], 'TC-WF03-ST05-review')
    await r.step('Click "Approve and release" and Confirm')
    await review.getByRole('button', { name: 'Approve and release' }).click()
    expect((await confirmDialog(page)).status()).toBe(200)
    await r.step('Open the Module Directory and search the module')
    await openModules(page, 'ld-manager')
    const row = await searchModule(page, TITLE)
    await expect(row).toContainText('Published', { timeout: 20_000 })
    const doc = await moduleByTitle(page.request, TITLE)
    expect(doc.revisions.at(-1)?.state).toBe('RELEASED')
    await r.expectedMet('The module is Published (revision 1 RELEASED)', [row], 'TC-WF03-ST05-published')
    await r.passed(ST05)
  })

  test('TC-WF03-ST06 L&D Manager returns a module with feedback', async () => {
    test.setTimeout(300_000)
    const helper = await helperPage(browserRef, base, EXPERT)
    await createModuleDraft(helper, RETURN_TITLE)
    await submitModuleViaUi(helper, RETURN_TITLE)
    await r.section(6, TOTAL, ST06, [`Module: ${RETURN_TITLE} (submitted by Le Van Dat)`, `Feedback: "${FEEDBACK}"`])
    await r.step('Open the review request and click "Return for changes"')
    const review = await openApprovalRequest(page, RETURN_TITLE)
    await review.getByRole('button', { name: 'Return for changes' }).click()
    const dialog = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Confirm', exact: true }) }).last()
    const feedback = dialog.getByRole('textbox')
    await r.step('Click "Confirm" without feedback')
    await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
    expect(await feedback.evaluate(node => (node as HTMLTextAreaElement).validity.valueMissing)).toBe(true)
    await expect(dialog).toBeVisible()
    await r.expectedMet('Confirm is blocked: the feedback field is required', [feedback], 'TC-WF03-ST06-feedback-required')
    await r.step('Enter the feedback and Confirm')
    expect((await confirmDialog(page, FEEDBACK)).status()).toBe(200)
    await r.step('Sign in as the Expert and open the module details')
    await signIn(page, EXPERT)
    await openModules(page)
    const row = await searchModule(page, RETURN_TITLE)
    await expect(row).toContainText('Changes requested', { timeout: 20_000 })
    await rowAction(page, row, 'Details & history')
    const message = page.getByText(FEEDBACK).first()
    await expect(message).toBeVisible({ timeout: 20_000 })
    const doc = await moduleByTitle(page.request, RETURN_TITLE)
    expect(doc.revisions.at(-1)).toMatchObject({ state: 'RETURNED', feedback: FEEDBACK })
    await r.expectedMet('"Changes requested"; the Expert sees the L&D feedback', [message], 'TC-WF03-ST06-returned')
    await helper.context().close()
    await r.passed(ST06)
  })
})
