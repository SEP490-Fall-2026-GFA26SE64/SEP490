import { expect as baseExpect, test } from '@playwright/test'
import { fixture, observe, record, text, workspaceLogin } from './subscriptionHelpers'

const expect = baseExpect.configure({ timeout: 15000 })
test.setTimeout(180000)
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
})

const vnd = (value: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)

for (const viewport of [{ width: 1366, height: 900 }, { width: 375, height: 812 }]) {
  test(`Dashboard shows real organization and finance overviews (${viewport.width}px)`, async ({ page, browser }, testInfo) => {
    await page.setViewportSize(viewport)
    const seeded = await page.request.post('/api/v1/__subscription-test/organization-directory?coverage=ACTIVE')
    expect(seeded.ok(), await seeded.text()).toBeTruthy()
    const owner = record(await seeded.json())
    const platform = await fixture(page.request, true)
    await workspaceLogin(page, platform)
    const observed = observe(page)
    const consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })

    await expect(page).toHaveURL(/\/platform-admin\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()
    const navigation = page.getByRole('navigation', { name: 'Portal feature tabs' })
    await expect(navigation.getByRole('link', { name: /dashboard/i })).toHaveAttribute('href', '/platform-admin/dashboard')
    await expect(page.getByRole('tab', { name: 'Organizations' })).toHaveAttribute('aria-selected', 'true')

    const workspaces = await page.request.get('/api/v1/platform/workspaces')
    expect(workspaces.ok()).toBeTruthy()
    const rows = (await workspaces.json() as unknown[]).map(record)
    const orgKpis = page.getByRole('region', { name: 'Organization KPIs' })
    const used = rows.reduce((sum, row) => sum + Number(row.usedSeats ?? 0), 0)
    const allocated = rows.reduce((sum, row) => sum + Number(row.allocatedSeats ?? 0), 0)
    expect(allocated).toBeGreaterThan(0)
    await expect(orgKpis.getByRole('heading')).toHaveCount(6)
    await expect(orgKpis.getByRole('heading').nth(0)).toHaveText(String(rows.length))
    await expect(orgKpis.getByRole('heading').nth(1)).toHaveText(String(rows.filter(row => record(row.subscription).status === 'ACTIVE').length))
    await expect(orgKpis.getByRole('heading').nth(2)).toHaveText(`${Math.round(used / allocated * 100)}%`)
    await expect(orgKpis.getByRole('heading').nth(3)).toHaveText(String(used))
    await expect(page.getByRole('img', { name: `${used} of ${allocated} paid seats in use` })).toBeVisible()
    await expect(page.getByRole('img', { name: 'New organizations per month' })).toBeVisible()
    await expect(navigation.getByRole('link', { name: /upload limits/i })).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'Current plans' }).getByText('Starter', { exact: true })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('dashboard-organizations.png'), fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    await page.getByRole('tab', { name: 'Finance' }).click()
    await expect(page).toHaveURL(/\/platform-admin\/dashboard\?tab=finance$/)
    const summaryResponse = await page.request.get('/api/v1/platform/finance/summary')
    expect(summaryResponse.ok()).toBeTruthy()
    const summary = record(await summaryResponse.json())
    expect(Number(summary.paidOrders)).toBeGreaterThan(0)
    const financeKpis = page.getByRole('region', { name: 'Finance KPIs' })
    await expect(financeKpis.getByRole('heading')).toHaveCount(6)
    await expect(financeKpis.getByRole('heading').first()).toHaveText(vnd(Number(summary.paidRevenueVnd)))
    await expect(page.getByRole('img', { name: 'Monthly revenue' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Revenue by type' }).getByRole('listitem')).toHaveCount(3)
    const statuses = page.getByRole('group', { name: 'Orders by payment status' }).getByRole('listitem')
    await expect(statuses).toHaveCount(3)
    await expect(statuses).toContainText(['Payment confirmed', 'Pending', 'Unpaid'])
    await expect(page.getByTestId('platform-payment-status').getByRole('listitem').filter({ hasText: /bypass/i })).toHaveCount(0)
    await expect(page.getByRole('table').getByText(text(owner.organizationName), { exact: true }).first()).toBeVisible()
    await page.reload()
    await expect(page.getByRole('tab', { name: 'Finance' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('region', { name: 'Finance KPIs' })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('dashboard-finance.png'), fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    const anonymous = await browser.newContext()
    const base = new URL(page.url()).origin
    expect((await (await anonymous.newPage()).request.get(`${base}/api/v1/platform/finance/summary`)).status()).toBe(401)
    await anonymous.close()
    const ownerContext = await browser.newContext({ baseURL: base })
    const ownerPage = await ownerContext.newPage()
    await workspaceLogin(ownerPage, {
      accountId: text(owner.accountId), registrationId: text(owner.registrationId),
      email: text(owner.email), password: text(owner.password), totpSecret: text(owner.totpSecret),
    })
    expect((await ownerPage.request.get('/api/v1/platform/finance/summary')).status()).toBe(403)
    await ownerContext.close()

    expect(observed.errors).toEqual([])
    expect(observed.network).toEqual([])
    expect(consoleErrors).toEqual([])
  })
}

test('Learning upload limits are hidden from the platform portal', async ({ page }) => {
  const platform = await fixture(page.request, true)
  await workspaceLogin(page, platform)
  await page.goto('/platform-admin/learning-upload-settings')
  await expect(page).toHaveURL(/\/platform-admin\/dashboard$/)
  await expect(page.getByRole('navigation', { name: 'Portal feature tabs' }).getByRole('link', { name: /upload limits/i })).toHaveCount(0)
})

test('Finance tab shows loading and a recoverable read failure', async ({ page }) => {
  const platform = await fixture(page.request, true)
  await workspaceLogin(page, platform)
  let release: (() => void) | undefined
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/v1/platform/finance/summary', async route => {
    await gate
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Controlled finance read failure.' }) })
  })
  await page.goto('/platform-admin/dashboard?tab=finance')
  await expect(page.getByRole('status')).toHaveText('Loading…')
  release?.()
  await expect(page.getByText('Controlled finance read failure.')).toBeVisible()
  await page.unroute('**/api/v1/platform/finance/summary')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('region', { name: 'Finance KPIs' })).toBeVisible()
})
