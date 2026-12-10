import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { attachWf02Harness, createInitialWf02State, WF02_SLUG } from './support/wf02MockHarness'

// Expert certificate review: submitted PDF/image evidence renders inline in the review dialog (API mocked; UI-only check).
const artifacts = process.env.CERT_PREVIEW_ARTIFACTS ?? 'test-results/cert-evidence-preview'
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 52>>stream\nBT /F1 18 Tf 40 100 Td (AWS Certified Developer) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
const png = readFileSync(path.resolve('public/apple-touch-icon.png'))
const base = (id: string, learnerName: string) => ({
  id, learnerName, requestId: 'req-1', stepId: 'step-1', learnerId: 'emp-1', revision: 3, status: 'PENDING',
  requirement: { skillId: 'sk-1', skillName: 'Cloud Deployment', knowledgeLevel: 'INTERMEDIATE', skillVersion: 'v1', provision: 'CERTIFICATE_ONLY' },
  certificate: { id: 'cert-1', version: 'v1', name: 'AWS Certified Developer – Associate', referenceUrl: 'https://aws.amazon.com/certification/', description: 'Validates AWS development skills.' },
  submittedAt: '2026-12-08T09:30:00Z', replacesSubmissionId: null, decision: null,
})
const submissions = [
  { ...base('sub-pdf', 'Nguyen Van A'), evidenceKind: 'PDF', link: null, filename: 'aws-developer.pdf', mediaType: 'application/pdf', byteSize: pdf.length },
  { ...base('sub-img', 'Tran Thi B'), evidenceKind: 'IMAGE', link: null, filename: 'badge.png', mediaType: 'image/png', byteSize: png.length },
  { ...base('sub-link', 'Le Van C'), evidenceKind: 'LINK', link: 'https://www.credly.com/badges/abc-123', filename: null, mediaType: null, byteSize: null },
  { ...base('sub-broken', 'Pham Thi D'), evidenceKind: 'PDF', link: null, filename: 'missing.pdf', mediaType: 'application/pdf', byteSize: 1200 },
]

async function setup(page: Page) {
  await attachWf02Harness(page, createInitialWf02State('DOMAIN_EXPERT'))
  await page.route('**/api/v1/expert/certificate-definitions', route => route.fulfill({ json: { drafts: [], published: [], skills: [], manager: false, experts: [] } }))
  // Registered after the harness, so these handlers take precedence for certificate endpoints.
  await page.route('**/api/v1/expert/certificate-submissions**', route => {
    const url = new URL(route.request().url()), parts = url.pathname.split('/'), id = parts[5]
    if (!id) return route.fulfill({ json: submissions })
    if (parts[6] === 'file') {
      if (id === 'sub-pdf') return route.fulfill({ body: pdf, headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="aws-developer.pdf"' } })
      if (id === 'sub-img') return route.fulfill({ body: png, headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment; filename="badge.png"' } })
      return route.fulfill({ status: 503, json: { code: 'PRIVATE_EVIDENCE_INTEGRITY_FAILURE', retryable: true, correlationId: 'c-1' } })
    }
    return route.fulfill({ json: submissions.find(item => item.id === id) })
  })
  await page.goto(`/workspace/${WF02_SLUG}/expert/certificates?tab=review`)
  await expect(page.getByRole('row', { name: /Nguyen Van A/ })).toBeVisible()
}
const openReview = (page: Page, learner: string) => page.getByRole('row', { name: new RegExp(learner) }).getByRole('button').click()

test('PDF evidence renders inline beside the decision panel (desktop)', async ({ page }) => {
  const errors: string[] = []; page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await setup(page); await openReview(page, 'Nguyen Van A')
  const preview = page.getByTestId('certificate-evidence-preview')
  await expect(preview.locator('iframe[title="aws-developer.pdf"]')).toHaveAttribute('src', /^blob:.*#view=FitH$/)
  await expect(preview.getByRole('link', { name: 'Open in new tab' })).toHaveAttribute('href', /^blob:/)
  await expect(preview.getByRole('link', { name: 'Download' })).toHaveAttribute('href', '/api/v1/expert/certificate-submissions/sub-pdf/file')
  const dialog = page.getByRole('dialog').first()
  await expect(dialog.getByRole('button', { name: 'Approve' })).toBeVisible()
  const [box, decision] = [await preview.boundingBox(), await dialog.getByText('Employee & requirement').boundingBox()]
  expect(box!.x).toBeLessThan(decision!.x) // two-column layout: evidence left, decision right
  await page.screenshot({ path: `${artifacts}/expert-pdf-desktop.png` })
  expect(errors.filter(text => !/favicon|404/.test(text))).toEqual([])
})

test('image evidence renders inline', async ({ page }) => {
  await setup(page); await openReview(page, 'Tran Thi B')
  const image = page.getByTestId('certificate-evidence-preview').getByRole('img', { name: 'badge.png' })
  await expect(image).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await page.screenshot({ path: `${artifacts}/expert-image-desktop.png` })
})

test('external link shows an open-in-new-tab card', async ({ page }) => {
  await setup(page); await openReview(page, 'Le Van C')
  await expect(page.getByText('www.credly.com', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open link' })).toHaveAttribute('href', 'https://www.credly.com/badges/abc-123')
  await page.screenshot({ path: `${artifacts}/expert-link-desktop.png` })
})

test('file failure shows retryable error state', async ({ page }) => {
  await setup(page); await openReview(page, 'Pham Thi D')
  await expect(page.getByTestId('certificate-evidence-preview').getByRole('alert')).toBeVisible()
  await expect(page.getByTestId('certificate-evidence-preview').locator('iframe')).toHaveCount(0)
  await page.screenshot({ path: `${artifacts}/expert-error-desktop.png` })
})

test('mobile stacks evidence above the decision panel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setup(page); await openReview(page, 'Nguyen Van A')
  const preview = page.getByTestId('certificate-evidence-preview')
  await expect(preview.locator('iframe')).toHaveAttribute('src', /^blob:/)
  const [box, decision] = [await preview.boundingBox(), await page.getByRole('dialog').first().getByText('Employee & requirement').boundingBox()]
  expect(box!.y).toBeLessThan(decision!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: `${artifacts}/expert-pdf-mobile.png` })
})
