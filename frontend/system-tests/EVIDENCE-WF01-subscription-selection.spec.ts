import path from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import { ADMIN_EMAIL as EMAIL, completedRegistration, requireStack } from './evidenceSetup'

/*
 * Evidence video for the Subscription Selection feature: TC-WF01-F04, F05 and F06 of
 * documents/testing/report_5/TC-WF01/TC-WF01-subscription-selection.md, recorded as one video with one section per TC.
 * The pre-condition (a completed registration with no payment order) is prepared outside the recording.
 * payOS runs offline (compose.payos-offline-test.yml): it counts as configured, but no request reaches payOS.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const RAW = path.resolve('test-results', 'evidence-wf01', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const PLANS = [
  { name: 'Starter', price: '4.900 VND', seats: '20 employee accounts' },
  { name: 'Growth', price: '12.250 VND', seats: '50 employee accounts' },
  { name: 'Enterprise', price: '24.500 VND', seats: '200 employee accounts' },
]
const REGISTRATION = `A registration for ${EMAIL} (Acme Learning) exists; email verified, authenticator enrolled, recovery codes saved.`

const F04: EvidenceCase = {
  id: 'TC-WF01-F04',
  title: 'System Administrator views the available subscription plans',
  preconditions: ['Application is running.', REGISTRATION, 'No payment order exists for this registration.',
    'The administrator is signed in and the browser is on the "Registration complete" page.',
    'Current plans: Starter 4,900 VND / 20, Growth 12,250 VND / 50, Enterprise 24,500 VND / 200 (1 month each).'],
  expected: ['"Choose a plan for your team" is displayed at /guest/plans.',
    'Three plan cards: Starter 4.900 VND, Growth 12.250 VND, Enterprise 24.500 VND, each with "Total for 1 month", '
      + 'its employee accounts (20, 50, 200) and a "Select <plan name>" button.'],
}
const F05: EvidenceCase = {
  id: 'TC-WF01-F05',
  title: 'System Administrator selects a plan and reviews its purchase terms',
  preconditions: ['Application is running.', `${REGISTRATION} No payment order exists for it.`,
    'The administrator is signed in to that registration.', 'The current Starter plan is 4,900 VND for 1 month with 20 employee accounts.'],
  expected: ['"Confirm purchase terms" shows Starter, "1 month · 20 employee accounts" and 4.900 VND, the same as the Starter card.',
    'After closing, the dialog disappears and the plan list is still shown (no payment order is created).'],
}
const F06: EvidenceCase = {
  id: 'TC-WF01-F06',
  title: 'System Administrator creates a payment order for the selected plan',
  preconditions: ['Application is running and payOS is enabled and configured (offline test credentials).',
    `${REGISTRATION} No payment order exists for it.`, 'The administrator is signed in to that registration.',
    'The current Starter plan is 4,900 VND for 1 month with 20 employee accounts.'],
  expected: ['The browser is redirected to /guest/checkout?order=<orderId>.',
    '"Your workspace is taking shape" shows Payment details for Starter, Order total 4.900 VND and the "Complete your payment" card.',
    'Reloading /guest/plans shows the same order instead of the plan list.'],
}
const CASES = [F04, F05, F06]

const planCard = (page: Page, name: string): Locator => page.getByRole('region', { name: 'Subscription plans' })
  .locator('div.rounded-2xl').filter({ has: page.getByRole('button', { name: `Select ${name}`, exact: true }) })

test.describe.configure({ mode: 'serial' })

test.describe('Subscription Selection (TC-WF01-F04 – F06)', () => {
  let r: EvidenceRecorder

  test.beforeAll(async ({ browser, baseURL, request }) => {
    requireStack(baseURL)
    const registration = await completedRegistration(browser, request)
    r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
    await r.useSession(registration.cookies)
    await r.page.goto('/guest/register')
    await expect(r.page.getByRole('heading', { name: 'Registration complete', exact: true })).toBeVisible({ timeout: 30_000 })
    await r.intro('Subscription Selection', CASES)
  })

  test.afterAll(async () => {
    await r?.finish(path.join(EVIDENCE, 'videos', 'TC-WF01-subscription-selection.webm'))
  })

  test('TC-WF01-F04 View the available subscription plans', async () => {
    const page = r.page
    await r.section(1, 3, F04, ['Registration: Acme Learning · QA Admin · ' + EMAIL, 'Plans: Starter, Growth, Enterprise'])

    await r.step('On "Registration complete", click "Continue to subscription plans"')
    await page.getByRole('link', { name: 'Continue to subscription plans', exact: true }).click()
    await r.step('Wait until the plan list finishes loading')
    await expect(page).toHaveURL(/\/guest\/plans$/)
    const heading = page.getByRole('heading', { name: 'Choose a plan for your team', exact: true })
    await expect(heading).toBeVisible()
    await expect(page.getByRole('button', { name: /^Select / })).toHaveCount(3, { timeout: 20_000 })
    await r.expectedMet('"Choose a plan for your team" is displayed at /guest/plans', [heading], 'TC-WF01-F04-plans-page')

    await r.step('Review the Starter, Growth and Enterprise plan cards')
    for (const plan of PLANS) {
      const card = planCard(page, plan.name)
      await expect(card).toHaveCount(1)
      await expect(card.getByText(plan.name, { exact: true }).first()).toBeVisible()
      await expect(card).toContainText(plan.price)
      await expect(card).toContainText('Total for 1 month')
      await expect(card).toContainText(plan.seats)
    }
    await r.expectedMet('Starter 4.900 VND · Growth 12.250 VND · Enterprise 24.500 VND, each "Total for 1 month", '
      + '20 / 50 / 200 employee accounts and a "Select <plan>" button', PLANS.map(plan => planCard(page, plan.name)),
    'TC-WF01-F04-plan-cards')
    await r.passed(F04)
  })

  test('TC-WF01-F05 Select a plan and review its purchase terms', async () => {
    const page = r.page
    await r.section(2, 3, F05, ['Plan: Starter (4.900 VND · 1 month · 20 employee accounts)', 'Action: close the dialog without creating an order'])

    await r.step('Open "Choose a plan for your team" (/guest/plans)')
    await page.goto('/guest/plans')
    await expect(page.getByRole('heading', { name: 'Choose a plan for your team', exact: true })).toBeVisible()
    await r.recaption()
    await r.step('On the Starter card, click "Select Starter"')
    const starter = planCard(page, 'Starter')
    await r.highlight([starter])
    await page.waitForTimeout(1200)
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await r.step('In "Confirm purchase terms", review the plan name, duration, employee accounts and total')
    const dialog = page.getByRole('dialog', { name: 'Confirm purchase terms' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Starter', { exact: true })).toBeVisible()
    await expect(dialog.getByText('1 month · 20 employee accounts', { exact: true })).toBeVisible()
    await expect(dialog.getByRole('heading', { name: '4.900 VND', exact: true })).toBeVisible()
    await r.expectedMet('Dialog shows Starter, "1 month · 20 employee accounts" and 4.900 VND — same as the Starter card',
      [dialog.locator('div.rounded-xl').first()], 'TC-WF01-F05-confirm-purchase-terms')

    await r.step('Click "Close dialog" without clicking "Create payment order"')
    await dialog.getByRole('button', { name: 'Close dialog' }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/guest\/plans$/)
    await expect(page.getByRole('button', { name: /^Select / })).toHaveCount(3)
    await r.expectedMet('Dialog closed; the plan list is still shown and no payment order was created',
      [page.getByRole('region', { name: 'Subscription plans' })], 'TC-WF01-F05-dialog-closed')
    await r.passed(F05)
  })

  test('TC-WF01-F06 Create a payment order for the selected plan', async () => {
    const page = r.page
    await r.section(3, 3, F06, ['Plan: Starter (4.900 VND · 1 month · 20 employee accounts)', 'Action: Create payment order'])

    await r.step('Open "Choose a plan for your team" (/guest/plans)')
    await page.goto('/guest/plans')
    await expect(page.getByRole('heading', { name: 'Choose a plan for your team', exact: true })).toBeVisible()
    await r.recaption()
    await r.step('On the Starter card, click "Select Starter"')
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirm purchase terms' })
    await expect(dialog).toBeVisible()
    await r.step('In "Confirm purchase terms", click "Create payment order"')
    await dialog.getByRole('button', { name: 'Create payment order', exact: true }).click()
    await r.step('Wait until the request finishes')
    await expect(page).toHaveURL(/\/guest\/checkout\?order=[0-9a-f-]{36}$/, { timeout: 20_000 })
    const orderId = new URL(page.url()).searchParams.get('order') ?? ''

    const heading = page.getByRole('heading', { name: 'Your workspace is taking shape', exact: true })
    await expect(heading).toBeVisible()
    const receipt = page.locator('div.min-w-0.overflow-hidden').filter({ hasText: 'Payment details' })
    await expect(receipt.getByRole('heading', { name: 'Starter', exact: true })).toBeVisible()
    await expect(receipt).toContainText(`Order ID: ${orderId}`)
    const total = receipt.locator('div').filter({ hasText: /^Order total/ }).last()
    await expect(total).toContainText('4.900 VND')
    const payCard = page.getByText('Complete your payment', { exact: true })
    await expect(payCard).toBeVisible()
    await r.expectedMet(`Redirected to /guest/checkout?order=${orderId.slice(0, 8)}… — Payment details for Starter, `
      + 'Order total 4.900 VND and "Complete your payment"', [heading, receipt.getByText('Payment details', { exact: true }), total, payCard],
    'TC-WF01-F06-checkout-page')

    await r.step('Reload /guest/plans')
    await page.goto('/guest/plans')
    await expect(page.getByRole('heading', { name: 'Your workspace is taking shape', exact: true })).toBeVisible()
    await r.recaption()
    await expect(page.getByRole('button', { name: /^Select / })).toHaveCount(0)
    const sameOrder = page.getByText(`Order ID: ${orderId}`, { exact: true })
    await expect(sameOrder).toBeVisible()
    await r.expectedMet('/guest/plans shows the same order instead of the plan list',
      [page.getByRole('heading', { name: 'Your workspace is taking shape', exact: true }), sameOrder], 'TC-WF01-F06-plans-shows-order')
    await r.passed(F06)
  })
})
