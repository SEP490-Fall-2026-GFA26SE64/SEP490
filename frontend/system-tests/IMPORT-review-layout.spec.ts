import { expect, test, type Page } from '@playwright/test'
import { questionTemplateFile } from './support/questionTemplate'

// Real production components and styles with isolated HTTP responses. No API or database is exercised here.
type Kind = 'certificate' | 'module' | 'question'
const text = 'Nội dung mô tả dài để kiểm tra bố cục. '.repeat(12)
const certificate = (row: number) => ({ name: `Certificate ${row}`, skillId: `skill-${row}`, knowledgeLevel: 'FOUNDATION', description: text, referenceUrl: 'https://example.test/' + row })
const certificates = (count: number) => Array.from({ length: count }, (_, i) => {
  const row = i + 2, input = certificate(row)
  return { row, alreadyExists: i >= count - 2, input: i === 1 ? null : input, skillName: `Skill ${row}`, error: i === 1 ? 'Unknown skill code / Không tìm thấy mã kỹ năng' : null, existing: i === 0 ? { ...input, id: 'old', version: 'v1', description: 'Original description' } : null, openDraft: null }
})
const modules = (count: number, invalid: boolean) => ({ id: 'batch', committed: false, ownedDuplicates: [], errors: invalid ? [{ moduleId: 'M2', row: 3, reason: 'Skill not eligible' }, { moduleId: 'Lessons', row: 9, reason: 'Unknown module reference' }] : [],
  modules: Array.from({ length: count }, (_, i) => ({ moduleId: `module-${i}`, moduleRef: `M${i + 1}`, excelRow: i + 2, expectedVersion: null, status: i === count - 1 ? 'DUPLICATE' : 'NEW', duplicateOf: i === count - 1 ? 'existing-module' : null, module: { title: `Module ${i + 1}` }, lessons: Array.from({ length: 6 }, (_, n) => ({ id: `l${n}`, title: `Lesson ${n + 1}`, type: 'TEXT', body: '<p>Body</p>', bodyFormat: 'HTML', durationSeconds: 60 })) })) })
const content = (i: number) => ({ prompt: `Question ${i + 1}? ${text}`, options: ['A', 'B', 'C', 'D'], correctAnswer: 1, skillId: 'skill', skillName: null, knowledgeLevel: 'FOUNDATION', mandatory: false, explanation: text })
// The server drops the rejected second row from rows.
const questions = (count: number, invalid: boolean) => ({ id: 'batch', expiresAt: '2027-01-01T00:00:00Z', committed: false, expected: {}, errors: invalid ? ['Row 2: Select a currently active approved MicroSkill'] : [], warnings: ['Q-0: matching content exists: Q-OLD'], matching: { 'Q-0': ['Q-OLD'] }, rows: Array.from({ length: count }, (_, i) => i).filter(i => !invalid || i !== 1).map(i => ({ code: `Q-${i}`, content: content(i) })) })

async function review(page: Page, kind: Kind, count: number, invalid = false) {
  const errors: string[] = [], unexpected: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated' } })
    if (path.endsWith('/certificate-definitions/preview')) return route.fulfill({ json: certificates(count) })
    if (path.endsWith('/module-management/imports')) return route.fulfill({ json: modules(count, invalid) })
    if (path.endsWith('/question-bank/imports/preview')) return route.fulfill({ json: questions(count, invalid) })
    if (path.endsWith('/question-bank/session')) return route.fulfill({ json: { maxImportRows: 500, maxImportBytes: 10485760, actor: { id: 'expert', organization: 'org', role: 'DOMAIN_EXPERT' }, skills: [{ id: 'skill', name: 'SQL', code: 'SQL' }], experts: [], people: [], knowledge: [] } })
    if (path.endsWith('/question-bank/notifications')) return route.fulfill({ json: [] })
    if (path.endsWith('/question-bank')) return route.fulfill({ json: { id: 'bank', name: 'Bank', history: [], questions: [] } })
    if (route.request().method() === 'GET') return route.fulfill({ json: [] })
    unexpected.push(path); return route.fulfill({ status: 501, json: {} })
  })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/system-tests/support/import-review.html?kind=' + kind)
  if (kind === 'question') await page.getByRole('button', { name: 'Import questions', exact: true }).click()
  await page.locator('input[type=file]').setInputFiles(kind === 'question' ? questionTemplateFile(Array.from({ length: count }, (_, i) => ({ prompt: `Question ${i + 1}?`, skillCode: 'SQL' }))) : { name: kind === 'module' ? 'module.zip' : 'certificates.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('fixture') })
  const dialog = page.getByRole('dialog').filter({ has: page.locator('[data-import-review]') })
  await expect(dialog).toBeVisible()
  await dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
  return { dialog, clean: () => { expect(errors).toEqual([]); expect(unexpected).toEqual([]) } }
}
const footer: Record<Kind, RegExp> = { certificate: /^Review \d+ certificates$/, module: /^Continue import$/, question: /^Continue to confirmation$/ }
const learner = { module: 'View as learner', question: 'View as test taker' } as const

for (const kind of ['certificate', 'module', 'question'] as const) for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 640 }, { width: 390, height: 844 }]) {
  test(`${kind} review stays short at ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size)
    const ui = await review(page, kind, 100), box = (await ui.dialog.boundingBox())!
    expect(box.height).toBeLessThanOrEqual(640.5)
    expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(size.height)
    expect(await ui.dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await expect(ui.dialog.getByRole('button', { name: footer[kind] })).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: info.outputPath(`${kind}-${size.width}.png`) })
    if (kind !== 'certificate') {
      const buttons = ui.dialog.getByRole('button', { name: learner[kind], exact: true })
      await expect(buttons).toHaveCount(100)
      expect((await buttons.first().boundingBox())!.height).toBeLessThanOrEqual(28.5)
      await buttons.last().scrollIntoViewIfNeeded()
      await expect(buttons.last()).toBeInViewport({ ratio: 1 })
      if (kind === 'module') {
        const title = (await ui.dialog.getByText('Module 100', { exact: true }).boundingBox())!, button = (await buttons.last().boundingBox())!
        expect(button.y).toBeLessThan(title.y + title.height)
      }
      await page.screenshot({ path: info.outputPath(`${kind}-${size.width}-end.png`) })
    }
    ui.clean()
  })
}

test('certificate issues block the next step until resolved', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const ui = await review(page, 'certificate', 48), next = ui.dialog.getByRole('button', { name: footer.certificate })
  await expect(next).toBeDisabled()
  await ui.dialog.getByRole('radio', { name: 'Keep existing' }).check()
  await ui.dialog.getByRole('button', { name: 'Skip invalid row' }).click()
  await expect(next).toBeEnabled()
  await next.click()
  await expect(page.getByRole('heading', { name: '44 certificates to submit' })).toBeVisible()
  ui.clean()
})
for (const kind of ['module', 'question'] as const) test(`${kind} errors are listed and block continuing`, async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const ui = await review(page, kind, 40, true)
  await expect(ui.dialog.getByRole('button', { name: footer[kind] })).toBeDisabled()
  await expect(ui.dialog).toContainText(kind === 'module' ? 'Unknown module reference' : 'Excel row 3')
  await page.screenshot({ path: info.outputPath(`${kind}-errors.png`) })
  ui.clean()
})
