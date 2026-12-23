import { expect, test, type Locator, type Page } from '@playwright/test'
import { questionTemplateFile } from './support/questionTemplate'

// Real production components and styles with isolated HTTP responses. No API or database is exercised here.
type Kind = 'certificate' | 'module' | 'question'
const text = 'Nội dung mô tả dài để kiểm tra bố cục. '.repeat(12)
const longName = 'Brightpath Java Concurrency & CompletableFuture Advanced Demo Certificate'
const certificate = (row: number) => ({ name: row === 4 ? longName : `Certificate ${row}`, skillId: `skill-${row}`, knowledgeLevel: 'FOUNDATION', description: text, referenceUrl: 'https://example.test/' + row })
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
    if (path.endsWith('/imports/batch/commit')) return route.fulfill({ json: modules(count, false).modules.slice(0, -1).map(row => ({ id: row.moduleId, lockVersion: 1, revisions: [{ number: 1, state: 'DRAFT', payload: { title: row.module.title, content: { lessons: row.lessons.map(lesson => ({ ...lesson, body: `<h1>${lesson.title}</h1><p>${text}</p>` })) } } }] })) })
    if (path.endsWith('/text/preview')) return route.fulfill({ json: { html: route.request().postDataJSON().body } })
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
// The dialog animates its height between steps; the app's root font is 15.5px, so its 2rem margin is 31px.
const settled = (dialog: Locator) => dialog.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)).then(() => undefined))
const footer: Record<Kind, RegExp> = { certificate: /^Review \d+ certificates$/, module: /^Continue import$/, question: /^Continue to confirmation$/ }
const learner = { certificate: /^(View certificate|Compare and choose)$/, module: 'View as learner', question: 'View as test taker' } as const

for (const kind of ['certificate', 'module', 'question'] as const) for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 640 }, { width: 390, height: 844 }]) {
  test(`${kind} review stays short at ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size)
    const ui = await review(page, kind, 100), box = (await ui.dialog.boundingBox())!
    expect(box.height).toBeLessThanOrEqual(kind === 'question' && size.width >= 640 ? 576.5 : 640.5)
    expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(size.height)
    expect(await ui.dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await expect(ui.dialog.getByRole('button', { name: footer[kind] })).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: info.outputPath(`${kind}-${size.width}.png`) })
    {
      const buttons = ui.dialog.getByRole('button', { name: learner[kind], exact: true })
      await expect(buttons).toHaveCount(kind === 'certificate' ? 99 : 100)
      expect((await buttons.first().boundingBox())!.height).toBeLessThanOrEqual(28.5)
      await buttons.last().scrollIntoViewIfNeeded()
      await expect(buttons.last()).toBeInViewport({ ratio: 1 })
      if (kind === 'module') {
        const title = (await ui.dialog.getByText('Module 100', { exact: true }).boundingBox())!, button = (await buttons.last().boundingBox())!
        expect(button.y).toBeLessThan(title.y + title.height)
      }
      await page.screenshot({ path: info.outputPath(`${kind}-${size.width}-end.png`) })
      if (kind === 'module') {
        await ui.dialog.getByRole('button', { name: footer.module }).click()
        await expect(ui.dialog.getByRole('heading', { name: 'Ready to import this batch?' })).toBeInViewport({ ratio: 1 })
        await expect(ui.dialog.getByRole('list', { name: 'Modules in import' }).getByRole('listitem')).toHaveCount(100)
        await expect(ui.dialog.getByRole('button', { name: 'View as learner' })).toHaveCount(0)
        expect((await ui.dialog.getByRole('list', { name: 'Modules in import' }).getByRole('listitem').first().boundingBox())!.height).toBeLessThan(44)
        await expect(ui.dialog.getByRole('button', { name: 'Submit for review' })).toBeInViewport({ ratio: 1 })
        await settled(ui.dialog)
        expect(await ui.dialog.evaluate(element => element.offsetHeight)).toBeLessThanOrEqual(size.width >= 640 ? 640.5 : size.height - 31)
        expect(await ui.dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
        await page.screenshot({ path: info.outputPath(`module-${size.width}-confirm.png`) })
        await ui.dialog.getByRole('button', { name: 'Save draft' }).click()
        const result = page.getByRole('dialog').filter({ has: page.locator('[data-import-result]') })
        await expect(result.getByRole('heading', { name: 'Import completed · 99 modules' })).toBeInViewport({ ratio: 1 })
        await settled(result)
        await expect(result.getByRole('heading', { name: 'Lesson 1', exact: true })).toHaveCount(1)
        const frame = (await result.boundingBox())!
        expect(frame.width).toBeGreaterThan(Math.min(size.width, 1300) * 0.9); expect(frame.height).toBeGreaterThan(size.height * 0.9)
        expect(frame.y + frame.height).toBeLessThanOrEqual(size.height)
        expect(await result.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
        await expect(result.getByRole('button', { name: 'Back to modules' })).toBeInViewport({ ratio: 1 })
        await page.screenshot({ path: info.outputPath(`module-${size.width}-result.png`), animations: 'disabled' })
        if (size.width >= 1024) {
          const reader = result.getByRole('article'), collapsed = (await reader.boundingBox())!.width
          await result.getByRole('button', { name: '3. Module 3', exact: true }).click()
          await expect(result.getByRole('button', { name: '3. Module 3', exact: true })).toHaveAttribute('aria-current', 'step')
          await result.getByRole('button', { name: 'Expand module list' }).click()
          await expect(result.getByRole('navigation', { name: 'Imported modules' }).getByText('3. Module 3', { exact: true })).toBeVisible()
          expect((await reader.boundingBox())!.width).toBeLessThan(collapsed - 150)
          await page.screenshot({ path: info.outputPath(`module-${size.width}-expanded.png`), animations: 'disabled' })
        } else await expect(result.getByRole('button', { name: 'Expand module list' })).toBeHidden()
      }
      if (kind === 'question') {
        await ui.dialog.getByRole('button', { name: footer.question }).click()
        await expect(ui.dialog.getByRole('heading', { name: 'Ready to create drafts' })).toBeInViewport({ ratio: 1 })
        await expect(ui.dialog.getByRole('button', { name: 'Submit for review' })).toBeInViewport({ ratio: 1 })
        await expect(ui.dialog.getByRole('list', { name: 'Questions in import' }).getByRole('listitem')).toHaveCount(100)
        await settled(ui.dialog)
        expect(await ui.dialog.evaluate(element => element.offsetHeight)).toBeLessThanOrEqual(size.width >= 640 ? 576.5 : size.height - 31)
        await expect(ui.dialog.getByRole('list', { name: 'Questions in import' }).getByRole('listitem').first()).toBeInViewport({ ratio: 0.9 })
        expect(await ui.dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
        await page.screenshot({ path: info.outputPath(`question-${size.width}-confirm.png`) })
      }
      if (kind === 'certificate') {
        await ui.dialog.getByRole('button', { name: 'View certificate', exact: true }).first().click()
        const preview = page.getByRole('dialog', { name: 'Review certificate' }), position = preview.getByRole('status').filter({ hasText: '/ 99' })
        const before = await position.textContent()
        await preview.getByRole('button', { name: 'Next certificate' }).click()
        await expect(position).not.toHaveText(before!)
        await preview.getByRole('button', { name: 'Previous certificate' }).click()
        await expect(position).toHaveText(before!)
        await preview.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
        const frame = (await preview.boundingBox())!
        expect(frame.y).toBeGreaterThanOrEqual(0); expect(frame.y + frame.height).toBeLessThanOrEqual(size.height)
        expect(await preview.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
        const name = preview.getByRole('combobox', { name: 'Select certificate' }).locator('span')
        await expect(name).toHaveText(longName)
        expect(await name.evaluate(element => element.scrollHeight <= element.clientHeight + 1 && element.scrollWidth <= element.clientWidth)).toBe(true)
        await page.screenshot({ path: info.outputPath(`certificate-${size.width}-view.png`) })
        await preview.getByRole('combobox', { name: 'Select certificate' }).click()
        const list = (await preview.getByRole('listbox').boundingBox())!, open = (await preview.boundingBox())!
        expect(list.y + list.height).toBeLessThanOrEqual(open.y + open.height)
        await page.keyboard.press('Escape')
        await preview.getByRole('button', { name: 'Back to import review' }).click()
        await expect(preview).toBeHidden()
      }
    }
    ui.clean()
  })
}

test('certificate issues block the next step until resolved', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const ui = await review(page, 'certificate', 48), next = ui.dialog.getByRole('button', { name: footer.certificate })
  await expect(next).toBeDisabled()
  await ui.dialog.getByRole('button', { name: 'Compare and choose' }).click()
  const compare = page.getByRole('dialog', { name: 'Review certificate' })
  await compare.getByRole('radio', { name: 'Keep existing' }).check()
  await compare.getByRole('button', { name: 'Back to import review' }).click()
  await ui.dialog.getByRole('button', { name: 'Skip invalid row' }).click()
  await expect(next).toBeEnabled()
  await next.click()
  await expect(page.getByRole('heading', { name: '44 certificates to submit' })).toBeInViewport({ ratio: 1 })
  await expect(ui.dialog.getByRole('list', { name: 'Certificates to submit' }).getByRole('listitem')).toHaveCount(44)
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    await settled(ui.dialog)
        expect(await ui.dialog.evaluate(element => element.offsetHeight)).toBeLessThanOrEqual(size.width >= 640 ? 640.5 : size.height - 31)
    await expect(ui.dialog.getByRole('list', { name: 'Certificates to submit' }).getByRole('listitem').first()).toBeInViewport({ ratio: 0.9 })
    expect(await ui.dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await expect(ui.dialog.getByRole('button', { name: 'Submit for review (44)' })).toBeEnabled()
    await expect(ui.dialog.getByRole('button', { name: 'Submit for review (44)' })).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: info.outputPath(`certificate-${size.width}-confirm.png`) })
  }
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
