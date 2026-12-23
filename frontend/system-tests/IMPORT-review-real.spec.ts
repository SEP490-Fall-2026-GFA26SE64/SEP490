import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import * as XLSX from 'xlsx'
import { questionTemplateFile } from './support/questionTemplate'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

// Real API, database and files. Preview only: every confirm or submit request is blocked, so no content is created.
const password = 'Password123!' // DemoOrganizationsSeedBootstrap.DEFAULT_PASSWORD
const mekong = 'bao.nguyen@mekong-cloud.example.com', lotus = 'trung.ly@lotus-digital.example.com'
const demo = (name: string) => resolve(import.meta.dirname, '../../Demo', name)
const sample = (name: string) => resolve(import.meta.dirname, '../../local/test/testdata', name)
const file = (path: string) => ({ name: basename(path), mimeType: 'application/octet-stream', buffer: readFileSync(path) })

async function open(page: Page, email: string, path: string) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const writes: string[] = [], errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route(/\/(imports\/confirm|imports\/[^/]+\/commit|certificate-definitions\/submit)/, route => { writes.push(route.request().url()); return route.abort() })
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await waitForWorkspaceEntry(page, 60_000)
  await page.goto(path)
  return { clean: () => { expect(writes).toEqual([]); expect(errors).toEqual([]) } }
}
async function upload(page: Page, button: string, source: ReturnType<typeof file>, preview: RegExp) {
  await page.getByRole('button', { name: button, exact: true }).first().click({ timeout: 60_000 })
  const response = page.waitForResponse(r => r.request().method() === 'POST' && preview.test(r.url()), { timeout: 90_000 })
  await page.getByRole('dialog').locator('input[type=file]').setInputFiles(source)
  const result = await response
  expect(result.status()).toBe(200)
  const dialog = page.getByRole('dialog').filter({ has: page.locator('[data-import-review]') })
  await expect(dialog).toBeVisible()
  await dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
  const height = (await dialog.boundingBox())!.height
  expect(height).toBeLessThanOrEqual(640.5)
  return { body: () => result.json(), dialog, height }
}

for (const [name, email, workspace, valid] of [[demo('05_Learning_Modules_Java_Backend_Demo.zip'), mekong, 'mekong-cloud', false], [sample('LM_02_invalid_row.zip'), mekong, 'mekong-cloud', false], [sample('LM_03_lotus_loc_3_modules.zip'), 'loc.dang@lotus-digital.example.com', 'lotus-digital', true]] as const) test(`modules: ${basename(name)}`, async ({ page }, info) => {
  const session = await open(page, email, `/workspace/${workspace}/expert/modules`)
  const ui = await upload(page, 'Import modules', file(name), /module-management\/imports$/)
  await page.screenshot({ path: info.outputPath('review.png') })
  const next = ui.dialog.getByRole('button', { name: 'Continue import' })
  if (valid) await expect(next).toBeEnabled()
  else { await expect(next).toBeDisabled(); await expect(ui.dialog.getByRole('region', { name: 'Import validation errors' })).toBeVisible() }
  await ui.dialog.getByRole('button', { name: 'View as learner' }).last().click()
  const learner = page.getByRole('dialog', { name: 'Review module preview' })
  await expect(learner.getByRole('article')).toBeVisible()
  if (valid) {
    await expect(learner.getByRole('status').filter({ hasText: '/ 3' })).toHaveText('Module 3 / 3')
    await learner.getByRole('button', { name: 'Previous module' }).click()
    await expect(learner.getByRole('combobox', { name: 'Select module' })).toHaveText('[TEST] Spring Boot - REST API')
    await expect(learner.getByText('Dùng danh từ số nhiều cho tài nguyên', { exact: false })).toBeVisible()
    await page.screenshot({ path: info.outputPath('learner.png') })
    const contents = learner.getByRole('navigation', { name: 'On this page' })
    await expect(contents).toBeHidden()
    const lesson = learner.getByRole('navigation', { name: 'Preview lessons' }).getByRole('button').nth(1)
    await lesson.click()
    await expect(learner.getByRole('heading', { name: 'Kích hoạt kiểm tra' })).toBeVisible()
    await learner.getByRole('button', { name: 'Phone width' }).click()
    expect((await learner.getByRole('article').boundingBox())!.width).toBeLessThanOrEqual(390)
    await learner.getByRole('button', { name: 'Full screen' }).click()
    await expect.poll(async () => (await learner.boundingBox())!.width).toBeGreaterThan(1300)
    await expect(contents).toBeHidden()
    await learner.getByRole('button', { name: 'Phone width' }).click()
    await expect(contents).toBeVisible()
    await page.screenshot({ path: info.outputPath('learner-full.png') })
    await learner.getByRole('button', { name: 'Exit full screen' }).click()
    await expect.poll(async () => (await learner.boundingBox())!.width).toBeLessThan(1100)
    await learner.getByRole('combobox', { name: 'Select module' }).click()
    await expect(learner.getByRole('option').last()).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: info.outputPath('learner-picker.png') })
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(learner.getByRole('button', { name: 'Next module' })).toBeInViewport({ ratio: 1 })
    expect(await learner.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('learner-390.png') })
    await page.setViewportSize({ width: 1440, height: 900 })
  }
  if (name.includes('05_')) {
    await learner.getByRole('combobox', { name: 'Select module' }).click()
    await learner.getByRole('option').first().click()
    await expect(learner.locator('.lesson-document')).toBeVisible()
    const title = (await learner.getByRole('article').getAttribute('aria-label'))!
    await expect(learner.getByRole('heading', { name: title, exact: true })).toHaveCount(1)
    await page.screenshot({ path: info.outputPath('learner.png'), animations: 'disabled' })
  }
  await learner.getByRole('button', { name: 'Back to import review' }).click()
  if (valid) { await next.click(); await expect(page.getByRole('heading', { name: 'Ready to import this batch?' })).toBeVisible(); await expect(page.getByRole('list', { name: 'Modules in import' })).toBeVisible(); await page.screenshot({ path: info.outputPath('confirm.png') }) }
  session.clean()
})
for (const name of [demo('06_Certificates_Java_Backend.xlsx'), sample('CRT_01_invalid_rows.xlsx')]) test(`certificates: ${basename(name)}`, async ({ page }, info) => {
  const session = await open(page, mekong, '/workspace/mekong-cloud/expert/certificates')
  const ui = await upload(page, 'Import certificates', file(name), /certificate-definitions\/preview$/)
  await page.screenshot({ path: info.outputPath('review.png') })
  const skip = ui.dialog.getByRole('button', { name: 'Skip invalid row' })
  while (await skip.count()) await skip.first().click()
  await expect(ui.dialog.getByRole('button', { name: /^(Review \d+ certificates|Finish)/ })).toBeEnabled()
  session.clean()
})
test('certificates: a changed published certificate needs a choice', async ({ page }, info) => {
  const session = await open(page, lotus, '/workspace/lotus-digital/expert/certificates')
  await expect(page.getByRole('button', { name: 'Import certificates', exact: true }).first()).toBeVisible({ timeout: 60_000 })
  const read = async (path: string) => { const response = await page.request.get('/api/v1/expert/certificate-definitions' + path); expect(response.status()).toBe(200); return response }
  const directory = await (await read('')).json()
  const workbook = XLSX.read(await (await read('/template?lang=en')).body(), { type: 'buffer' })
  const skills = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets.Skills, { header: 1 })
  const headers = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets.Certificates, { header: 1 })[0]
  const published = directory.published[0], skill = skills.find(cells => cells[1] === published?.skillName)
  test.skip(!skill, 'No published certificate to conflict with')
  const row = [skill![0], '', ({ FOUNDATION: 'Foundation', INTERMEDIATE: 'Intermediate', ADVANCED: 'Advanced' } as Record<string, string>)[published.knowledgeLevel], published.name, '[TEST] Changed description', published.referenceUrl]
  const book = XLSX.utils.book_new()
  for (const name of workbook.SheetNames) XLSX.utils.book_append_sheet(book, name === 'Certificates' ? XLSX.utils.aoa_to_sheet([headers, row]) : workbook.Sheets[name], name)
  const ui = await upload(page, 'Import certificates', { name: 'conflict.xlsx', mimeType: 'application/octet-stream', buffer: XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }) }, /certificate-definitions\/preview$/)
  await page.screenshot({ path: info.outputPath('conflict.png') })
  const next = ui.dialog.getByRole('button', { name: /^(Review \d+ certificates|Finish)/ })
  await expect(next).toBeDisabled()
  await ui.dialog.getByRole('button', { name: 'Compare and choose' }).click()
  const compare = page.getByRole('dialog', { name: 'Review certificate' })
  await expect(compare.getByText('Changed fields: Description')).toBeVisible()
  await compare.getByRole('radio', { name: 'Use imported and submit for review' }).check()
  await page.screenshot({ path: info.outputPath('compare.png'), animations: 'disabled' })
  await compare.getByRole('button', { name: 'Back to import review' }).click()
  await expect(next).toBeEnabled(); await next.click()
  await expect(page.getByRole('heading', { name: '1 certificates to submit' })).toBeVisible()
  session.clean()
})
test('questions: rejected demo file, then 200 valid questions reach confirmation', async ({ page }, info) => {
  const loaded = page.waitForResponse(r => r.url().endsWith('/question-bank/session'), { timeout: 90_000 })
  const session = await open(page, lotus, '/expert/assessment-bank')
  const skills = (await (await loaded).json()).skills as { id: string; code?: string }[]
  const rejected = await upload(page, 'Import questions', file(demo('07_Question_Bank_Java_Backend.xlsx')), /imports\/preview$/)
  const rejectedBody = await rejected.body()
  expect(rejectedBody.errors.length).toBeGreaterThan(0)
  await expect(rejected.dialog).toContainText('Excel row 2')
  await expect(rejected.dialog.getByRole('button', { name: 'Continue to confirmation' })).toBeDisabled()
  await page.screenshot({ path: info.outputPath('rejected.png') })
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0)
  const stamp = Date.now(), valid = questionTemplateFile(Array.from({ length: 200 }, (_, i) => ({ prompt: `[TEST] Import review ${stamp} question ${i + 1}?`, options: ['One', 'Two', 'Three', 'Four'], correct: 'B', skillCode: skills[0].code || skills[0].id, level: 'FOUNDATION', explanation: 'Two is correct.' })))
  await page.getByRole('button', { name: 'Import questions', exact: true }).first().click()
  const back = page.getByRole('dialog').getByRole('button', { name: 'Back', exact: true })
  if (await back.isVisible()) await back.click()
  const response = page.waitForResponse(r => /imports\/preview$/.test(r.url()))
  await page.getByRole('dialog').locator('input[type=file]').setInputFiles(valid)
  const body = await (await response).json()
  expect(body.errors).toEqual([]); expect(body.rows).toHaveLength(200)
  const dialog = page.getByRole('dialog').filter({ has: page.locator('[data-import-review]') })
  await expect(dialog.getByRole('button', { name: 'View as test taker' })).toHaveCount(200)
  expect((await dialog.boundingBox())!.height).toBeLessThanOrEqual(640.5)
  await page.screenshot({ path: info.outputPath('valid.png') })
  await dialog.getByRole('button', { name: 'View as test taker' }).last().click()
  await page.getByRole('dialog', { name: 'Review question preview' }).getByRole('button', { name: 'Back to import review' }).click()
  await dialog.getByRole('button', { name: 'Continue to confirmation' }).click()
  await expect(page.getByRole('heading', { name: 'Ready to create drafts' })).toBeVisible()
  await expect(dialog).not.toContainText(body.rows[0].code)
  session.clean()
})
