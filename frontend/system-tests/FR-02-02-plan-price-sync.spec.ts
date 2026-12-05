import { expect, test, type APIRequestContext } from '@playwright/test'
import { confirmPayment, fixture, mutate, observe, record, text, workspaceLogin } from './subscriptionHelpers'

test.setTimeout(180000)
test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem('app_language', 'en')))

const vi = (value: number) => `${value.toLocaleString('vi-VN')} VND`
const dashboardVnd = (value: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)

async function effectivePrices(request: APIRequestContext) {
  const response = await request.get('/api/v1/platform/subscription-plans')
  expect(response.ok()).toBeTruthy()
  return new Map((await response.json() as unknown[]).map(plan => {
    const terms = record(record(plan).terms)
    return [text(terms.name), Number(terms.priceVnd)] as const
  }))
}

test('Settled plan orders, current plan, receipt and finance dashboard all show the effective plan price', async ({ page, browser }, testInfo) => {
  // Organization Administrator: current plan, payment history and receipt show the purchased Starter price.
  const observed = observe(page)
  // This local stack runs with registration MFA disabled, so sign-in alone completes the registration session.
  const owner = await fixture(page.request)
  expect((await mutate(page.request, '/api/v1/registration/sign-in', { email: owner.email, password: owner.password })).ok()).toBeTruthy()
  await page.goto('/guest/plans')
  await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
  await page.getByRole('dialog', { name: 'Confirm purchase terms' }).getByRole('button', { name: 'Create payment order' }).click()
  await expect(page).toHaveURL(/guest\/checkout\?order=/)
  const orderId = text(new URL(page.url()).searchParams.get('order'))
  const checkoutTotal = page.getByText('Order total', { exact: true }).locator('..').locator('strong')
  await expect(checkoutTotal).toBeVisible({ timeout: 30000 })
  const checkoutText = (await checkoutTotal.textContent())?.trim()
  await page.screenshot({ path: testInfo.outputPath('checkout-order-total.png'), fullPage: true })
  await confirmPayment(page, orderId)
  await page.getByRole('button', { name: 'Enter workspace' }).click({ timeout: 60000 })
  await page.waitForURL(/\/workspace\/[^/]+\/admin\/subscription/, { timeout: 60000 })
  const workspaceBase = new URL(page.url()).pathname.replace(/\/admin\/subscription.*$/, '')
  const org = text(record(await (await page.request.get('/api/v1/workspace-auth/current')).json()).organizationId)
  const summary = record(await (await page.request.get(`/api/v1/organizations/${org}/subscription`)).json())
  const starter = Number(record(record(summary.current).terms).priceVnd)
  expect(checkoutText).toBe(vi(starter))
  await expect(page.getByRole('heading', { name: vi(starter), exact: true })).toBeVisible({ timeout: 60000 })
  const history = page.getByRole('region', { name: 'Payment history' })
  await expect(history.getByRole('row').filter({ hasText: 'Starter' }).first()).toContainText(`${vi(starter)}${vi(starter)}`)
  await page.screenshot({ path: testInfo.outputPath('subscription-current-plan.png'), fullPage: true })
  await page.goto(`${workspaceBase}/admin/subscription/payment-result?order=${orderId}`)
  await expect(page.getByText(vi(starter)).first()).toBeVisible({ timeout: 30000 })
  await page.screenshot({ path: testInfo.outputPath('payment-receipt.png'), fullPage: true })
  expect(observed.errors).toEqual([])
  expect(observed.network).toEqual([])

  // Platform Administrator over existing (migrated) data: the purchased price is the effective price and every
  // settled plan purchase/renewal in recent transactions is at its plan's effective price.
  const platformContext = await browser.newContext({ baseURL: new URL(page.url()).origin })
  const platform = await platformContext.newPage()
  await platform.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await workspaceLogin(platform, await fixture(platform.request, true))
  const prices = await effectivePrices(platform.request)
  expect(prices.get('Starter')).toBe(starter)
  const platformObserved = observe(platform)
  await platform.goto('/platform-admin/dashboard?tab=finance')
  await expect(platform.getByRole('region', { name: 'Finance KPIs' })).toBeVisible()
  const finance = record(await (await platform.request.get('/api/v1/platform/finance/summary')).json())
  const planRows = (finance.recentTransactions as unknown[]).map(record)
    .filter(row => row.kind !== 'SEAT_ADDON' && row.paymentStatus === 'PAID' && prices.has(text(row.planName)))
  expect(planRows.length).toBeGreaterThan(0)
  for (const row of planRows) expect(Number(row.amountVnd), text(row.orderId)).toBe(prices.get(text(row.planName)))
  await expect(platform.getByRole('table').getByText(dashboardVnd(starter), { exact: true }).first()).toBeVisible()
  await platform.screenshot({ path: testInfo.outputPath('finance-effective-prices.png'), fullPage: true })
  expect(platformObserved.errors).toEqual([])
  expect(platformObserved.network).toEqual([])
  await platformContext.close()
})
