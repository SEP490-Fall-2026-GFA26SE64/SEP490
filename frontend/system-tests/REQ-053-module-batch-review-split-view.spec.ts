import { test, expect, type Page } from '@playwright/test'

const api = '/api/v1/module-management'
const skills = [{ id: 'sql', name: 'Database design' }, { id: 'react', name: 'React hooks' }]
function document(id: string, skill: { id: string; name: string }, owner: string) {
  const metadata = { id, version: '0.12.0', status: 'DRAFT', reviewStatus: 'NEEDS_EXPERT_REVIEW', reviewedBy: null, reviewedAt: null }
  const content = { id: 'content-' + id, title: 'Lesson ' + id, markdown: '', contentType: 'application/vnd.adapt-learning.lessons+json', contentVersion: '1', jobPositionIds: [], createdBy: owner, createdAt: '2026-11-01T09:00:00Z', lessons: [{ id: 'lesson-' + id, title: 'Lesson body ' + id, type: 'TEXT', body: '<p>' + ('Lesson content for ' + id + '. ').repeat(40) + '</p>', bodyFormat: 'HTML', durationSeconds: 900, durationSource: 'MANUAL', videoSource: null, assetId: null, videoUrl: null }] }
  const payload = { metadata, title: 'Module ' + id, moduleType: 'LESSON_AND_PRACTICE', contentUri: 'module-content:' + content.id, contentType: content.contentType, contentVersion: '1', duration: 15, knowledgeLevel: 'FOUNDATION', skillVersion: '0.12.0', teachings: [{ metadata: { ...metadata, id: 'edge-' + id }, skillId: skill.id, skillName: skill.name }], content }
  return { id, organizationId: 'fixture', jobPositionIds: [], createdBy: owner, responsibleExpertId: owner, createdAt: '2026-11-01T09:00:00Z', lockVersion: 2, everReleased: false, archived: false, releasedRevision: null, revisions: [{ number: 1, state: 'SUBMITTED', payload, editedBy: owner, editedAt: '2026-11-03T09:00:00Z', decidedBy: null, decidedAt: null, feedback: null }], history: [{ sequence: 1, revision: 1, action: 'SUBMIT', actorId: owner, occurredAt: '2026-11-04T09:00:00Z', detail: null }] }
}

async function setup(page: Page, opts: { failId?: string } = {}) {
  const request = page.context().request, csrf = await (await request.get('/api/v1/workspace-auth/csrf')).json()
  expect((await request.post('/api/v1/workspace-auth/sign-in', { headers: { [csrf.headerName]: csrf.token }, data: { email: 'manager@technova.com', password: process.env.MAIN_SMOKE_PASSWORD ?? 'Password123!' } })).status()).toBe(200)
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const docs = Array.from({ length: 12 }, (_, index) => document('m' + String(index + 1).padStart(2, '0'), skills[index % 2], index % 3 === 0 ? 'expert-b' : 'expert-a'))
  const state = { batches: [] as string[][], commands: [] as { id: string; action: string; feedback: string | null }[] }
  await page.route('**' + api + '/**', async route => {
    const url = new URL(route.request().url()), path = url.pathname
    if (path.endsWith('/session')) return route.fulfill({ json: { id: 'manager', organizationId: 'fixture', roles: ['LD_MANAGER'] } })
    if (path.endsWith('/catalog/Staff')) return route.fulfill({ json: [{ id: 'expert-a', name: 'Expert Alpha' }, { id: 'expert-b', name: 'Expert Beta' }, { id: 'manager', name: 'L&D Reviewer' }] })
    if (path.endsWith('/catalog/MicroSkill')) return route.fulfill({ json: skills })
    if (path.endsWith('/catalog/Expert')) return route.fulfill({ json: [{ id: 'expert-a', name: 'Expert Alpha' }, { id: 'expert-b', name: 'Expert Beta' }] })
    if (path.includes('/catalog/')) return route.fulfill({ json: [] })
    if (path.endsWith('/text/preview')) return route.fulfill({ json: { html: route.request().postDataJSON().body } })
    if (path.endsWith('/module-list')) return route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 10 } })
    const pending = () => docs.filter(doc => doc.revisions.at(-1)!.state === 'SUBMITTED')
    if (path.endsWith('/modules')) return route.fulfill({ json: { items: pending(), total: pending().length, page: 1, pageSize: Number(url.searchParams.get('pageSize') ?? 10) } })
    if (path.endsWith('/modules/batch-approve')) {
      const items = route.request().postDataJSON().items as { id: string }[]
      state.batches.push(items.map(item => item.id))
      const approved = [], failed = []
      for (const item of items) {
        const doc = docs.find(d => d.id === item.id)!
        if (item.id === opts.failId) { failed.push({ id: item.id, message: 'Module changed. Reload and review.' }); continue }
        doc.revisions.at(-1)!.state = 'RELEASED'; approved.push(doc)
      }
      return route.fulfill({ json: { approved, failed } })
    }
    const doc = docs.find(d => path === api + '/modules/' + d.id || path === api + '/modules/' + d.id + '/actions')
    if (doc && path.endsWith('/actions')) {
      const command = route.request().postDataJSON()
      state.commands.push({ id: doc.id, action: command.action, feedback: command.feedback })
      doc.revisions.at(-1)!.state = command.action === 'approve' ? 'RELEASED' : 'RETURNED'
      doc.lockVersion++
      return route.fulfill({ json: doc })
    }
    if (doc) return route.fulfill({ json: doc })
    return route.fulfill({ status: 500, json: { message: 'Unexpected fixture request ' + path } })
  })
  await page.goto('/workspace/workspace-development/ld-manager/modules')
  const open = page.getByRole('button', { name: /Batch approve \(12\)/ })
  await expect(open).toBeVisible({ timeout: 45000 })
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Batch approve modules' })
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(12)
  return { state, dialog }
}

for (const width of [1440, 390]) test(`split view keeps the list compact and approves only reviewed modules at ${width}px`, async ({ page }, info) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width, height: 900 })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  const { state, dialog } = await setup(page)
  const list = dialog.getByRole('region', { name: 'Modules awaiting approval' })
  const preview = dialog.getByTestId('batch-review-preview')

  // Grouped by skill by default; the list comes first and View opens a module beside it.
  await expect(preview).toBeHidden()
  await list.getByRole('button', { name: 'View Module m01', exact: true }).click()
  await expect(list.getByRole('checkbox', { name: 'Select all in Database design' })).toBeChecked()
  await expect(preview.getByRole('heading', { name: 'Module m01' })).toBeVisible()
  await expect(dialog.getByText('12 selected · 1/12 reviewed')).toBeVisible()

  // The list height must not change when a preview is shown (no inline expansion).
  const before = (await list.boundingBox())!.height
  await list.getByRole('button', { name: /^Module m03/ }).click()
  await expect(preview.getByRole('heading', { name: 'Module m03' })).toBeVisible()
  expect((await list.boundingBox())!.height).toBe(before)
  const dialogBox = (await dialog.boundingBox())!
  expect(dialogBox.height).toBeLessThanOrEqual(900)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('split-view.png') })

  // Keyboard navigation opens the next module.
  await list.getByRole('button', { name: /^Module m03/ }).press('ArrowDown')
  await expect(preview.getByRole('heading', { name: 'Module m05' })).toBeVisible()
  await expect(dialog.getByText('12 selected · 3/12 reviewed')).toBeVisible()

  // Request overview: the request type is a highlighted heading line and labels are visually distinct from values.
  await preview.getByRole('tab', { name: 'Module information', exact: true }).click()
  const overview = preview.getByRole('region', { name: 'Request overview' })
  await expect(overview.getByText('Publish revision', { exact: true })).toBeVisible()
  await expect(overview.getByText('Revision 1', { exact: true })).toBeVisible()
  const label = overview.getByRole('term').filter({ hasText: /^Submitted by$/ }), valueCell = label.locator('..').getByRole('definition')
  const style = (l: typeof label) => l.evaluate(el => { const c = getComputedStyle(el); return { size: parseFloat(c.fontSize), transform: c.textTransform, color: c.color } })
  const [labelStyle, valueStyle] = [await style(label), await style(valueCell)]
  expect(labelStyle.transform).toBe('uppercase'); expect(valueStyle.transform).not.toBe('uppercase')
  expect(labelStyle.size).toBeLessThan(valueStyle.size); expect(labelStyle.color).not.toBe(valueStyle.color)
  await preview.screenshot({ path: info.outputPath('request-overview.png') })

  // Approve with unopened modules selected: a confirmation names them and requires an explicit acknowledgement.
  const approve = dialog.getByRole('button', { name: 'Approve', exact: true })
  await approve.click()
  const confirm = page.getByRole('dialog', { name: 'Some modules are not reviewed yet' })
  await expect(confirm.getByRole('alert')).toContainText('9 of 12 selected module(s) have not been opened')
  await expect(confirm.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled()
  await page.screenshot({ path: info.outputPath('module-batch-confirm.png') })
  await page.keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  expect(state.batches).toHaveLength(0)

  // Only the reviewed modules selected: Approve sends them straight away.
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).uncheck()
  for (const id of ['m01', 'm03', 'm05']) await list.getByRole('checkbox', { name: `Select Module ${id}` }).check()
  await approve.click()
  await expect.poll(() => state.batches.length, { timeout: 30000 }).toBe(1)
  expect(state.batches[0].sort()).toEqual(['m01', 'm03', 'm05'])
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(9, { timeout: 15000 })

  // Approving the unopened rest is allowed after the acknowledgement.
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).check()
  await approve.click()
  await confirm.getByRole('checkbox').check()
  await confirm.getByRole('button', { name: 'Approve', exact: true }).click()
  await expect.poll(() => state.batches.length, { timeout: 30000 }).toBe(2)
  expect(state.batches[1]).toHaveLength(9)
  expect(errors).toEqual([])
})

test('per-module return requires feedback and removes the module from the batch', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const { state, dialog } = await setup(page)
  const preview = dialog.getByTestId('batch-review-preview')
  await dialog.getByRole('button', { name: 'View Module m01', exact: true }).click()
  await preview.getByRole('button', { name: 'Return for changes', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Return for changes' })
  await confirm.getByRole('button', { name: 'Confirm' }).click()
  expect(state.commands).toHaveLength(0)
  await confirm.getByRole('textbox').fill('Add a practice exercise.')
  await confirm.getByRole('button', { name: 'Confirm' }).click()
  await expect.poll(() => state.commands, { timeout: 30000 }).toEqual([{ id: 'm01', action: 'return', feedback: 'Add a practice exercise.' }])
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(11, { timeout: 15000 })
  await expect(preview).toBeHidden()
})

test('partial batch failure is reported and the failed module stays in the list', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const { state, dialog } = await setup(page, { failId: 'm01' })
  const list = dialog.getByRole('region', { name: 'Modules awaiting approval' })
  await list.getByRole('button', { name: /^Module m02/ }).click()
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).uncheck()
  for (const id of ['m01', 'm02']) await list.getByRole('checkbox', { name: `Select Module ${id}` }).check()
  await dialog.getByRole('button', { name: 'Approve', exact: true }).click()
  await expect.poll(() => state.batches.length, { timeout: 30000 }).toBe(1)
  await expect(dialog.getByRole('alert')).toContainText('Module m01')
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(11, { timeout: 15000 })
  await expect(list.getByRole('button', { name: /^Module m01/ })).toBeVisible()
})
