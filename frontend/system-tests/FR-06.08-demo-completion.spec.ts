import { expect, test } from '@playwright/test'

const fixtureUrl = '/system-tests/support/demo-completion.html'
test('local button restores running work across reload and navigation without duplicate POSTs', async ({ context, page }) => {
  const errors: string[] = [], failed: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => { if (!request.failure()?.errorText.includes('ERR_ABORTED')) failed.push(request.url()) })
  let phase = 'IDLE', starts = 0
  await context.route('**/api/v1/employee/baseline-attempts/auto-fill-access', route => route.fulfill({ json: true }))
  await context.route('**/api/v1/workspace-auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated-test-token' } }))
  await context.route('**/api/v1/employee/pathways/fixture-pathway/complete-remaining', route => {
    if (route.request().method() === 'POST') { starts++; phase = 'RUNNING' }
    return route.fulfill({ status: route.request().method() === 'POST' ? 202 : 200, json: { phase, detail: '' } })
  })
  await context.addInitScript(() => { if (location.protocol === 'http:') localStorage.setItem('app_language', 'en') })
  await page.goto(fixtureUrl)
  await page.getByRole('button', { name: 'Complete remaining requirements', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Running in the background')
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Running in the background')
  await expect(page.getByRole('button', { name: 'Completing requirements…' })).toBeDisabled()
  await page.goto('about:blank')
  const other = await context.newPage()
  await other.goto(fixtureUrl)
  await expect(other.getByRole('status')).toContainText('Running in the background')
  // Simulates a server status change; backend autonomy/persistence is covered separately by PostgreSQL tests.
  phase = 'COMPLETED'
  await expect(other.getByRole('button', { name: 'Completed', exact: true })).toBeDisabled({ timeout: 10_000 })
  await other.reload()
  await expect(other.getByRole('button', { name: 'Completed', exact: true })).toBeDisabled()
  expect(starts).toBe(1)
  await other.screenshot({ path: test.info().outputPath('button-restored-completed.png'), fullPage: true })
  expect(errors).toEqual([]); expect(failed).toEqual([])
})

test('local button restores a saved failure and permits a new explicit retry', async ({ page }) => {
  let phase = 'FAILED', starts = 0
  await page.route('**/api/v1/employee/baseline-attempts/auto-fill-access', route => route.fulfill({ json: true }))
  await page.route('**/api/v1/workspace-auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated-test-token' } }))
  await page.route('**/api/v1/employee/pathways/fixture-pathway/complete-remaining', route => {
    if (route.request().method() === 'POST') { starts++; phase = 'RUNNING' }
    return route.fulfill({ json: { phase, detail: phase === 'FAILED' ? 'CERTIFICATE_APPROVAL_REQUIRED' : '' } })
  })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto(fixtureUrl)
  await expect(page.getByRole('alert')).toContainText('CERTIFICATE_APPROVAL_REQUIRED')
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('CERTIFICATE_APPROVAL_REQUIRED')
  await page.getByRole('button', { name: 'Complete remaining requirements', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Running in the background')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(starts).toBe(1)
})

test('local button stays unavailable when the employee is outside the demo allowlist', async ({ page }) => {
  let statusReads = 0
  await page.route('**/api/v1/employee/baseline-attempts/auto-fill-access', route => route.fulfill({ json: false }))
  await page.route('**/api/v1/employee/pathways/**/complete-remaining', route => { statusReads++; return route.fulfill({ status: 403, json: { code: 'FORBIDDEN' } }) })
  await page.goto(fixtureUrl)
  await expect(page.locator('main')).toBeVisible()
  await expect(page.getByRole('button')).toHaveCount(0)
  expect(statusReads).toBe(0)
})

// UI-only fixture assertions are separate from the real local API journey below.
for (const width of [1440, 390]) {
  test(`Skill Assessment hides mandatory markers at ${width}px and still saves answers`, async ({ page }) => {
    const errors: string[] = [], failed: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('requestfailed', request => { if (!request.failure()?.errorText.includes('ERR_ABORTED')) failed.push(request.url()) })
    await page.setViewportSize({ width, height: 1000 })
    await page.route('**/api/v1/employee/baseline-attempts/auto-fill-access', route => route.fulfill({ json: false }))
    await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
    await page.goto('/system-tests/support/assessment-keyboard.html?purpose=SKILL_ASSESSMENT&mandatory=1')
    await expect(page.getByText('Question fixture 1', { exact: true })).toBeVisible()
    await expect(page.locator('sup')).toHaveCount(0)
    await expect(page.getByText(/Mandatory question/)).toHaveCount(0)
    await expect(page.locator('[aria-label*="Mandatory"]')).toHaveCount(0)
    expect(await page.locator('main').textContent()).not.toContain('*')
    await page.keyboard.press('2'); await page.keyboard.press('Enter')
    await expect(page.getByText('Question fixture 2', { exact: true })).toBeVisible()
    const commands = JSON.parse(await page.getByTestId('commands').textContent() ?? '[]')
    expect(commands).toHaveLength(1)
    expect(JSON.parse(commands[0].body)).toMatchObject({ position: 1, selectedOptionId: 'b' })
    await page.getByTestId('commands').evaluate(element => { element.style.display = 'none' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: test.info().outputPath(`skill-no-mandatory-${width}.png`), fullPage: true })
    expect(errors).toEqual([]); expect(failed).toEqual([])
  })
}

test('real local API keeps processing after the initiating page closes and restores a genuine certificate blocker', async ({ browser, baseURL }) => {
  test.setTimeout(180_000)
  expect(new URL(baseURL!).hostname).toBe('127.0.0.1')
  expect(new URL(baseURL!).port).toBe('8088')
  // Credentials are configured outside the repository and are never copied into test evidence.
  const email = process.env.DEMO_COMPLETION_EMAIL ?? 'proteccmee@gmail.com'
  const password = process.env.DEMO_COMPLETION_PASSWORD
  test.skip(!password, 'Configure DEMO_COMPLETION_EMAIL/PASSWORD for the local allowlisted demo account; do not reset its credentials.')
  const context = await browser.newContext({ baseURL })
  const anonymous = await browser.newContext({ baseURL })
  const posts: string[] = [], errors: string[] = [], completionFailures: string[] = [], consoleErrors: string[] = []
  context.on('request', request => { if (request.method() === 'POST' && request.url().endsWith('/complete-remaining')) posts.push(request.url()) })
  context.on('page', page => {
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.url().endsWith('/complete-remaining') && response.status() >= 400) completionFailures.push(`${response.status()} ${response.url()}`) })
  })
  try {
    const csrf = await (await context.request.get('/api/v1/workspace-auth/csrf')).json()
    const signed = await context.request.post('/api/v1/workspace-auth/sign-in', { data: { email, password }, headers: { [csrf.headerName]: csrf.token } })
    expect(signed.status(), 'Documented local demo sign-in must succeed').toBe(200)
    const identity = await signed.json()
    await context.addInitScript(() => localStorage.setItem('app_language', 'en'))
    const page = await context.newPage()
    await page.goto(`/workspace/${identity.workspaceSlug}/employee/pathway?view=role`)
    const button = page.getByRole('button', { name: 'Complete remaining requirements', exact: true })
    await expect(button).toBeEnabled({ timeout: 120_000 })
    const accepted = page.waitForResponse(response => response.url().endsWith('/complete-remaining') && response.request().method() === 'POST')
    await button.click()
    const response = await accepted
    expect(response.status()).toBe(202)
    const endpoint = new URL(response.url()).pathname
    await page.close()
    // Only GET is sent while the browser page is closed. The scheduler must perform the work.
    await expect.poll(async () => (await (await context.request.get(endpoint)).json()).phase, { timeout: 30_000 }).toBe('FAILED')
    const failed = await (await context.request.get(endpoint)).json()
    expect(failed.detail).toBe('CERTIFICATE_APPROVAL_REQUIRED')
    expect((await anonymous.request.get(endpoint)).status()).toBe(401)
    const reopened = await context.newPage()
    await reopened.goto(`/workspace/${identity.workspaceSlug}/employee/pathway?view=role`)
    await expect(reopened.getByRole('alert').filter({ hasText: 'CERTIFICATE_APPROVAL_REQUIRED' })).toBeVisible({ timeout: 120_000 })
    await reopened.reload()
    await expect(reopened.getByRole('alert').filter({ hasText: 'CERTIFICATE_APPROVAL_REQUIRED' })).toBeVisible({ timeout: 120_000 })
    expect(posts).toHaveLength(1)
    await reopened.screenshot({ path: test.info().outputPath('real-job-restored-after-reload.png'), fullPage: true })
    expect(errors).toEqual([]); expect(completionFailures).toEqual([])
    await test.info().attach('console-including-unrelated-shell', { body: JSON.stringify(consoleErrors), contentType: 'application/json' })
  } finally { await context.close(); await anonymous.close() }
})
