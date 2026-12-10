import { expect, test, type Browser, type Page, type Route } from '@playwright/test'
import { createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'

// Walkthrough screenshots: an Employee submits certificate evidence, then an Expert reviews and approves it.
// Real sign-in and pathway on the Compose stack (SYSTEM_TEST_BASE_URL); every certificate endpoint is mocked in the
// browser, so nothing is uploaded, submitted or decided on the server.
test.setTimeout(240_000)
const SHOTS = process.env.CERT_FLOW_ARTIFACTS ?? '../documents/testing/system/evidence/CERT-submit-approve-mock/'
const password = 'Password123!' // DemoOrganizationsSeedBootstrap.DEFAULT_PASSWORD
const employee = 'linh.bui@mekong-cloud.example.com', expert = 'bao.nguyen@mekong-cloud.example.com'
const certificate = { id: 'cert-cka', version: 'v1', name: 'Certified Kubernetes Administrator (CKA)', referenceUrl: 'https://www.cncf.io/training/certification/cka/', description: 'Validates the skills to install, configure and manage production Kubernetes clusters.' }
const content = 'BT /F1 20 Tf 40 220 Td (Certified Kubernetes Administrator) Tj /F1 13 Tf 0 -40 Td (Awarded to: Bui Minh Linh) Tj 0 -24 Td (Certificate ID: CKA-2026-0042) Tj 0 -24 Td (Issued: 2026-11-28) Tj ET'
const pdf = Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 460 300]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${content.length}>>stream\n${content}\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`)
const file = { name: 'cka-certificate.pdf', mimeType: 'application/pdf', buffer: pdf }
type Json = Record<string, unknown>

// In-memory "server" shared by both browser contexts.
const store: { submission: Json | null } = { submission: null }

async function signedIn(browser: Browser, email: string) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  // Same UI sign-in as workspaceLogin, with a longer wait for a busy local stack.
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(/\/workspace\//, { timeout: 120_000 })
  return page
}
const shot = (page: Page, name: string) => page.screenshot({ path: SHOTS + name })
const fileRoute = (route: Route) => route.fulfill({ body: pdf, headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file.name}"` } })

async function mockEmployee(page: Page) {
  await page.route('**/api/v1/employee/pathway', async route => {
    const response = await route.fetch(), body = await response.json() as { steps: Json[] }
    for (const step of body.steps) if ((step.requirement as Json).skillName === 'Kubernetes') { step.certificate = certificate; step.learningLocked = false }
    await route.fulfill({ response, json: body })
  })
  await page.route('**/api/v1/employee/pathways/*/certificate-uploads', route => route.fulfill({ status: 201, json: { assetId: 'asset-cka', filename: file.name, mediaType: file.mimeType, byteSize: pdf.length, sha256: createHash('sha256').update(pdf).digest('hex') } }))
  await page.route('**/api/v1/employee/pathways/*/certificate-submissions**', async route => {
    const requestId = new URL(route.request().url()).pathname.split('/')[5]
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { expected: { revision: number; stepId: string } }
      store.submission = { id: 'sub-cka', learnerName: 'Bui Minh Linh', requestId, stepId: body.expected.stepId, learnerId: 'learner-linh', revision: 1, status: 'PENDING',
        requirement: { skillId: 'skill-k8s', skillName: 'Kubernetes', knowledgeLevel: 'FOUNDATION', skillVersion: 'v1', provision: 'CERTIFICATE_ONLY', outcomeCodes: [] }, certificate,
        evidenceKind: 'PDF', link: null, filename: file.name, mediaType: file.mimeType, byteSize: pdf.length, submittedAt: new Date().toISOString(), replacesSubmissionId: null, decision: null }
      return route.fulfill({ status: 201, json: store.submission })
    }
    return route.fulfill({ json: store.submission ? [store.submission] : [] })
  })
  await page.route('**/api/v1/employee/certificate-submissions/*/file', fileRoute)
}

async function mockExpert(page: Page) {
  await page.route('**/api/v1/expert/certificate-submissions**', route => {
    const url = new URL(route.request().url()), [, , , , , id, action] = url.pathname.split('/')
    const current = store.submission!
    if (!id) return route.fulfill({ json: (current.status === 'PENDING') === (url.searchParams.get('status') !== 'REVIEWED') ? [current] : [] })
    if (action === 'file') return fileRoute(route)
    if (action === 'decision' && route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { decision: string; reason: string }
      store.submission = { ...current, status: body.decision, revision: Number(current.revision) + 1, decision: { decision: body.decision, reason: body.reason, expertId: 'expert-bao', decidedAt: new Date().toISOString() } }
      return route.fulfill({ json: store.submission })
    }
    return route.fulfill({ json: current })
  })
}

async function openCertificate(page: Page) {
  await page.goto('/workspace/mekong-cloud/employee/pathway')
  await page.getByRole('region', { name: /roadmap/i }).waitFor({ timeout: 120_000 })
  await page.getByRole('button', { name: /Skill requirement.*Kubernetes/ }).click()
  await page.getByRole('button', { name: /^Certificate.*Certified Kubernetes Administrator/ }).click()
}

test('Employee submits certificate evidence; Expert reviews it inline and approves (mocked certificate API)', async ({ browser }) => {
  mkdirSync(SHOTS, { recursive: true })
  const learner = await signedIn(browser, employee); await mockEmployee(learner)

  await test.step('E1 certificate details on the pathway', async () => {
    await openCertificate(learner)
    await expect(learner.getByRole('button', { name: 'Submit certificate evidence' })).toBeVisible()
    await shot(learner, 'E1-certificate-details.png')
  })
  const dialog = learner.getByRole('dialog').last()
  await test.step('E2 Employee attaches the PDF', async () => {
    await learner.getByRole('button', { name: 'Submit certificate evidence' }).click()
    await dialog.getByRole('tab', { name: /file/i }).click()
    await dialog.locator('input[type=file]').setInputFiles(file)
    await shot(learner, 'E2-attach-file.png')
  })
  await test.step('E3 after submitting: pending review, evidence viewable inline', async () => {
    await dialog.getByRole('button', { name: /^Submit/ }).last().click()
    await expect(dialog.getByRole('status').filter({ hasText: /review/i }).first()).toBeVisible()
    await dialog.getByRole('button', { name: /View evidence/ }).click()
    await expect(dialog.getByTestId('certificate-evidence-preview').locator('iframe')).toHaveAttribute('src', /^blob:/)
    await learner.waitForTimeout(1200); await shot(learner, 'E3-submitted-pending.png')
  })
  expect(store.submission?.status).toBe('PENDING')

  const reviewer = await signedIn(browser, expert); await mockExpert(reviewer)
  await test.step('X1 Expert sees the submission in the Pending queue', async () => {
    await reviewer.goto('/workspace/mekong-cloud/expert/certificates?tab=review')
    await expect(reviewer.getByRole('row', { name: /Bui Minh Linh/ })).toBeVisible({ timeout: 60_000 })
    await shot(reviewer, 'X1-expert-queue.png')
  })
  const review = reviewer.getByRole('dialog').first()
  await test.step('X2 Expert opens the review: PDF inline beside the decision panel', async () => {
    await reviewer.getByRole('row', { name: /Bui Minh Linh/ }).getByRole('button').click()
    await expect(review.getByTestId('certificate-evidence-preview').locator('iframe')).toHaveAttribute('src', /^blob:/)
    await review.getByLabel('Reason (required for rejection)').fill('Certificate ID CKA-2026-0042 verified; issued to the learner and still valid.')
    await reviewer.waitForTimeout(1200); await shot(reviewer, 'X2-expert-review.png')
  })
  await test.step('X3 Approve asks for confirmation', async () => {
    await review.getByRole('button', { name: 'Approve' }).click()
    await expect(reviewer.getByRole('dialog', { name: 'Confirm evidence decision' })).toBeVisible()
    await shot(reviewer, 'X3-confirm-approve.png')
  })
  await test.step('X4 approved: decision recorded and shown in Review history', async () => {
    await reviewer.getByRole('dialog', { name: 'Confirm evidence decision' }).getByRole('button', { name: 'Confirm' }).click()
    await expect(review.getByText('Review decision')).toBeVisible()
    await reviewer.waitForTimeout(800); await shot(reviewer, 'X4-approved.png')
  })
  expect(store.submission?.status).toBe('APPROVED')

  await test.step('E4 Employee sees the approval and the Expert note', async () => {
    await learner.reload(); await openCertificate(learner)
    await learner.getByRole('button', { name: 'Submit certificate evidence', exact: true }).click()
    await expect(learner.getByRole('dialog').last().getByText(/CKA-2026-0042 verified/)).toBeVisible()
    await shot(learner, 'E4-employee-approved.png')
  })
})
