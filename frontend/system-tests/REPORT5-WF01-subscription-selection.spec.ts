import { expect, test, type Page } from '@playwright/test'
import { mark, recordedCase } from './support/report5'
import {
  createOrder, mutate, PLANS, registrant, registrationSession, sql, startDatabase, stopDatabase, type Registrant,
} from './support/report5Onboarding'

/*
 * Report 5 evidence for TC-WF01-F04 (view plans), F05 (select plan) and F06 (create payment order).
 * Each test is one UTCID of documents/testing/report_5/TC-WF01/TC-WF01-subscription-selection.md.
 * Runs on the isolated subscription-test stack; see documents/testing/report_5/README.md.
 */

const STARTER_VERSION = '4d29074d-2d30-4747-9c83-9bf4b37197c0'
const plansRegion = (page: Page) => page.getByRole('region', { name: 'Subscription plans' })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Confirm purchase terms' })
const orders = async (account: Registrant) => Number(await sql(`SELECT count(*) FROM platform.payment_order WHERE created_by='${account.accountId}'`))

async function signedIn(page: Page) {
  await page.context().clearCookies()
  const account = await registrant(page.request)
  await registrationSession(page, account)
  return account
}

async function openPlans(page: Page) {
  await page.goto('/guest/plans')
  await expect(page.getByRole('button', { name: 'Select Starter', exact: true })).toBeVisible({ timeout: 60_000 })
}

// Publishes a new Starter version (5.900 VND) on the isolated test database, as a Platform Administrator edit would.
async function changeStarterPlan() {
  await sql(`WITH next AS (
      INSERT INTO platform.subscription_plan_version(version_id, plan_id, revision, name, description, price_vnd, currency,
        duration_months, employee_seats, created_at, creation_source)
      SELECT gen_random_uuid(), plan_id, (SELECT max(revision) + 1 FROM platform.subscription_plan_version WHERE plan_id = v.plan_id),
        name, description, 5900, currency, duration_months, employee_seats, now(), 'SYSTEM'
      FROM platform.subscription_plan_version v WHERE version_id = '${STARTER_VERSION}' RETURNING version_id, plan_id)
    UPDATE platform.subscription_plan p SET current_version_id = next.version_id FROM next WHERE p.plan_id = next.plan_id`)
}

async function restoreStarterPlan() {
  await sql(`UPDATE platform.subscription_plan SET current_version_id = '${STARTER_VERSION}' WHERE plan_id = '${PLANS.starter.id}'`)
}

test.describe('TC-WF01-F04 View available plans', () => {
  const r = recordedCase('TC-WF01-F04')
  const tc = 'TC-WF01-F04'
  const signInMessage = 'Sign in to view your saved registration and payment.'

  test('UTCID01 [N] Three plan cards', async () => {
    await signedIn(r.page)
    await r.intro({ tc, id: 'UTCID01', type: 'N', title: 'Three plan cards',
      input: 'Registration complete; 3 plans configured; open /guest/plans',
      expected: '3 plan cards with name, total price (VND), "Total for 1 month", description, employee accounts, duration and Select button' })
    await openPlans(r.page)
    await expect(r.page.getByRole('heading', { name: 'Choose a plan for your team' })).toBeVisible()
    const region = plansRegion(r.page)
    for (const plan of Object.values(PLANS)) {
      const card = region.locator('.grid > *').filter({ has: r.page.getByRole('button', { name: `Select ${plan.name}`, exact: true }) })
      await expect(card).toContainText(plan.name)
      await expect(card).toContainText(`${plan.price} VND`)
      await expect(card).toContainText('Total for 1 month')
      await expect(card).toContainText(`up to ${plan.seats} Employee seats`)
      await expect(card).toContainText(`${plan.seats} employee accounts`)
    }
    await expect(region.locator('.grid > *')).toHaveCount(3)
    await r.prove('3 plan cards: Starter 4.900, Growth 12.250, Enterprise 24.500 VND with terms and Select buttons', [region.locator('.grid')])
  })

  test('UTCID02 [N] Order already exists', async () => {
    const account = await signedIn(r.page)
    await r.intro({ tc, id: 'UTCID02', type: 'N', title: 'Order already exists',
      input: 'Registration complete; a Starter payment order already exists; open /guest/plans',
      expected: 'The existing order status is displayed instead of the plan cards' })
    await createOrder(r.page)
    await r.page.goto('/guest/plans')
    const heading = r.page.getByRole('heading', { name: 'Your workspace is taking shape' })
    await expect(heading).toBeVisible({ timeout: 30_000 })
    await expect(r.page.getByText('Complete your payment', { exact: true })).toBeVisible()
    await expect(plansRegion(r.page)).toHaveCount(0)
    expect(await orders(account)).toBe(1)
    await r.prove('Existing order status displayed ("Your workspace is taking shape", "Complete your payment")',
      [heading, r.page.getByText('Complete your payment', { exact: true })])
  })

  test('UTCID03 [A] Registration incomplete (MFA not enrolled)', async () => {
    await r.page.context().clearCookies()
    const account = await registrant(r.page.request)
    await r.intro({ tc, id: 'UTCID03', type: 'A', title: 'Registration incomplete (MFA not enrolled)',
      input: 'Signed in with a registration whose authenticator is not enrolled; open /guest/plans',
      expected: `"${signInMessage}" with the Resume registration link` })
    // Turns the fixture into an unfinished registration: no authenticator enrolled yet.
    await sql(`UPDATE platform.organization_registration SET state='MFA_PENDING', completed_at=NULL WHERE registration_id='${account.registrationId}';
      DELETE FROM platform.account_totp WHERE account_id='${account.accountId}'`)
    expect((await mutate(r.page.request, '/api/v1/registration/sign-in', { email: account.email, password: account.password })).ok()).toBeTruthy()
    await r.page.goto('/guest/plans')
    const message = r.page.getByText(signInMessage)
    await expect(message).toBeVisible({ timeout: 30_000 })
    const link = r.page.getByRole('main').getByRole('link', { name: 'Resume registration' })
    await expect(link).toBeVisible()
    await r.prove(`"${signInMessage}" and Resume registration link`, [message, link])
  })

  test('UTCID04 [B] No plans configured', async () => {
    await signedIn(r.page)
    const message = 'No plans are available. Contact the platform administrator.'
    await r.intro({ tc, id: 'UTCID04', type: 'B', title: 'No plans configured',
      input: 'Registration complete; the plan list is empty (plans response intercepted with [])',
      expected: `Empty plan list; "${message}"` })
    await r.page.route('**/api/v1/registration/subscription/plans', route => route.fulfill({ json: [] }))
    try {
      await r.page.goto('/guest/plans')
      const text = r.page.getByText(message)
      await expect(text).toBeVisible({ timeout: 30_000 })
      await expect(r.page.getByRole('button', { name: /^Select / })).toHaveCount(0)
      await r.prove(`Empty plan list; "${message}"`, [text])
    } finally {
      await r.page.unroute('**/api/v1/registration/subscription/plans')
    }
  })

  test('UTCID05 [A] Database unavailable', async () => {
    await signedIn(r.page)
    const message = 'Service is temporarily unavailable. Please retry in a few moments.'
    await r.intro({ tc, id: 'UTCID05', type: 'A', title: 'Database unavailable',
      input: 'Registration complete; the test database is stopped; open /guest/plans',
      expected: `Error alert: "${message}" (SERVICE_UNAVAILABLE)` })
    await stopDatabase()
    try {
      await r.caption(' — database stopped')
      await r.page.goto('/guest/plans')
      const alert = r.page.getByRole('alert').filter({ hasText: 'Unable to complete this operation' })
      await expect(alert).toBeVisible({ timeout: 90_000 })
      await expect(alert).toContainText(message)
      await r.prove(`Error alert "${message}"`, [alert])
    } finally {
      await startDatabase()
    }
  })

  test('UTCID06 [A] Browser offline', async () => {
    await signedIn(r.page)
    const message = 'Unable to connect to the server. Please check your connection and try again.'
    await r.intro({ tc, id: 'UTCID06', type: 'A', title: 'Browser offline',
      input: 'Registration complete; the browser cannot reach the server (requests aborted); open /guest/plans',
      expected: `Error alert: "${message}"` })
    await openPlans(r.page)
    await r.page.route('**/api/**', route => route.abort('internetdisconnected'))
    try {
      await r.caption(' — connection lost')
      await r.page.reload()
      const alert = r.page.getByRole('alert').filter({ hasText: 'Unable to complete this operation' })
      await expect(alert).toContainText(message, { timeout: 30_000 })
      await r.prove(`Error alert "${message}"`, [alert])
    } finally {
      await r.page.unroute('**/api/**')
    }
  })

  test('UTCID07 [B] Signed out', async () => {
    await r.page.context().clearCookies()
    await r.intro({ tc, id: 'UTCID07', type: 'B', title: 'Signed out',
      input: 'No registration session; open /guest/plans',
      expected: `"${signInMessage}" with the Resume registration link` })
    await r.page.goto('/guest/plans')
    const message = r.page.getByText(signInMessage)
    await expect(message).toBeVisible({ timeout: 30_000 })
    const link = r.page.getByRole('main').getByRole('link', { name: 'Resume registration' })
    await expect(link).toBeVisible()
    await r.prove(`"${signInMessage}" and Resume registration link`, [message, link])
  })
})

test.describe('TC-WF01-F05 Select plan', () => {
  const r = recordedCase('TC-WF01-F05')
  const tc = 'TC-WF01-F05'
  let account: Registrant

  async function select(plan: keyof typeof PLANS) {
    await r.page.getByRole('button', { name: `Select ${PLANS[plan].name}`, exact: true }).click()
    await expect(dialog(r.page)).toBeVisible()
  }

  async function expectTerms(plan: keyof typeof PLANS) {
    const p = PLANS[plan]
    await expect(dialog(r.page)).toContainText(p.name)
    await expect(dialog(r.page)).toContainText(`1 month · ${p.seats} employee accounts`)
    await expect(dialog(r.page)).toContainText(`${p.price} VND`)
    await expect(dialog(r.page).getByRole('button', { name: 'Create payment order' })).toBeVisible()
  }

  async function closed() {
    await expect(dialog(r.page)).toHaveCount(0)
    expect(await orders(account)).toBe(0)
    await expect(r.page).toHaveURL(/\/guest\/plans$/)
  }

  async function ready() {
    if (!account) {
      account = await signedIn(r.page)
      await openPlans(r.page)
    }
    if (await dialog(r.page).count()) await r.page.keyboard.press('Escape')
  }

  for (const [id, plan] of [['UTCID01', 'starter'], ['UTCID02', 'growth'], ['UTCID03', 'enterprise']] as const) {
    test(`${id} [N] Select ${PLANS[plan].name}`, async () => {
      await ready()
      const p = PLANS[plan]
      await r.intro({ tc, id, type: 'N', title: `Select ${p.name}`, input: `Click "Select ${p.name}"`,
        expected: `Confirm purchase terms shows ${p.name}, 1 month, ${p.seats} employee accounts, ${p.price} VND` })
      await select(plan)
      await expectTerms(plan)
      expect(await orders(account)).toBe(0)
      await r.prove(`Dialog shows ${p.name} · 1 month · ${p.seats} employee accounts · ${p.price} VND; no order created`, [dialog(r.page)])
    })
  }

  test('UTCID04 [B] Select then close with X', async () => {
    await ready()
    await r.intro({ tc, id: 'UTCID04', type: 'B', title: 'Select then close with X',
      input: 'Click "Select Starter", then the dialog close (X) button', expected: 'Dialog closed; no payment order created' })
    await select('starter')
    await r.pause(1000)
    await dialog(r.page).getByRole('button', { name: 'Close dialog' }).click()
    await closed()
    await r.prove('Dialog closed; plan cards shown; no payment order created', [plansRegion(r.page)])
  })

  test('UTCID05 [B] Select then press Esc', async () => {
    await ready()
    await r.intro({ tc, id: 'UTCID05', type: 'B', title: 'Select then press Esc',
      input: 'Click "Select Starter", then press Esc', expected: 'Dialog closed; no payment order created' })
    await select('starter')
    await r.pause(1000)
    await r.page.keyboard.press('Escape')
    await closed()
    await r.prove('Dialog closed; plan cards shown; no payment order created', [plansRegion(r.page)])
  })

  test('UTCID06 [B] Starter, close, then Growth', async () => {
    await ready()
    await r.intro({ tc, id: 'UTCID06', type: 'B', title: 'Starter → X → Growth',
      input: 'Click "Select Starter", close with X, then click "Select Growth"', expected: 'Dialog shows the Growth terms' })
    await select('starter')
    await r.pause(1000)
    await dialog(r.page).getByRole('button', { name: 'Close dialog' }).click()
    await expect(dialog(r.page)).toHaveCount(0)
    await select('growth')
    await expectTerms('growth')
    await expect(dialog(r.page)).not.toContainText('Starter')
    await r.prove('Dialog shows Growth · 1 month · 50 employee accounts · 12.250 VND', [dialog(r.page)])
  })
})

test.describe('TC-WF01-F06 Create payment order', () => {
  const r = recordedCase('TC-WF01-F06')
  const tc = 'TC-WF01-F06'

  async function starterDialog() {
    const account = await signedIn(r.page)
    await openPlans(r.page)
    await r.page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await expect(dialog(r.page)).toBeVisible()
    return account
  }

  async function checkout(account: Registrant, verdict: string) {
    await expect(r.page).toHaveURL(/\/guest\/checkout\?order=[0-9a-f-]{36}$/, { timeout: 30_000 })
    const heading = r.page.getByRole('heading', { name: 'Your workspace is taking shape' })
    await expect(heading).toBeVisible({ timeout: 30_000 })
    expect(await orders(account)).toBe(1)
    await r.prove(verdict, [heading, r.page.getByText('Complete your payment', { exact: true })])
  }

  async function dialogError(message: string) {
    const alert = dialog(r.page).getByRole('alert')
    await expect(alert).toBeVisible({ timeout: 90_000 })
    await expect(alert).toContainText(message)
    return alert
  }

  test('UTCID01 [N] Create payment order', async () => {
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID01', type: 'N', title: 'Create payment order', input: 'Starter dialog open; click "Create payment order"',
      expected: '1 order created; redirect to /guest/checkout?order=<orderId>' })
    await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
    await checkout(account, '1 order created; redirected to /guest/checkout ("Your workspace is taking shape")')
  })

  test('UTCID02 [B] Double-click Create payment order', async () => {
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID02', type: 'B', title: 'Double-click Create payment order',
      input: 'Starter dialog open; double-click "Create payment order"', expected: 'Only 1 order created; redirect to /guest/checkout' })
    await dialog(r.page).getByRole('button', { name: 'Create payment order' }).dblclick()
    await checkout(account, 'Only 1 order created for the double-click; redirected to /guest/checkout')
  })

  test('UTCID03 [A] Plan changed after page load', async () => {
    const message = 'Plan terms changed. Review and confirm the latest version.'
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID03', type: 'A', title: 'Plan changed after page load',
      input: 'Starter dialog open; the Platform Administrator publishes new Starter terms; click "Create payment order"',
      expected: `Error in the dialog: "${message}"; no order (CONFLICT)` })
    await changeStarterPlan()
    try {
      await r.caption(' — Starter terms changed to 5.900 VND')
      await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
      const alert = await dialogError(message)
      expect(await orders(account)).toBe(0)
      await r.prove(`Error "${message}"; no order created`, [alert])
    } finally {
      await restoreStarterPlan()
    }
  })

  test('UTCID04 [A] Order created in another tab', async () => {
    const message = 'Reconcile the existing order before starting another payment.'
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID04', type: 'A', title: 'Order created in another tab',
      input: 'Starter dialog open; an order is created for this registration in another tab; click "Create payment order"',
      expected: `Error in the dialog: "${message}"; no new order (CONFLICT)` })
    await createOrder(r.page)
    await r.caption(' — order created in another tab')
    await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
    const alert = await dialogError(message)
    expect(await orders(account)).toBe(1)
    await r.prove(`Error "${message}"; still only the other tab's order`, [alert])
  })

  test('UTCID05 [A] Database unavailable', async () => {
    const message = 'Subscription storage is unavailable. Retry later.'
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID05', type: 'A', title: 'Database unavailable',
      input: 'Starter dialog open; the test database is stopped; click "Create payment order"',
      expected: `Error in the dialog: "${message}"; no order (SERVICE_UNAVAILABLE)` })
    await stopDatabase()
    let failure: unknown
    try {
      await r.caption(' — database stopped')
      await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
      const alert = await dialogError(message)
      await r.prove(`Error "${message}"`, [alert])
    } catch (error) {
      failure = error
    } finally {
      await startDatabase()
    }
    expect(await orders(account)).toBe(0)
    if (failure) throw failure
  })

  test('UTCID06 [N] Try again with the latest terms', async () => {
    const account = await starterDialog()
    await r.intro({ tc, id: 'UTCID06', type: 'N', title: 'Try again with the latest terms',
      input: 'Plan changed after page load → "Try again" → "Select Starter" → "Create payment order"',
      expected: '1 order with the latest Starter terms (5.900 VND); redirect to /guest/checkout' })
    await changeStarterPlan()
    try {
      await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
      await dialogError('Plan terms changed. Review and confirm the latest version.')
      await r.pause(1500)
      await dialog(r.page).getByRole('button', { name: 'Try again' }).click()
      await expect(dialog(r.page)).toHaveCount(0)
      const starterCard = plansRegion(r.page).locator('.grid > *').filter({ hasText: 'Starter' })
      await expect(starterCard).toContainText('5.900 VND', { timeout: 30_000 })
      await mark(starterCard)
      await r.pause(1500)
      await r.page.getByRole('button', { name: 'Select Starter', exact: true }).click()
      await expect(dialog(r.page)).toContainText('5.900 VND')
      await r.pause(1500)
      await dialog(r.page).getByRole('button', { name: 'Create payment order' }).click()
      await expect(r.page).toHaveURL(/\/guest\/checkout\?order=/, { timeout: 30_000 })
      expect(await sql(`SELECT price_vnd FROM platform.payment_order WHERE created_by='${account.accountId}'`)).toBe('5900')
      await checkout(account, '1 order with the latest Starter terms (5.900 VND); redirected to /guest/checkout')
    } finally {
      await restoreStarterPlan()
    }
  })
})
