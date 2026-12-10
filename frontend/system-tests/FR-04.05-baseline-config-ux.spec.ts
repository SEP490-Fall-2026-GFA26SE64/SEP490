import { expect, test, type Page } from '@playwright/test'

// FR-04.05 / REQ-002-F02 — Baseline Config UX on the running local stack (real API, seeded L&D account).
// Saves and abandons only a draft this test created; never activates and never touches a pre-existing draft.
const SHOTS = '../documents/testing/system/evidence/FR-04.05-baseline-config-ux/'
let ROLE = process.env.FR0405_ROLE ?? 'Java Backend Engineer' // Lotus seed Role with Published questions; set FR0405_ROLE='' to auto-pick
let LEVEL = process.env.FR0405_LEVEL ?? 'Foundation'
const EMAIL = process.env.FR0405_MANAGER_EMAIL ?? 'ld.manager@lotus-digital.example.com' // Lotus Digital seed org owns the Published bank
const PASSWORD = process.env.FR0405_MANAGER_PASSWORD ?? 'Password123!'

async function login(page: Page) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email', { exact: true }).fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(/\/workspace\/[^/]+\/ld-manager\//)
}
type Capacity = { knowledgeLevel: string; maxQuestions: number }
/** Choose a ready Role with at least 2 Published questions at some knowledge level, preferring one without a draft. */
async function pickRole(page: Page) {
  if (ROLE) return
  const base = '/api/v1/assessment-policies/BASELINE/scopes'
  const candidates: { name: string; draft: boolean; level: string }[] = []
  for (let index = 0; index < 5; index++) {
    const response = await page.request.get(`${base}?search=&owner=&level=&status=ALL&page=${index}&size=10`, { timeout: 120_000 })
    expect(response.ok(), `directory ${response.status()} ${await response.text()}`).toBe(true)
    const list = await response.json() as { rows: { scope: { key: string; ownerName: string; ready: boolean } }[]; total: number }
    for (const row of list.rows.filter(item => item.scope.ready)) {
      const detail = await page.request.get(`${base}/${row.scope.key}?page=0&size=20`, { timeout: 120_000 })
      if (!detail.ok()) continue // transient dependency errors only exclude this candidate
      const workspace = await detail.json() as { capacities: Capacity[]; draft: unknown }
      const usable = workspace.capacities.find(item => item.maxQuestions >= 2)
      if (usable) candidates.push({ name: row.scope.ownerName, draft: workspace.draft !== null, level: usable.knowledgeLevel[0] + usable.knowledgeLevel.slice(1).toLowerCase() })
    }
    if ((index + 1) * 10 >= list.total) break
  }
  const chosen = candidates.find(item => !item.draft) ?? candidates[0]
  expect(chosen, 'A ready Role with Published questions').toBeTruthy()
  ROLE = chosen!.name; LEVEL = chosen!.level
  test.info().annotations.push({ type: 'role', description: `${ROLE} · ${LEVEL}` })
}
const roleRow = (page: Page) => page.getByRole('row').filter({ has: page.getByText(ROLE, { exact: true }) })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Baseline configuration', exact: true })
async function openEditor(page: Page) {
  await page.goto('/ld-manager/baseline-assessments?status=ALL&search=' + encodeURIComponent(ROLE), { waitUntil: 'domcontentloaded' })
  const row = roleRow(page)
  await expect(row).toBeVisible({ timeout: 60_000 })
  await row.getByRole('button', { name: /^(Configure|Edit)$/ }).first().click()
  await expect(dialog(page).getByLabel(`${LEVEL} questions`, { exact: true })).toBeVisible()
  return dialog(page)
}

test('FR-04.05 UX: chips, live preview, inline bounds, draft save/reload/abandon, history and mobile', async ({ page }) => {
  const consoleErrors: string[] = [], failed: string[] = []
  // The anonymous session probe on /login answers 401 by design; any other console error fails the run.
  page.on('console', message => { if (message.type() === 'error' && !(message.text().includes('401') && /\/api\/v1\/workspace-auth\/current$/.test(message.location().url ?? ''))) consoleErrors.push(message.text()) })
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 500) failed.push(`${response.status()} ${response.url()}`) })
  await login(page)
  await pickRole(page)

  await test.step('UX01 quick status chips map to server filters', async () => {
    await page.goto('/ld-manager/baseline-assessments', { waitUntil: 'domcontentloaded' })
    // Cold dev-server compile and workspace bootstrap can take longer than the default assertion timeout.
    await expect(page.getByRole('group', { name: 'Filter by status' })).toBeVisible({ timeout: 120_000 })
    const chips = page.getByRole('group', { name: 'Filter by status' })
    await expect(chips.getByRole('button', { name: 'Needs action' })).toHaveAttribute('aria-pressed', 'true')
    await chips.getByRole('button', { name: 'All incl. waiting' }).click()
    await expect(page).toHaveURL(/status=ALL/)
    await expect(chips.getByRole('button', { name: 'All incl. waiting' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 60_000 })
    await page.screenshot({ path: SHOTS + 'UX01-list-chips.png', fullPage: true })
  })

  const d = await openEditor(page)
  const preExistingDraft = await d.getByText(/^Draft( available)?$/).isVisible()
  const count = d.getByLabel(`${LEVEL} questions`, { exact: true }), correct = d.getByLabel(`${LEVEL} correct`, { exact: true })
  const original = { count: await count.inputValue(), correct: await correct.inputValue() }
  const maximum = Number(await count.getAttribute('max'))
  const firstPaper = d.locator('[data-testid^="baseline-paper-"]').first()

  await test.step('UX02 live preview follows the Foundation count', async () => {
    await expect(d.getByRole('complementary', { name: 'Expected papers' })).toBeVisible()
    await count.fill('1'); await correct.fill('1')
    const before = await firstPaper.textContent()
    await count.fill(String(Math.min(2, maximum)))
    if (maximum >= 2) await expect(firstPaper).not.toHaveText(before ?? '')
    await page.screenshot({ path: SHOTS + 'UX02-editor-preview.png', fullPage: true })
  })

  await test.step('UX03 inline bank/count errors block Review (the only way to Save & Activate)', async () => {
    const activate = page.getByRole('button', { name: 'Review', exact: true })
    await expect(page.getByRole('button', { name: 'Save & Activate', exact: true })).toHaveCount(0)
    await count.fill(String(maximum + 1))
    await expect(count).toHaveAttribute('aria-invalid', 'true')
    await expect(d.getByText(`Maximum is ${maximum} at this level.`)).toBeVisible()
    await expect(activate).toBeDisabled()
    await count.fill('1'); await correct.fill('2')
    await expect(d.getByText('Cannot exceed the question count (1).')).toBeVisible()
    await expect(activate).toBeDisabled()
    await page.screenshot({ path: SHOTS + 'UX03-inline-errors.png', fullPage: true })
    await correct.fill('1')
    await expect(d.getByRole('status').filter({ hasText: /Resolve the unchecked items|Review the changes/ })).toBeVisible()
  })

  await test.step('UX03b Review compares with the active version, writes nothing, and Back keeps the edit', async () => {
    const writes: string[] = []
    const track = (request: import('@playwright/test').Request) => { if (request.method() !== 'GET' && request.url().includes('/assessment-policies/')) writes.push(request.url()) }
    page.on('request', track)
    const review = page.getByRole('button', { name: 'Review', exact: true })
    if (await review.isEnabled()) {
      await review.click()
      const region = d.getByRole('region', { name: 'Review before activation' })
      await expect(region).toBeVisible()
      await expect(region.getByText(/Compared with active v\d+|Same settings as active v\d+|No active version yet/)).toBeVisible()
      await expect(region.getByRole('row', { name: new RegExp(LEVEL) })).toHaveAttribute('data-changed', 'true')
      await expect(d.getByRole('complementary', { name: 'When you activate' })).toBeVisible()
      await expect(d.getByRole('note').filter({ hasText: /Activating replaces the active policy/ })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Save & Activate', exact: true })).toBeEnabled()
      await page.screenshot({ path: SHOTS + 'UX03b-review.png', fullPage: true })
      await page.getByRole('button', { name: 'Back to edit', exact: true }).click()
      await expect(count).toHaveValue('1')
    } else test.info().annotations.push({ type: 'review', description: 'Review disabled by other levels/timing on this Role; Review asserted in component tests' })
    page.off('request', track)
    expect(writes, 'Review must not write').toEqual([])
  })

  if (preExistingDraft) {
    test.info().annotations.push({ type: 'skipped-step', description: 'UX04 skipped: a draft already existed for this Role and is preserved.' })
    await count.fill(original.count); await correct.fill(original.correct)
  } else {
    await test.step('UX04 save draft persists across reload, then abandon restores the prior state', async () => {
      const saved = String(Math.min(2, maximum))
      await count.fill(saved); await correct.fill('1')
      await page.getByRole('button', { name: 'Save draft', exact: true }).click()
      let created = false
      try {
        await expect(d.getByText(/^Draft( available)?$/)).toBeVisible({ timeout: 90_000 })
        created = true
        await page.screenshot({ path: SHOTS + 'UX04-draft-saved.png', fullPage: true })
        await page.reload({ waitUntil: 'domcontentloaded' })
        const again = await openEditor(page)
        await expect(again.getByLabel(`${LEVEL} questions`, { exact: true })).toHaveValue(saved)
      } finally {
        // Always remove the draft this test created so the shared demo data returns to its prior state.
        if (created || await dialog(page).getByText(/^Draft( available)?$/).isVisible().catch(() => false)) {
          if (!await dialog(page).isVisible().catch(() => false)) await openEditor(page)
          await page.getByRole('button', { name: 'Abandon draft' }).click()
          await page.getByRole('button', { name: 'Confirm abandonment' }).click()
          await expect(dialog(page).getByText(/^Draft( available)?$/)).toHaveCount(0)
        }
      }
    })
  }
  await page.keyboard.press('Escape')
  const unsaved = page.getByRole('dialog', { name: 'Unsaved changes', exact: true })
  if (await unsaved.isVisible().catch(() => false)) await unsaved.getByRole('button', { name: 'Discard changes' }).click()

  await test.step('UX05 history timeline compares versions', async () => {
    await page.goto('/ld-manager/baseline-assessments?status=ALL&search=' + encodeURIComponent(ROLE), { waitUntil: 'domcontentloaded' })
    await expect(roleRow(page)).toBeVisible({ timeout: 60_000 })
    const history = roleRow(page).getByRole('button', { name: 'History & details' })
    if (await history.count() === 0) { test.info().annotations.push({ type: 'skipped-step', description: 'UX05 skipped: Role has no history.' }); return }
    await history.click()
    const timeline = dialog(page).getByRole('region', { name: 'Timeline' })
    await expect(timeline).toBeVisible()
    const entries = timeline.getByRole('button')
    await expect(entries.first()).toHaveAttribute('aria-pressed', 'true')
    if (await entries.count() > 1) { await entries.nth(1).click(); await expect(entries.nth(1)).toHaveAttribute('aria-pressed', 'true') }
    await expect(dialog(page).getByText(/Compared with v\d+|First version/)).toBeVisible()
    await page.screenshot({ path: SHOTS + 'UX05-history.png', fullPage: true })
    await page.keyboard.press('Escape')
  })

  await test.step('UX06 mobile layout has no horizontal overflow', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = await openEditor(page)
    const overflow = await mobile.evaluate(element => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await expect(mobile.getByRole('complementary', { name: 'Expected papers' })).toBeVisible()
    await page.screenshot({ path: SHOTS + 'UX06-mobile.png', fullPage: true })
    await page.keyboard.press('Escape')
  })

  expect(failed, 'No API 5xx').toEqual([])
  expect(consoleErrors.filter(text => !/favicon|ResizeObserver/.test(text)), 'No console errors').toEqual([])
})
