import { expect, test, type Page } from '@playwright/test'

/**
 * FR-02.03 platform dashboard against the Compose development stack (test-support endpoints disabled),
 * signed in as the seeded platform administrator from compose.dev.yml:
 *   npx playwright test --config=playwright.system.config.ts FR-02-03-platform-dashboard-dev
 */
const email = process.env.PLATFORM_ADMIN_SEED_EMAIL ?? 'platform.admin@adaptlearngraph.com'
const password = process.env.PLATFORM_ADMIN_SEED_PASSWORD ?? 'Platform-Admin-490!'
const shots = 'test-results/FR-02-03-dev'

async function login(page: Page) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  await page.getByPlaceholder('Enter your email').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/platform-admin\//, { timeout: 60_000 })
}

type Row = { subscription: { status: string }; usedSeats?: number; allocatedSeats?: number }

for (const viewport of [{ width: 1366, height: 900 }, { width: 375, height: 812 }]) {
  test(`platform dashboard shows seat, growth and 3-group payment statistics (${viewport.width}px)`, async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize(viewport)
    await login(page)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto('/platform-admin/dashboard', { timeout: 90_000 })
    const rows = await (await page.request.get('/api/v1/platform/workspaces')).json() as Row[]
    const used = rows.reduce((sum, row) => sum + (row.usedSeats ?? 0), 0)
    const allocated = rows.reduce((sum, row) => sum + (row.allocatedSeats ?? 0), 0)

    const nav = page.getByRole('navigation', { name: 'Portal feature tabs' })
    await expect(nav.getByRole('link', { name: /upload limits/i })).toHaveCount(0)
    const orgKpis = page.getByRole('region', { name: 'Organization KPIs' })
    await expect(orgKpis.getByRole('heading')).toHaveCount(6, { timeout: 60_000 })
    await expect(orgKpis.getByRole('heading').nth(0)).toHaveText(String(rows.length))
    await expect(orgKpis.getByRole('heading').nth(1)).toHaveText(String(rows.filter(row => row.subscription.status === 'ACTIVE').length))
    await expect(orgKpis.getByRole('heading').nth(2)).toHaveText(allocated ? `${Math.round(used / allocated * 100)}%` : '-')
    await expect(orgKpis.getByRole('heading').nth(3)).toHaveText(String(used))
    await expect(page.getByRole('img', { name: 'New organizations per month' })).toBeVisible()
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${shots}/organizations-${viewport.width}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    await page.getByRole('tab', { name: 'Finance' }).click()
    const summary = await (await page.request.get('/api/v1/platform/finance/summary')).json() as { paidRevenueVnd: number; orders: { paymentStatus: string }[] }
    const financeKpis = page.getByRole('region', { name: 'Finance KPIs' })
    await expect(financeKpis.getByRole('heading')).toHaveCount(6, { timeout: 60_000 })
    await expect(page.getByRole('img', { name: 'Monthly revenue' })).toBeVisible()
    const statuses = page.getByRole('group', { name: 'Orders by payment status' }).getByRole('listitem')
    await expect(statuses).toHaveCount(3)
    await expect(statuses).toContainText(['Payment confirmed', 'Pending', 'Unpaid'])
    await expect(page.getByTestId('platform-payment-status').getByRole('listitem').filter({ hasText: /bypass/i })).toHaveCount(0)
    await expect(page.getByText('—')).toHaveCount(0)
    expect(summary.paidRevenueVnd).toBeGreaterThanOrEqual(0)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${shots}/finance-${viewport.width}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}

test('learning upload limits page is hidden and redirects to the dashboard', async ({ page }) => {
  test.setTimeout(120_000)
  await login(page)
  await page.goto('/platform-admin/learning-upload-settings', { timeout: 90_000 })
  await expect(page).toHaveURL(/\/platform-admin\/dashboard$/, { timeout: 60_000 })
  await expect(page.getByRole('navigation', { name: 'Portal feature tabs' }).getByRole('link', { name: /upload limits/i })).toHaveCount(0)
})
