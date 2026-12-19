import { expect, test, type Page, type Request } from '@playwright/test'

// FR-05.06 — shared Skill Assessment configuration UX (Expert) on the running local stack (real API, seeded Expert).
// Never activates. Saves a draft only when none existed and always abandons the draft it created.
const SHOTS = '../documents/testing/system/evidence/FR-05.06-skill-config-ux/'
const EMAIL = process.env.FR0506_EXPERT_EMAIL ?? 'trung.ly@lotus-digital.example.com' // first Lotus Digital Domain Expert
const PASSWORD = process.env.FR0506_EXPERT_PASSWORD ?? 'Password123!'
const API = '/api/v1/assessment-policies/SKILL_ASSESSMENT/shared'
type Shared = { draft: { id: string } | null; active: { version: number } | null; capacities: { level: string; maxQuestions: number; mandatoryQuestions: number }[] }

async function login(page: Page) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email', { exact: true }).fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(/\/workspace\/[^/]+\/expert\//, { timeout: 120_000 })
}
const editor = (page: Page) => page.getByRole('dialog', { name: 'Shared Skill Assessment configuration', exact: true })
async function shared(page: Page): Promise<Shared> {
  const response = await page.request.get(`${API}?page=0&search=&sort=latest`, { timeout: 120_000 })
  expect(response.ok(), `shared configuration ${response.status()}`).toBe(true)
  return await response.json() as Shared
}
async function openEditor(page: Page) {
  await page.goto('/expert/skill-assessment-config', { waitUntil: 'domcontentloaded' })
  const action = page.getByRole('button', { name: /^(Create configuration|Continue draft)$/ }).first()
  await expect(action).toBeEnabled({ timeout: 120_000 })
  await action.click()
  await expect(editor(page)).toBeVisible()
  return editor(page)
}
async function closeEditor(page: Page) {
  await editor(page).getByRole('button', { name: 'Close', exact: true }).click()
  const discard = page.getByRole('dialog', { name: 'Confirm configuration change', exact: true })
  if (await discard.isVisible().catch(() => false)) await discard.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(editor(page)).toHaveCount(0)
}

test('FR-05.06 UX: one-page editor, inline bounds, Review, draft save/abandon, history and mobile', async ({ page }) => {
  const consoleErrors: string[] = [], failed: string[] = []
  // The anonymous session probe on /login answers 401 by design; any other console error fails the run.
  page.on('console', message => { if (message.type() === 'error' && !(message.text().includes('401') && /\/api\/v1\/workspace-auth\/current$/.test(message.location().url ?? ''))) consoleErrors.push(message.text()) })
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 500) failed.push(`${response.status()} ${response.url()}`) })
  await login(page)
  const before = await shared(page)
  const foundation = before.capacities.find(item => item.level === 'FOUNDATION')!
  expect(foundation.maxQuestions, 'Foundation has Published questions').toBeGreaterThan(1)
  test.info().annotations.push({ type: 'state', description: `active v${before.active?.version ?? '-'}, draft ${before.draft ? 'present' : 'none'}, Foundation max ${foundation.maxQuestions}` })

  const d = await openEditor(page)
  const count = d.getByLabel('Foundation questions', { exact: true }), correct = d.getByLabel('Foundation correct', { exact: true }), mandatory = d.getByLabel('Foundation mandatory', { exact: true })
  const review = page.getByRole('button', { name: 'Review', exact: true }), saveDraft = page.getByRole('button', { name: 'Save draft', exact: true })

  await test.step('SK01 one page with live summary; Save & Activate is not offered while editing', async () => {
    await expect(d.getByRole('complementary', { name: 'Assessment summary' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save & Activate', exact: true })).toHaveCount(0)
    await count.fill('2'); await correct.fill('1'); await mandatory.fill('0')
    await expect(d.getByTestId('skill-summary-FOUNDATION')).toContainText('2 questions')
    await expect(d.getByTestId('skill-summary-FOUNDATION')).toContainText('50% to pass')
    await page.screenshot({ path: SHOTS + 'SK01-editor.png', fullPage: true })
  })

  await test.step('SK02 over-limit values stay as typed with inline errors and block saving', async () => {
    await count.fill(String(foundation.maxQuestions + 1))
    await expect(count).toHaveValue(String(foundation.maxQuestions + 1))
    await expect(count).toHaveAttribute('aria-invalid', 'true')
    await expect(d.getByText(`Maximum is ${foundation.maxQuestions} at this level.`)).toBeVisible()
    await expect(review).toBeDisabled(); await expect(saveDraft).toBeDisabled()
    await count.fill('2'); await correct.fill('3')
    await expect(d.getByText('Cannot exceed the question count (2).')).toBeVisible()
    await correct.fill('1'); await mandatory.fill(String(Math.max(foundation.mandatoryQuestions, 2) + 1))
    await expect(mandatory).toHaveAttribute('aria-invalid', 'true')
    await page.screenshot({ path: SHOTS + 'SK02-inline-errors.png', fullPage: true })
    await mandatory.fill('0')
    await expect(review).toBeEnabled()
  })

  await test.step('SK02b compact editor: four levels fit without scrolling; bank details open on demand', async () => {
    const table = d.getByRole('table').first(), box = await table.boundingBox()
    expect(box?.height ?? 0, 'four level rows stay compact').toBeLessThan(420)
    const info = d.getByRole('button', { name: /question bank details/ }).first()
    if (await info.count()) { await info.click(); await expect(d.getByRole('note').filter({ hasText: /mandatory available/ }).first()).toBeVisible(); await page.keyboard.press('Escape') }
    await page.screenshot({ path: SHOTS + 'SK02b-compact-editor.png' })
  })

  await test.step('SK03 Review compares with the active version, writes nothing, Back keeps the edit', async () => {
    const writes: string[] = []
    const track = (request: Request) => { if (request.method() !== 'GET' && request.url().includes('/assessment-policies/')) writes.push(request.url()) }
    page.on('request', track)
    await review.click()
    const region = d.getByRole('region', { name: 'Review before activation' })
    await expect(region).toBeVisible()
    await expect(region.getByText(/Compared with active v\d+|Same settings as active v\d+|No active configuration yet/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save & Activate', exact: true })).toBeEnabled()
    // The activation warning sits next to Save & Activate; the summary column becomes the impact card.
    await expect(d.getByRole('note').filter({ hasText: /Activating applies to new Skill Assessments of every Skill/ })).toBeVisible()
    await expect(d.getByRole('complementary', { name: 'When you activate' })).toBeVisible()
    await expect(d.getByRole('list', { name: 'Configuration steps' }).getByRole('listitem').filter({ hasText: 'Review & activate' })).toHaveAttribute('aria-current', 'step')
    await page.screenshot({ path: SHOTS + 'SK03-review.png', fullPage: true })
    await page.getByRole('button', { name: 'Back to edit', exact: true }).click()
    await expect(count).toHaveValue('2')
    page.off('request', track)
    expect(writes, 'Review must not write').toEqual([])
  })

  if (before.draft) {
    test.info().annotations.push({ type: 'skip', description: 'SK04 skipped: a draft already existed and is left untouched' })
    await closeEditor(page)
  } else {
    await test.step('SK04 Save draft persists, then abandon removes it (active configuration unchanged)', async () => {
      let created = false
      try {
        await saveDraft.click()
        await expect(editor(page)).toHaveCount(0, { timeout: 90_000 })
        created = (await shared(page)).draft !== null
        expect(created, 'draft created').toBe(true)
        const again = await openEditor(page)
        await expect(again.getByLabel('Foundation questions', { exact: true })).toHaveValue('2')
        await expect(again.getByText('Draft saved', { exact: true })).toBeVisible()
        await page.screenshot({ path: SHOTS + 'SK04-draft-saved.png', fullPage: true })
      } finally {
        // Always remove the draft this test created so the shared demo configuration returns to its prior state.
        if (created || (await shared(page)).draft) {
          if (!await editor(page).isVisible().catch(() => false)) await openEditor(page)
          await editor(page).getByRole('button', { name: 'Abandon draft', exact: true }).click()
          await page.getByRole('dialog', { name: 'Confirm configuration change', exact: true }).getByRole('button', { name: 'Confirm', exact: true }).click()
          await expect(editor(page)).toHaveCount(0, { timeout: 90_000 })
          expect((await shared(page)).draft, 'draft abandoned').toBeNull()
        }
      }
      expect((await shared(page)).active?.version ?? null).toBe(before.active?.version ?? null)
    })
  }

  await test.step('SK05 history timeline compares each version with the one it replaced', async () => {
    await page.goto('/expert/skill-assessment-config', { waitUntil: 'domcontentloaded' })
    const view = page.getByRole('button', { name: 'View configuration' }).first()
    await expect(view).toBeVisible({ timeout: 120_000 })
    await view.click()
    const history = page.getByRole('dialog', { name: 'Configuration history', exact: true })
    await expect(history.getByRole('region', { name: 'Timeline' })).toBeVisible()
    await expect(history.getByText(/Compared with v\d+|First version\.|No active version|previous version is on another page/)).toBeVisible()
    await expect(history.getByRole('columnheader', { name: 'Setting' })).toBeVisible()
    await page.screenshot({ path: SHOTS + 'SK05-history.png', fullPage: true })
    await history.getByRole('button', { name: 'Close', exact: true }).click()
  })

  await test.step('SK06 mobile layout has no horizontal overflow', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = await openEditor(page)
    const overflow = await mobile.evaluate(element => element.scrollWidth - element.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await expect(mobile.getByRole('complementary', { name: 'Assessment summary' })).toBeVisible()
    await page.screenshot({ path: SHOTS + 'SK06-mobile.png', fullPage: true })
    await closeEditor(page)
  })

  expect((await shared(page)).draft !== null, 'draft state unchanged').toBe(before.draft !== null)
  expect(failed, 'No API 5xx').toEqual([])
  expect(consoleErrors.filter(text => !/favicon|ResizeObserver/.test(text)), 'No console errors').toEqual([])
})
