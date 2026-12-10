import { expect, test, type Browser, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

// Uploads the converted Demo files (current template) and their earlier-layout originals in the real UI. Preview only:
// nothing is confirmed or submitted. The Mekong organization has no Java backend Skills, so rows may report unknown
// Skills; what matters is that the current layout reaches the row preview and the earlier layout is refused.
const password = 'Password123!' // DemoOrganizationsSeedBootstrap.DEFAULT_PASSWORD
const expert = 'bao.nguyen@mekong-cloud.example.com'
// Question import needs an Expert with Question Bank Skills: Lotus Digital is the seed organization with a bank.
const questionExpert = { email: 'trung.ly@lotus-digital.example.com', password }
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const legacy = process.env.LEGACY_IMPORT_DIR ?? ''
const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const file = (path: string, mimeType = xlsx) => ({ name: path.split('/').pop()!, mimeType, buffer: readFileSync(path) })
const current = (name: string) => join(repo, 'Demo', name)
const earlier = (name: string) => join(legacy, name)

async function signedIn(browser: Browser, account = { email: expert, password }) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(account.email)
  await page.getByLabel('Password', { exact: true }).fill(account.password)
  const signed = page.waitForResponse(r => r.url().endsWith('/workspace-auth/sign-in') && r.request().method() === 'POST', { timeout: 120_000 })
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  expect((await signed).status()).toBe(200)
  await waitForWorkspaceEntry(page)
  return page
}
const forbidConfirmation = (page: Page) => page.route(/\/(imports\/confirm|imports\/[^/]+\/commit|certificate-definitions\/(import|submit|batch))/, route => route.abort())

test.describe.configure({ mode: 'serial' })
test.skip(!legacy, 'LEGACY_IMPORT_DIR must point at the original (earlier-layout) files')

test('modules: current ZIP reaches the preview, earlier ZIP asks for the current template', async ({ browser }, info) => {
  test.setTimeout(300_000)
  const page = await signedIn(browser); await forbidConfirmation(page)
  await page.goto('/workspace/mekong-cloud/expert/modules')
  const open = async () => { await page.getByRole('button', { name: 'Import modules', exact: true }).first().click(); return page.getByRole('dialog') }
  let dialog = await open()
  await dialog.getByLabel('Module import file').setInputFiles(file(earlier('05_Learning_Modules_Java_Backend_Demo.zip'), 'application/zip'))
  await expect(dialog.getByText(/Template changed|Mẫu đã thay đổi/).first()).toBeVisible({ timeout: 120_000 })
  await page.screenshot({ path: info.outputPath('M1-earlier-zip-refused.png') })
  await page.keyboard.press('Escape'); await page.reload()
  dialog = await open()
  await dialog.getByLabel('Module import file').setInputFiles(file(current('05_Learning_Modules_Java_Backend_Demo.zip'), 'application/zip'))
  await expect(dialog.getByText('New (will import)', { exact: true })).toBeVisible({ timeout: 180_000 })
  await expect(dialog.getByText(/Template changed|Mẫu đã thay đổi/)).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('M2-current-zip-preview.png') })
})

test('certificates: current file reaches the row check, earlier file asks for the current template', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const page = await signedIn(browser); await forbidConfirmation(page)
  await page.goto('/workspace/mekong-cloud/expert/certificates')
  const check = async (path: string) => {
    await page.getByRole('button', { name: 'Import certificates', exact: true }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Certificate Excel file').setInputFiles(file(path))
    await dialog.getByRole('button', { name: 'Check file', exact: true }).click()
    return dialog
  }
  let dialog = await check(earlier('06_Certificates_Java_Backend.xlsx'))
  await expect(dialog.getByText('Download the current template again and keep its sheet and column headers unchanged.')).toBeVisible({ timeout: 60_000 })
  await page.screenshot({ path: info.outputPath('C1-earlier-certificates-refused.png') })
  await page.keyboard.press('Escape'); await page.reload()
  dialog = await check(current('06_Certificates_Java_Backend.xlsx'))
  await expect(dialog.getByRole('button', { name: /Finish — nothing new to import|Review \d+ certificates/ })).toBeVisible({ timeout: 60_000 })
  await expect(dialog.getByText('Download the current template again and keep its sheet and column headers unchanged.')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('C2-current-certificates-rows.png') })
})

test('questions: current file reaches the server preview, earlier file is refused in the browser', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const page = await signedIn(browser, questionExpert); await forbidConfirmation(page)
  await page.goto('/expert/assessment-bank')
  await expect(page.getByText('Total Bank Items', { exact: true })).toBeVisible({ timeout: 60_000 })
  const upload = async (path: string) => {
    await page.getByRole('button', { name: 'Import questions', exact: true }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Select file', { exact: true }).setInputFiles(file(path))
    return dialog
  }
  let previews = 0
  page.on('request', request => { if (request.url().endsWith('/imports/preview')) previews++ })
  let dialog = await upload(earlier('07_Question_Bank_Java_Backend.xlsx'))
  await expect(dialog.getByText(/Use the current Excel template/)).toBeVisible({ timeout: 30_000 })
  expect(previews).toBe(0)
  await page.screenshot({ path: info.outputPath('Q1-earlier-questions-refused.png') })
  // Reopen without reloading: a reload refetches the Skill catalog, which a busy local Neo4j may not serve in time.
  await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0)
  const preview = page.waitForResponse(r => r.url().endsWith('/imports/preview'), { timeout: 120_000 })
  dialog = await upload(current('07_Question_Bank_Java_Backend.xlsx'))
  expect((await preview).status()).toBe(200)
  await expect(dialog.getByRole('button', { name: 'Continue to confirmation', exact: true })).toBeVisible({ timeout: 60_000 })
  await expect(dialog.getByText(/Use the current Excel template/)).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('Q2-current-questions-preview.png') })
})
