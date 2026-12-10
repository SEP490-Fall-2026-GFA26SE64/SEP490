import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { workspaceLogin } from './subscriptionHelpers'

// Real Compose stack (SYSTEM_TEST_BASE_URL): Employee submits PDF / image evidence through the real API,
// then the assigned Expert opens the review dialog and sees it inline. Uses seeded Mekong Cloud demo accounts.
test.setTimeout(240_000)
const artifacts = process.env.CERT_PREVIEW_ARTIFACTS ?? 'test-results/cert-evidence-preview-real'
const password = process.env.CERT_SEED_PASSWORD ?? 'Password123!' // DemoOrganizationsSeedBootstrap.DEFAULT_PASSWORD
const experts = ['bao.nguyen@mekong-cloud.example.com', 'chi.vu@mekong-cloud.example.com']
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 420 300]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 60>>stream\nBT /F1 20 Tf 40 150 Td (Certified Kubernetes Admin) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
const png = readFileSync(path.resolve('public/apple-touch-icon.png'))
const cases = [
  { learner: 'linh.bui@mekong-cloud.example.com', certificate: 'cert-kubernetes', file: { name: 'cka-certificate.pdf', mimeType: 'application/pdf', buffer: pdf } },
  { learner: 'long.vo@mekong-cloud.example.com', certificate: 'cert-docker', file: { name: 'docker-badge.png', mimeType: 'image/png', buffer: png } },
]
type Json = Record<string, unknown>

async function csrf(request: APIRequestContext) { const r = await request.get('/api/v1/workspace-auth/csrf'); expect(r.ok()).toBeTruthy(); const j = await r.json() as Json; return { [String(j.headerName)]: String(j.token) } }
async function signedIn(browser: Browser, email: string) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await workspaceLogin(page, { email, password } as never); return page
}

/** Real Employee submission through the backend: current pathway → private upload → submission. Reuses an existing PENDING one. */
async function submit(page: Page, learner: string, certificate: string, file: { name: string; mimeType: string; buffer: Buffer }) {
  const r = await page.request.get('/api/v1/employee/pathway'); expect(r.ok(), `GET employee/pathway for ${learner}: ${r.status()}`).toBeTruthy()
  const pathway = await r.json() as Json, steps = pathway.steps as Json[]
  const step = steps.find(s => (s.certificate as Json | null)?.id === certificate) ?? steps.find(s => (s.requirement as Json)?.provision === 'CERTIFICATE_ONLY' && s.state === 'IN_PROGRESS'); expect(step, `${certificate} step for ${learner}: request=${pathway.requestId} steps=${JSON.stringify(steps.map(s => [s.state, s.certificate, (s.requirement as Json)?.provision, s.learningLocked]))}`.slice(0, 3000)).toBeTruthy()
  const requestId = String(pathway.requestId), stepId = String(step!.id)
  const history = await (await page.request.get(`/api/v1/employee/pathways/${requestId}/certificate-submissions?stepId=${stepId}&offset=0&limit=20`)).json() as Json[]
  const pending = history.find(item => item.status === 'PENDING' && item.filename === file.name); if (pending) return String(pending.id)
  const expected = { revision: Number(pathway.revision), contentHash: String(pathway.contentHash), stepId }
  const upload = await page.request.post(`/api/v1/employee/pathways/${requestId}/certificate-uploads`, { headers: { ...await csrf(page.request), 'Idempotency-Key': randomUUID() },
    multipart: { revision: String(expected.revision), contentHash: expected.contentHash, stepId, sha256: createHash('sha256').update(file.buffer).digest('hex'), file } })
  expect(upload.status(), await upload.text()).toBe(201)
  const assetId = String((await upload.json() as Json).assetId)
  const sent = await page.request.post(`/api/v1/employee/pathways/${requestId}/certificate-submissions`, { headers: { ...await csrf(page.request), 'Idempotency-Key': randomUUID(), 'Content-Type': 'application/json' },
    data: JSON.stringify({ expected, link: null, assetId, replacesSubmissionId: null }) })
  expect(sent.status(), await sent.text()).toBeLessThan(300)
  const body = await sent.json() as Json; expect(body.status).toBe('PENDING'); return String(body.id)
}

/** Signs in each Mekong Expert and returns the one whose real queue contains the submission. */
async function assignedExpert(browser: Browser, id: string) {
  for (const email of experts) {
    const page = await signedIn(browser, email)
    const queue = await page.request.get('/api/v1/expert/certificate-submissions?offset=0&limit=100&status=PENDING')
    if (queue.ok() && (await queue.json() as Json[]).some(item => item.id === id)) return page
    await page.context().close()
  }
  throw new Error('No Mekong Expert sees submission ' + id)
}

for (const item of cases) test(`real stack: Expert previews ${item.file.mimeType} evidence inline`, async ({ browser }) => {
  const employee = await signedIn(browser, item.learner)
  const id = await submit(employee, item.learner, item.certificate, item.file); await employee.context().close()
  const page = await assignedExpert(browser, id)
  const errors: string[] = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const failed: string[] = []; page.on('response', r => { if (r.url().includes('/certificate-submissions') && r.status() >= 400) failed.push(r.status() + ' ' + r.url()) })
  // Real file endpoint returns exactly the uploaded bytes.
  const raw = await page.request.get(`/api/v1/expert/certificate-submissions/${id}/file`)
  expect(raw.ok()).toBeTruthy(); expect(raw.headers()['content-type']).toContain(item.file.mimeType); expect(Buffer.compare(await raw.body(), item.file.buffer)).toBe(0)
  await page.goto('/workspace/mekong-cloud/expert/certificates?tab=review')
  const row = page.getByRole('row').filter({ hasText: item.certificate === 'cert-kubernetes' ? 'Kubernetes' : 'Docker' }).first()
  await expect(row).toBeVisible({ timeout: 60_000 })
  const detail = page.waitForResponse(r => r.url().endsWith('/expert/certificate-submissions/' + id))
  // Open the row that is this submission (queue rows do not show ids, so open rows until the dialog shows our file name).
  const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Review' }) })
  for (let index = 0; index < await rows.count(); index++) {
    await rows.nth(index).getByRole('button', { name: 'Review' }).click()
    const dialog = page.getByRole('dialog').first()
    if (await dialog.getByText(item.file.name, { exact: true }).isVisible({ timeout: 8_000 }).catch(() => false)) break
    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  }
  await detail
  const preview = page.getByTestId('certificate-evidence-preview')
  await expect(preview.getByText(item.file.name, { exact: true })).toBeVisible()
  await expect(preview.getByRole('link', { name: 'Open in new tab' })).toHaveAttribute('href', /^blob:/, { timeout: 30_000 })
  await expect(preview.getByRole('link', { name: 'Download' })).toHaveAttribute('href', `/api/v1/expert/certificate-submissions/${id}/file`)
  if (item.file.mimeType === 'application/pdf') await expect(preview.locator('iframe')).toHaveAttribute('src', /^blob:.*#view=FitH$/)
  else { const image = preview.getByRole('img', { name: item.file.name }); await expect(image).toHaveAttribute('src', /^blob:/); await expect.poll(() => image.evaluate(n => (n as HTMLImageElement).naturalWidth)).toBeGreaterThan(0) }
  await expect(page.getByRole('dialog').first().getByRole('button', { name: /Approve/ })).toBeVisible()
  await page.screenshot({ path: `${artifacts}/real-${item.certificate}.png` })
  expect(failed).toEqual([]); expect(errors.filter(t => !/favicon/.test(t))).toEqual([])
})
