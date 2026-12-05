import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import {
  confirmDialog, EXPERT, fillLesson, fillModuleDetails, LD, moduleByTitle, openApprovalRequest, openModules, requireStack, rowAction,
  runId, searchModule, signIn,
} from './wf0304Stack'

/* E2E workflow evidence TC-WF03-E2E01: Expert creates → submits → L&D approves → module released (one video). */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF03-04')
const RAW = path.resolve('test-results', 'evidence-wf0304', 'videos-raw-wf03-e2e')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const TITLE = `R5 E2E Docker networking ${runId()}`
const E2E01: EvidenceCase = {
  id: 'TC-WF03-E2E01',
  title: 'Learning Module workflow: create → submit → approve → released',
  preconditions: ['Expert Le Van Dat and L&D Manager Bui Thanh Quan are active in Lotus Digital.', 'The skill Docker is approved.'],
  expected: ['The Expert saves the module as Draft and submits it (Pending review).', 'The L&D Manager approves the exact revision.', 'The module is Published for both roles and revision 1 is RELEASED.'],
}

test('TC-WF03-E2E01 Learning Module end-to-end workflow', async ({ browser, baseURL }) => {
  requireStack(baseURL)
  test.setTimeout(420_000)
  const r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
  const page = r.page
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  try {
    await r.intro('WF-03 Learning Module — End-to-end workflow', [E2E01], 'TC-WF03-E2E01')
    await r.section(1, 1, E2E01, [`Module: ${TITLE}`, 'Skill Docker · Foundation · one text lesson', `Expert: ${EXPERT}`, `L&D Manager: ${LD}`])
    await r.step('Expert signs in, clicks "Create module" and fills details and lesson')
    await signIn(page, EXPERT)
    await openModules(page)
    await page.getByRole('button', { name: 'Create module' }).click()
    await fillModuleDetails(page, TITLE)
    const editor = await fillLesson(page)
    await r.step('Expert clicks "Save draft"')
    await editor.getByRole('button', { name: 'Save draft' }).click()
    await expect(editor).toBeHidden({ timeout: 90_000 })
    let row = await searchModule(page, TITLE)
    await expect(row).toContainText('Draft')
    await r.expectedMet('Draft saved by Le Van Dat', [row], 'TC-WF03-E2E01-draft')
    await r.step('Expert submits the module for review')
    await rowAction(page, row, 'Submit for review')
    expect((await confirmDialog(page)).status()).toBe(200)
    await expect(row).toContainText('Pending review', { timeout: 20_000 })
    await r.expectedMet('Pending review', [row], 'TC-WF03-E2E01-submitted')
    await r.step('L&D Manager signs in, opens the approval request and approves')
    await signIn(page, LD)
    const review = await openApprovalRequest(page, TITLE)
    await expect(review).toContainText('Le Van Dat')
    await review.getByRole('button', { name: 'Approve and release' }).click()
    expect((await confirmDialog(page)).status()).toBe(200)
    await openModules(page, 'ld-manager')
    row = await searchModule(page, TITLE)
    await expect(row).toContainText('Published', { timeout: 20_000 })
    await r.expectedMet('Published in the L&D Module Directory', [row], 'TC-WF03-E2E01-ld-published')
    await r.step('Expert signs in again and checks the module')
    await signIn(page, EXPERT)
    await openModules(page)
    row = await searchModule(page, TITLE)
    await expect(row).toContainText('Published', { timeout: 20_000 })
    const doc = await moduleByTitle(page.request, TITLE)
    expect(doc.revisions.map(v => v.state)).toEqual(['RELEASED'])
    await r.expectedMet('Published for the Expert; revision 1 RELEASED', [row], 'TC-WF03-E2E01-released')
    await r.passed(E2E01)
  } finally {
    await r.finish(path.join(EVIDENCE, 'videos', 'TC-WF03-E2E01.webm'))
  }
})
