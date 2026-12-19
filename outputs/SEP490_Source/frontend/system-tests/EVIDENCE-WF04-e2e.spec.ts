import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import {
  bankWrite, confirmQuestionAction, createQuestionDraft, EXPERT, LD, openBank, openQuestionDetails, questionByPrompt, questionMenu,
  requireStack, runId, searchQuestion, signIn,
} from './wf0304Stack'

/* E2E workflow evidence TC-WF04-E2E01: Expert creates → submits → L&D views and approves → Published (one video). */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF03-04')
const RAW = path.resolve('test-results', 'evidence-wf0304', 'videos-raw-wf04-e2e')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const PROMPT = `R5 E2E ${runId()}: Which command shows the logs of a container?`
const FULL = { options: ['docker logs', 'docker inspect', 'docker top', 'docker stats'] as [string, string, string, string], explanation: 'docker logs prints the output of a container.' }
const E2E01: EvidenceCase = {
  id: 'TC-WF04-E2E01',
  title: 'Question Bank workflow: create → submit → review → approve → published',
  preconditions: ['Expert Le Van Dat and L&D Manager Bui Thanh Quan are active in Lotus Digital.', 'MicroSkill Docker (Foundation) is active.'],
  expected: ['The Expert saves the question as Draft with a Q-… code and submits it.', 'The L&D Manager marks the exact version reviewed and approves it.', 'The question is Published for both roles.'],
}

test('TC-WF04-E2E01 Question Bank end-to-end workflow', async ({ browser, baseURL }) => {
  requireStack(baseURL)
  test.setTimeout(420_000)
  const r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
  const page = r.page
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  try {
    await r.intro('WF-04 Question Bank — End-to-end workflow', [E2E01], 'TC-WF04-E2E01')
    await r.section(1, 1, E2E01, [`Prompt: ${PROMPT}`, `Options: ${FULL.options.join(' · ')} (correct A)`, `Expert: ${EXPERT}`, `L&D Manager: ${LD}`])
    await r.step('Expert signs in, creates the question and clicks "Save draft"')
    await signIn(page, EXPERT)
    await createQuestionDraft(page, PROMPT, FULL)
    let row = await searchQuestion(page, PROMPT)
    await expect(row).toContainText('Draft')
    const { question } = await questionByPrompt(page.request, PROMPT)
    expect(question.code).toMatch(/^Q-/)
    await r.expectedMet(`Draft ${question.code.slice(0, 9)}… saved`, [row], 'TC-WF04-E2E01-draft')
    await r.step('Expert submits the question')
    const submitted = bankWrite(page)
    await questionMenu(page, row, 'Submit')
    expect((await submitted).status()).toBeLessThan(300)
    await expect(row).toContainText('Pending review', { timeout: 20_000 })
    await r.expectedMet('Pending review', [row], 'TC-WF04-E2E01-submitted')
    await r.step('L&D Manager signs in, opens "View details" and marks the version reviewed')
    await signIn(page, LD)
    await openBank(page, 'ld-manager')
    row = await searchQuestion(page, PROMPT)
    const details = await openQuestionDetails(page, row)
    const viewed = bankWrite(page)
    await details.getByRole('button', { name: 'Mark this version reviewed' }).click()
    expect((await viewed).status()).toBeLessThan(300)
    await r.step('L&D Manager clicks "Approve & publish" and "Confirm approval"')
    await details.getByRole('button', { name: 'Approve & publish' }).click()
    expect((await confirmQuestionAction(page, undefined, 'Confirm approval')).status()).toBeLessThan(300)
    await details.getByRole('button', { name: 'Close', exact: true }).first().click()
    await expect(row).toContainText('Published', { timeout: 20_000 })
    await r.expectedMet('Published in the L&D bank', [row], 'TC-WF04-E2E01-ld-published')
    await r.step('Expert signs in again and checks the question')
    await signIn(page, EXPERT)
    await openBank(page)
    row = await searchQuestion(page, PROMPT)
    await expect(row).toContainText('Published', { timeout: 20_000 })
    const { latest } = await questionByPrompt(page.request, PROMPT)
    expect(latest).toMatchObject({ number: 1, state: 'PUBLISHED' })
    await r.expectedMet('Published for the Expert; version 1 PUBLISHED', [row], 'TC-WF04-E2E01-published')
    await r.passed(E2E01)
  } finally {
    await r.finish(path.join(EVIDENCE, 'videos', 'TC-WF04-E2E01.webm'))
  }
})
