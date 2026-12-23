import { expect, test } from '@playwright/test'

// Real L&D batch review with isolated HTTP: a plain list first, and View opens the module's lessons beside it.
const at = '2026-12-23T07:32:00Z', skill = 'Containerizing Services with Docker'
const documents = ['Foundation', 'Intermediate', 'Advanced'].map((level, i) => {
  const title = `${skill} ${level} Guided Practice`
  const lesson = (n: number) => ({ id: `l${i}-${n}`, title: `${title} lesson ${n}`, type: 'TEXT', body: `<h1>${title} lesson ${n}</h1>` + `<p>Lesson ${n} of ${level}: build the image, then run and inspect the container.</p>`.repeat(14), bodyFormat: 'HTML', durationSeconds: 150, durationSource: 'MANUAL', videoSource: null, assetId: null, videoUrl: null })
  return { id: `f2662681-41f0-4246-b2f6-c0078931acc${i}`, organizationId: 'org', jobPositionIds: [], createdBy: 'expert', responsibleExpertId: 'expert', createdAt: at, lockVersion: 1, everReleased: false, archived: false, releasedRevision: null, history: [{ sequence: 1, revision: 1, action: 'SUBMIT', actorId: 'expert', occurredAt: at, detail: null }], revisions: [{ number: 1, state: 'SUBMITTED', editedBy: 'expert', editedAt: at, decidedBy: null, decidedAt: null, feedback: null, payload: { metadata: { id: `m${i}`, version: '1', status: 'DRAFT', reviewStatus: 'NEEDS_EXPERT_REVIEW', reviewedBy: null, reviewedAt: null }, title, moduleType: 'LESSON_AND_PRACTICE', contentUri: 'c', contentType: 'text/markdown', contentVersion: '1', duration: 5, knowledgeLevel: level.toUpperCase(), teachings: [{ metadata: { id: 't', version: '1', status: 'DRAFT', reviewStatus: 'NEEDS_EXPERT_REVIEW' }, skillId: 'skill', skillName: skill }], content: { id: `c${i}`, title, markdown: '', contentType: 'text/markdown', contentVersion: '1', jobPositionIds: [], createdBy: 'expert', createdAt: at, lessons: Array.from({ length: [1, 30, 2][i] }, (_, n) => lesson(n + 1)) } } }] }
})

for (const width of [1440, 1100, 390]) test(`list first, then lessons beside it on View, ${width}px`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 850 })
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated' } })
    if (path.endsWith('/session')) return route.fulfill({ json: { id: 'manager', organizationId: 'org', roles: ['LD_MANAGER'] } })
    if (path.endsWith('/catalog/Staff')) return route.fulfill({ json: [{ id: 'expert', name: 'David Thompson' }] })
    if (path.endsWith('/text/preview')) return route.fulfill({ json: { html: route.request().postDataJSON().body } })
    if (path.endsWith('/module-list')) return route.fulfill({ json: { items: documents.map(doc => ({ module: doc.revisions[0].payload, authoring: doc })), total: 3, page: 1, pageSize: 10 } })
    if (path.endsWith('/modules')) return route.fulfill({ json: { items: documents, total: 3, page: 1, pageSize: 10 } })
    return route.fulfill({ json: [] })
  })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/system-tests/support/import-review.html?kind=modules')
  await page.getByRole('button', { name: /^Batch approve \(3\)/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Batch approve modules' }), preview = dialog.getByTestId('batch-review-preview')
  // The list comes first; nothing is opened or counted as reviewed until View is pressed.
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(3)
  await expect(preview).toBeHidden()
  await expect(dialog.getByText('3 selected · 0/3 reviewed')).toBeVisible()
  await page.screenshot({ path: info.outputPath(`batch-list-${width}.png`), animations: 'disabled' })
  await dialog.getByRole('button', { name: /^View .*Advanced/ }).click()
  await expect(dialog.getByText('3 selected · 1/3 reviewed')).toBeVisible()
  await expect(preview.getByRole('tab', { name: 'Lessons (2)' })).toHaveAttribute('aria-selected', 'true')
  const text = preview.getByText(/Lesson 1 of Advanced/).first()
  await expect(text).toBeVisible()
  // Names that differ only at the end stay distinguishable in the list.
  const names = dialog.getByTestId('batch-review-row').locator('button > span:first-child')
  expect(await names.evaluateAll(nodes => nodes.every(node => node.scrollHeight <= node.clientHeight + 1))).toBe(true)
  await page.screenshot({ path: info.outputPath(`batch-${width}.png`), animations: 'disabled' })
  // The lesson title is not repeated from the body, and nothing overflows sideways.
  await expect(preview.getByRole('article').getByRole('heading', { name: /lesson 1$/ })).toHaveCount(1)
  expect(await preview.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  if (width >= 1024) {
    // Lesson text starts inside the visible preview, with a good part of the pane left to read.
    const pane = (await preview.boundingBox())!, first = (await text.boundingBox())!
    expect(first.y).toBeLessThan(pane.y + pane.height * .65)
    expect(pane.width).toBeGreaterThan((await dialog.boundingBox())!.width * .6)
  }
  const bar = preview.getByRole('combobox', { name: 'Select lesson' }), barHeight = (await bar.boundingBox())!.height
  await expect(bar).toHaveText('1. Lesson 1')
  if (width >= 1024) {
    // The bar stays reachable at the end of a lesson, and the next lesson starts from its beginning.
    await preview.getByText(/Lesson 1 of Advanced/).last().scrollIntoViewIfNeeded()
    // While pinned, the bar leaves no strip above it where lesson text could show through.
    const gap = await bar.evaluate(node => {
      const sticky = node.closest('.sticky')!
      let scroller = sticky.parentElement!
      while (!/auto|scroll/.test(getComputedStyle(scroller).overflowY) || scroller.scrollHeight <= scroller.clientHeight) scroller = scroller.parentElement!
      return { scrolled: scroller.scrollTop, above: sticky.getBoundingClientRect().top - scroller.getBoundingClientRect().top, side: sticky.getBoundingClientRect().left - scroller.getBoundingClientRect().left }
    })
    expect(gap.scrolled).toBeGreaterThan(50)
    expect(gap.above).toBeLessThanOrEqual(0.5)
    await page.screenshot({ path: info.outputPath(`batch-scrolled-${width}.png`), animations: 'disabled' })
    await preview.getByRole('button', { name: 'Next lesson', exact: true }).click()
  } else await preview.getByRole('button', { name: 'Continue to next lesson' }).click()
  await expect(preview.getByRole('article').getByRole('heading', { name: /lesson 2$/ })).toBeInViewport()
  await expect(preview.getByRole('button', { name: 'Next lesson', exact: true })).toBeDisabled()
  await dialog.getByRole('button', { name: /^View .*Intermediate/ }).click()
  await expect(preview.getByText(/Lesson 1 of Intermediate/).first()).toBeVisible()
  // Thirty lessons take the same height as two; the list scrolls on its own.
  expect((await bar.boundingBox())!.height).toBe(barHeight)
  await expect(preview.getByText('1 / 30')).toBeVisible()
  await bar.click()
  await expect(preview.getByRole('option')).toHaveCount(30)
  await page.screenshot({ path: info.outputPath(`batch-many-${width}.png`), animations: 'disabled' })
  await preview.getByRole('option', { name: /^24\. Lesson 24/ }).click()
  await expect(preview.getByText(/Lesson 24 of Intermediate/).first()).toBeVisible()
  if (width >= 1024) {
    await preview.getByRole('button', { name: 'Full screen' }).click()
    const full = page.getByRole('dialog', { name: 'Lessons, full screen' })
    await expect(full.getByText(/Lesson 24 of Intermediate/).first()).toBeVisible()
    await full.getByRole('navigation', { name: 'Lessons to review' }).getByRole('button', { name: /Lesson 3 / }).click()
    await expect(full.getByText(/Lesson 3 of Intermediate/).first()).toBeVisible()
    await page.screenshot({ path: info.outputPath(`batch-full-${width}.png`), animations: 'disabled' })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
  }
  await preview.getByRole('tab', { name: 'Module information' }).click()
  await expect(preview.getByRole('region', { name: 'Request overview' })).toBeVisible()
  await dialog.getByRole('button', { name: /^Hide .*Intermediate/ }).click()
  await expect(preview).toBeHidden()
  await expect(dialog.getByText('3 selected · 2/3 reviewed')).toBeVisible()
  // A single lesson needs no picker.
  await dialog.getByRole('button', { name: /^View .*Foundation/ }).click()
  await expect(preview.getByRole('tab', { name: 'Lessons (1)' })).toBeVisible()
  await expect(preview.getByText(/Lesson 1 of Foundation/).first()).toBeVisible()
  await expect(bar).toBeHidden()
})
