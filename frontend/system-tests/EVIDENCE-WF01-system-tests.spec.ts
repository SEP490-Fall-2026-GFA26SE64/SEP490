import path from 'node:path'
import { readFileSync } from 'node:fs'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import { confirmPayment, fixture, mutate, record, registrationSession, text, type Account } from './subscriptionHelpers'
import {
  DEV_PASSWORD, emailCode, enrollAuthenticator, fillAccount, fillOrganization, fixtureCode, identity, PASSWORD, purchaseStarter, requireWf01Stack,
  restartApi, signInWorkspace, sql, subscription, uiCode, uniqueEmail, verifyEmail, WF01_STACK, type UiOwner,
} from './wf01Stack'

/*
 * System-test evidence for WF-01 Organization Onboarding: TC-WF01-ST01 – ST16 of
 * documents/testing/report_5/Hoang/System-Test, recorded as ONE video with one section per test case.
 * Runs on the isolated subscription-test stack (wf01Stack.ts). Pre-conditions that are not part of a test case
 * (fixture registrants, the development employee's target role) are prepared outside the recorded browser.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const RAW = path.resolve('test-results', 'evidence-wf01', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)
const LD = 'ld@workspace.dev.invalid'
const EMPLOYEE = 'employee@workspace.dev.invalid'

const c = (id: string, title: string, preconditions: string[], expected: string[]): EvidenceCase => ({ id, title, preconditions, expected })
const ST01 = c('TC-WF01-ST01', 'Guest registers an organization, verifies email and enrolls MFA',
  ['Application is running.', 'No registration exists for the email.'],
  ['"Verify your email" is shown after "Create account".', 'After the emailed code and the TOTP code, 10 recovery codes are shown once.',
    '"Registration complete" is shown; there is no workspace access yet (no "Enter workspace").'])
const ST02 = c('TC-WF01-ST02', 'Guest resumes the same registration after an API restart',
  ['The registration of ST01 is complete and signed in.'],
  ['After the API restarts and the page reloads, "Registration complete" is shown again.', 'The saved registration (id, stage and fields) is exactly the same; no duplicate account.'])
const ST03 = c('TC-WF01-ST03', 'Guest compares the plans and selects one',
  ['The registration of ST01 is complete.', 'Subscription plans are configured.'],
  ['"Choose a plan for your team" lists one card per configured plan with price, months and seats.', '"Confirm purchase terms" shows the Starter terms of the selected version.'])
const ST04 = c('TC-WF01-ST04', 'Guest changes the selected plan before paying',
  ['The registration of ST01 is complete and has no payment order.'],
  ['After selecting Starter, closing and selecting Growth, the dialog shows only the Growth terms.', 'The created order uses the Growth plan.'])
const ST05 = c('TC-WF01-ST05', 'Guest creates a payment order and is sent to checkout',
  ['A completed registration without a payment order (fixture registrant) is signed in.'],
  ['The browser is redirected to /guest/checkout?order=<orderId> with Payment details for Starter.', 'The "Open payOS checkout" link is shown; the order belongs to this owner.'])
const ST06 = c('TC-WF01-ST06', 'Forged success redirect does not activate; an unpaid order can be replaced once',
  ['The pending order of ST05 exists.'],
  ['A forged success URL still shows "Not activated" and no "Enter workspace".', 'A forged payOS webhook is rejected (HTTP 400).',
    'After reconciliation the order is "Unpaid — retry eligible" and exactly one fresh replacement order is created.'])
const ST07 = c('TC-WF01-ST07', 'Administrator enters the provisioned workspace at its slug',
  ['The replacement order of ST06 is pending.'],
  ['After the verified payment "Enter workspace" is shown.', 'The workspace opens under /workspace/<slug>/ and every in-app link stays inside it.'])
const ST08 = c('TC-WF01-ST08', 'An expired email proof or expired session does not grant workspace access',
  ['A new registration is waiting for email verification.'],
  ['An expired email code shows an actionable "expired" error; the stage stays VERIFY_EMAIL.',
    'After the session expires, "Resume your registration" asks the user to sign in again; no workspace access.'])
const ST09 = c('TC-WF01-ST09', 'Guest imports an organization structure and one workspace is provisioned with it',
  ['Application is running.', 'No registration exists for the email.'],
  ['The structure preview (catalog graph) is shown after the template workbook is uploaded.', 'The registration request carries the organization structure (2 departments).',
    'After payment the workspace is READY and opens under its own slug.'])
const ST10 = c('TC-WF01-ST10', 'Provisioning recovers after an API restart without duplicate grants',
  ['A completed registration (fixture registrant) with a pending Starter order.'],
  ['After the API restart "Enter workspace" is shown; replaying the signed webhook returns HTTP 200.', 'Exactly one paid period exists (payment history = 1).'])
const ST11 = c('TC-WF01-ST11', 'Platform Administrator schedules a subscription plan change',
  ['A Platform Administrator is signed in.'],
  ['"Schedule change" keeps the current version and shows a "Scheduled change" with its effective date.', 'Cancelling removes the scheduled change; the current version is unchanged.'])
const ST12 = c('TC-WF01-ST12', 'Platform Administrator suspends a workspace',
  ['The workspace of ST09 is active.'],
  ['The suspended Organization Administrator sees "Suspended" and "Renew subscription" is disabled.',
    'Protected APIs return HTTP 403 while the billing summary stays readable (HTTP 200).'])
const ST13 = c('TC-WF01-ST13', 'Organization Administrator buys additional Employee seats',
  ['The workspace of ST07 has an active subscription.'],
  ['The quote for 2 seats is shown with the days charged.', 'After payment "Additional seats 2" is shown in Current period seats.'])
const ST14 = c('TC-WF01-ST14', 'Organization Administrator renews the subscription',
  ['The workspace of ST10 has an active subscription.'],
  ['After payment "Scheduled subscription period" is shown; "Renew subscription" becomes disabled.', 'Payment history contains 2 orders and the current period end is unchanged.'])
const ST15 = c('TC-WF01-ST15', 'L&D Manager filters employees and opens a development profile',
  ['L&D Manager development account; the development employee has chosen a target role.'],
  ['The employee list shows only the organization employees; an unmatched search shows "No employees match these filters".',
    'The employee profile shows the competency, skill gap, pathway, assessment and achievement tabs.'])
const ST16 = c('TC-WF01-ST16', 'An Employee cannot open the L&D development report',
  ['Employee development account.'],
  ['GET /api/v1/ld/development/employees returns HTTP 403 for the Employee.', 'The L&D employee page shows no report rows.'])
const CASES = [ST01, ST02, ST03, ST04, ST05, ST06, ST07, ST08, ST09, ST10, ST11, ST12, ST13, ST14, ST15, ST16]
const TOTAL = CASES.length

test.describe.configure({ mode: 'serial' })

test.describe('WF-01 system tests (TC-WF01-ST01 – ST16)', () => {
  let r: EvidenceRecorder
  let page: Page
  let browserRef: Browser
  const owner: UiOwner = { email: uniqueEmail('st01'), secret: '' }
  let ownerB: Account, orderB = '', orgB = ''
  let ownerC: UiOwner, orgC = ''
  let ownerD: Account, orgD = ''
  let platform: Account

  const signOut = async () => { await page.context().clearCookies(); await page.goto('/') }

  test.beforeAll(async ({ browser, baseURL }) => {
    requireWf01Stack(baseURL)
    // Isolated report stack only: clear registration throttling buckets left by earlier evidence runs.
    await sql('DELETE FROM platform.registration_rate_limit')
    browserRef = browser
    r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
    page = r.page
    await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
    await page.goto('/guest/register')
    await r.intro('WF-01 Organization Onboarding — System tests', CASES)
  })

  test.afterAll(async () => {
    await r?.finish(path.join(EVIDENCE, 'videos', 'TC-WF01-system-tests.webm'))
  })

  test('TC-WF01-ST01 Guest registers, verifies email and enrolls MFA', async () => {
    test.setTimeout(240_000)
    await r.section(1, TOTAL, ST01, [`Organization: WF01 System Test Org · Owner ${owner.email}`, 'Password: 12+ characters'])
    await r.step('Open /guest/register and enter the organization name')
    await fillOrganization(page, 'WF01 System Test Org')
    await r.step('Continue to account, enter the administrator details and accept the terms')
    await fillAccount(page, owner.email)
    await r.step('Click "Create account"')
    await page.getByRole('button', { name: 'Create account' }).click()
    const verify = page.getByRole('heading', { name: 'Verify your email', exact: true })
    await expect(verify).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('"Verify your email" is shown after "Create account"', [verify], 'TC-WF01-ST01-verify-email')
    await r.step('Enter the 6-digit code received by email and click "Verify email"')
    await verifyEmail(page, page.request, owner.email)
    await r.step('Set up the authenticator and confirm the current TOTP code')
    owner.secret = await enrollAuthenticator(page)
    const codes = page.locator('[data-sensitive] li')
    await expect(codes).toHaveCount(10)
    await r.expectedMet('10 recovery codes are shown once', [page.getByRole('heading', { name: 'Save your recovery codes' })], 'TC-WF01-ST01-recovery-codes')
    await r.step('Click "I have saved my recovery codes"')
    await page.getByRole('button', { name: 'I have saved my recovery codes' }).click()
    const complete = page.getByRole('heading', { name: 'Registration complete', exact: true })
    await expect(complete).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enter workspace' })).toHaveCount(0)
    await r.expectedMet('"Registration complete"; no "Enter workspace" — no workspace access yet', [complete], 'TC-WF01-ST01-registration-complete')
    await r.passed(ST01)
  })

  test('TC-WF01-ST02 Resume the same registration after an API restart', async () => {
    test.setTimeout(300_000)
    await r.section(2, TOTAL, ST02, [`Registration of ${owner.email} (stage COMPLETE)`, 'Interruption: docker restart of the API container'])
    await r.step('Read the saved registration (GET /api/v1/registration/current)')
    const before = record(await (await page.request.get('/api/v1/registration/current')).json())
    expect(before.stage).toBe('COMPLETE')
    await r.step('Restart the API container and wait until it is healthy again')
    await restartApi(page.request)
    await r.step('Reload the page')
    await page.reload()
    const complete = page.getByRole('heading', { name: 'Registration complete', exact: true })
    await expect(complete).toBeVisible({ timeout: 30_000 })
    await r.recaption()
    const after = record(await (await page.request.get('/api/v1/registration/current')).json())
    expect(after).toEqual(before)
    const accounts = await sql(`SELECT count(*) FROM platform.account WHERE normalized_identifier = '${owner.email}'`)
    expect(accounts.stdout).toMatch(/\b1\b/)
    await r.expectedMet(`Same registration ${text(after.registrationId).slice(0, 8)}… with identical fields; 1 account`, [complete], 'TC-WF01-ST02-resumed')
    await r.passed(ST02)
  })

  test('TC-WF01-ST03 Compare the plans and select one', async () => {
    await r.section(3, TOTAL, ST03, ['Registration of ST01', 'Plan: Starter'])
    const plans = await (await page.request.get('/api/v1/registration/subscription/plans')).json() as unknown[]
    await r.step('Click "Continue to subscription plans"')
    await page.getByRole('link', { name: 'Continue to subscription plans', exact: true }).click()
    const heading = page.getByRole('heading', { name: 'Choose a plan for your team', exact: true })
    await expect(heading).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('button', { name: /^Select / })).toHaveCount(plans.length, { timeout: 20_000 })
    await r.expectedMet(`${plans.length} plan cards with price, months and seats`, [page.getByRole('region', { name: 'Subscription plans' })], 'TC-WF01-ST03-plans')
    await r.step('Click "Select Starter" and review the purchase terms')
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirm purchase terms' })
    await expect(dialog.getByText('Starter', { exact: true })).toBeVisible()
    await r.expectedMet('"Confirm purchase terms" shows the Starter terms', [dialog.locator('div.rounded-xl').first()], 'TC-WF01-ST03-terms')
    await dialog.getByRole('button', { name: 'Close dialog' }).click()
    await r.passed(ST03)
  })

  test('TC-WF01-ST04 Change the selected plan before paying', async () => {
    await r.section(4, TOTAL, ST04, ['Select Starter → close → select Growth', 'Action: Create payment order'])
    await r.step('Click "Select Starter", then close the dialog')
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Confirm purchase terms' })
    await expect(dialog.getByText('Starter', { exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Close dialog' }).click()
    await expect(dialog).toBeHidden()
    await r.step('Click "Select Growth"')
    await page.getByRole('button', { name: 'Select Growth', exact: true }).click()
    await expect(dialog.getByText('Growth', { exact: true })).toBeVisible()
    await expect(dialog.getByText('Starter', { exact: true })).toHaveCount(0)
    await r.expectedMet('Only the Growth terms are shown', [dialog.locator('div.rounded-xl').first()], 'TC-WF01-ST04-growth-terms')
    await r.step('Click "Create payment order"')
    await dialog.getByRole('button', { name: 'Create payment order', exact: true }).click()
    await expect(page).toHaveURL(/\/guest\/checkout\?order=[0-9a-f-]{36}$/, { timeout: 20_000 })
    const receipt = page.locator('div.min-w-0.overflow-hidden').filter({ hasText: 'Payment details' })
    await expect(receipt.getByRole('heading', { name: 'Growth', exact: true })).toBeVisible({ timeout: 30_000 })
    await r.expectedMet('The order uses the Growth plan', [receipt.getByRole('heading', { name: 'Growth', exact: true })], 'TC-WF01-ST04-growth-order')
    await r.passed(ST04)
  })

  test('TC-WF01-ST05 Create a payment order and open checkout', async () => {
    await r.section(5, TOTAL, ST05, ['Fixture registrant (registration complete, no order)', 'Plan: Starter'])
    await signOut()
    ownerB = await fixture(page.request)
    await registrationSession(page, ownerB)
    await r.step('Open /guest/plans and click "Select Starter"')
    await page.goto('/guest/plans')
    await r.recaption()
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await r.step('Click "Create payment order"')
    await page.getByRole('dialog', { name: 'Confirm purchase terms' }).getByRole('button', { name: 'Create payment order', exact: true }).click()
    await expect(page).toHaveURL(/\/guest\/checkout\?order=[0-9a-f-]{36}$/, { timeout: 20_000 })
    orderB = new URL(page.url()).searchParams.get('order') ?? ''
    const link = page.getByRole('link', { name: 'Open payOS checkout' })
    await expect(link).toBeVisible({ timeout: 30_000 })
    const current = record(await (await page.request.get('/api/v1/registration/subscription/current')).json())
    expect(record(current.order).orderId).toBe(orderB)
    await r.expectedMet(`Checkout for order ${orderB.slice(0, 8)}… with "Open payOS checkout"`, [page.getByText('Payment details', { exact: true }), link], 'TC-WF01-ST05-checkout')
    await r.passed(ST05)
  })

  test('TC-WF01-ST06 Forged redirect does not activate; one replacement after unpaid', async () => {
    test.setTimeout(180_000)
    await r.section(6, TOTAL, ST06, [`Order ${orderB.slice(0, 8)}… (PENDING)`, 'Forged URL: ?status=PAID&success=true', 'Forged webhook signature: 64 × "0"'])
    await r.step('Open the checkout page with a forged success redirect')
    await page.goto(`/guest/checkout?order=${orderB}&status=PAID&success=true`)
    await r.recaption()
    const notActivated = page.getByText('Not activated', { exact: true })
    await expect(notActivated).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('button', { name: 'Enter workspace' })).toHaveCount(0)
    await r.expectedMet('"Not activated"; no "Enter workspace"', [notActivated], 'TC-WF01-ST06-forged-redirect')
    await r.step('Send a forged payOS webhook with an invalid signature')
    const forged = await page.request.post('/api/v1/payments/payos/webhook', { data: {
      data: { orderCode: 1, amount: 4900000, currency: 'VND', paymentLinkId: 'forged' }, signature: '0'.repeat(64) } })
    expect(forged.status()).toBe(400)
    await r.step('The provider reports the order expired; click "Check payment status"')
    expect((await page.request.post(`/api/v1/__subscription-test/expire/${orderB}`)).ok()).toBeTruthy()
    await page.reload()
    await r.recaption()
    const unpaid = page.getByText('Unpaid — retry eligible', { exact: true })
    const check = page.getByRole('button', { name: 'Check payment status', exact: true })
    await expect.poll(async () => {
      if (await unpaid.isVisible()) return true
      if (await check.isVisible()) await check.click()
      return unpaid.isVisible()
    }, { timeout: 60_000, intervals: [3000] }).toBe(true)
    await r.expectedMet('Order reconciled as "Unpaid — retry eligible"; "Choose a plan to try again" is offered',
      [unpaid, page.getByText('Choose a plan to try again', { exact: true })], 'TC-WF01-ST06-unpaid')
    await r.step('Create one replacement order for Starter')
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await page.getByRole('dialog', { name: 'Confirm purchase terms' }).getByRole('button', { name: 'Create payment order', exact: true }).click()
    let current: Record<string, unknown> = {}
    await expect.poll(async () => {
      current = record(await (await page.request.get('/api/v1/registration/subscription/current')).json())
      return text(record(current.order).orderId)
    }, { timeout: 20_000 }).not.toBe(orderB)
    const replacement = text(record(current.order).orderId)
    const second = await mutate(page.request, '/api/v1/registration/subscription/orders', {
      planId: record(current.order).planId, expectedVersionId: record(current.order).planVersionId,
      idempotencyKey: crypto.randomUUID(), replacesOrderId: orderB })
    expect(second.status()).toBe(409)
    orderB = replacement
    await page.goto(`/guest/checkout?order=${replacement}`)
    await r.recaption()
    await expect(page.getByText(`Order ID: ${replacement}`, { exact: true })).toBeVisible({ timeout: 20_000 })
    await r.expectedMet(`Forged webhook HTTP 400; one replacement order ${replacement.slice(0, 8)}…; a second replacement is refused (409)`,
      [page.getByText(`Order ID: ${replacement}`, { exact: true })], 'TC-WF01-ST06-replacement')
    await r.passed(ST06)
  })

  test('TC-WF01-ST07 Enter the provisioned workspace at its slug', async () => {
    test.setTimeout(180_000)
    await r.section(7, TOTAL, ST07, [`Replacement order ${orderB.slice(0, 8)}…`, 'Payment confirmed by the signed payOS webhook (test provider)'])
    await r.step('payOS confirms the payment (signed webhook)')
    await confirmPayment(page, orderB)
    const enter = page.getByRole('button', { name: 'Enter workspace' })
    await expect(enter).toBeVisible({ timeout: 90_000 })
    await r.expectedMet('"Enter workspace" is shown after the verified payment', [enter], 'TC-WF01-ST07-ready')
    await r.step('Click "Enter workspace" and check the navigation links')
    await enter.click()
    await expect(page).toHaveURL(/\/workspace\/[a-z0-9-]+\/admin\/subscription$/, { timeout: 30_000 })
    await r.recaption()
    const who = await identity(page)
    const slug = text(who.workspaceSlug)
    orgB = text(who.organizationId)
    await expect(page.getByText('Current subscription period', { exact: true })).toBeVisible({ timeout: 30_000 })
    const links = await page.locator('a[href^="/"]').evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href') ?? ''))
    expect(links.length).toBeGreaterThan(0)
    expect(links.filter(href => href !== `/workspace/${slug}` && !href.startsWith(`/workspace/${slug}/`))).toEqual([])
    await r.expectedMet(`Workspace /workspace/${slug}/…; all ${links.length} links stay inside it`,
      [page.getByText('Current subscription period', { exact: true })], 'TC-WF01-ST07-workspace')
    await r.passed(ST07)
  })

  test('TC-WF01-ST08 Expired email proof and expired session', async () => {
    test.setTimeout(180_000)
    const email = uniqueEmail('st08')
    await r.section(8, TOTAL, ST08, [`New registration ${email}`, 'Email code older than its expiry', 'Session idle > 10 minutes'])
    await signOut()
    await r.step('Register a new organization and reach "Verify your email"')
    await fillOrganization(page, 'WF01 Expiry Org')
    await fillAccount(page, email)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible({ timeout: 20_000 })
    const code = await emailCode(page.request, email)
    await r.step('The emailed code expires (expires_at moved to the past)')
    expect((await sql(`UPDATE platform.registration_email_verification SET expires_at = now() - interval '1 second'
      WHERE account_id = (SELECT account_id FROM platform.account WHERE normalized_identifier = '${email}')`)).stdout).toContain('UPDATE 1')
    await r.step('Enter the expired code and click "Verify email"')
    await page.getByLabel('Email verification code', { exact: false }).fill(code)
    await page.getByRole('button', { name: 'Verify email', exact: true }).click()
    const alert = page.getByRole('alert')
    await expect(alert).toContainText(/expired/i)
    expect(record(await (await page.request.get('/api/v1/registration/current')).json()).stage).toBe('VERIFY_EMAIL')
    await r.expectedMet('Actionable "expired" error; stage stays VERIFY_EMAIL', [alert], 'TC-WF01-ST08-expired-code')
    await r.step('The session expires (idle > 10 minutes); click "Verify email" again')
    const now = Date.now()
    expect((await sql(`UPDATE platform.registration_session SET last_access_time = ${now - 601_000}, expiry_time = ${now - 1000}
      WHERE principal_name = (SELECT account_id::text FROM platform.account WHERE normalized_identifier = '${email}')`)).stdout).toContain('UPDATE 1')
    await page.getByRole('button', { name: 'Verify email', exact: true }).click()
    const resume = page.getByRole('heading', { name: 'Resume your registration', exact: true })
    await expect(resume).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('alert')).toContainText(/sign in/i)
    expect((await page.request.get('/api/v1/workspace-auth/current')).status()).toBe(401)
    await r.expectedMet('"Resume your registration" asks to sign in again; no workspace session', [resume, page.getByRole('alert')], 'TC-WF01-ST08-expired-session')
    await r.passed(ST08)
  })

  test('TC-WF01-ST09 Import an organization structure and provision one workspace', async () => {
    test.setTimeout(300_000)
    ownerC = { email: uniqueEmail('st09'), secret: '' }
    await r.section(9, TOTAL, ST09, [`Organization: WF01 Structure Org · ${ownerC.email}`, 'Workbook: downloadable template (2 departments)', 'Plan: Starter'])
    await signOut()
    await r.step('Open /guest/register, enter the organization and click "Import structure"')
    await fillOrganization(page, 'WF01 Structure Org')
    await page.getByRole('button', { name: 'Import structure', exact: true }).click()
    await r.step('Download the template and upload it as the organization structure')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download template', exact: true }).click()
    const buffer = readFileSync(await (await download).path())
    await page.getByTestId('org-structure-file').setInputFiles({ name: 'organization-structure.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer })
    const graph = page.getByTestId('catalog-graph')
    await expect(graph).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('The structure preview is shown', [graph], 'TC-WF01-ST09-structure-preview')
    await r.step('Click "Apply structure", enter the account details and create the account')
    await page.getByRole('button', { name: 'Apply structure', exact: true }).click()
    await fillAccount(page, ownerC.email)
    const registered = page.waitForResponse(response => response.url().endsWith('/api/v1/registration') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Create account', exact: true }).click()
    const registration = await registered
    expect(registration.status()).toBe(201)
    expect(JSON.parse(registration.request().postData() ?? '{}').organizationStructure.departments).toHaveLength(2)
    await expect(page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible({ timeout: 20_000 })
    await r.step('Verify the email, enroll the authenticator and save the recovery codes')
    await verifyEmail(page, page.request, ownerC.email)
    ownerC.secret = await enrollAuthenticator(page)
    await page.getByRole('button', { name: 'I have saved my recovery codes' }).click()
    await r.step('Select Starter, create the payment order; payOS confirms the payment')
    const order = await purchaseStarter(page)
    await confirmPayment(page, order)
    const enter = page.getByRole('button', { name: 'Enter workspace' })
    await expect(enter).toBeVisible({ timeout: 120_000 })
    await r.step('Wait for READY and click "Enter workspace"')
    await enter.click()
    await expect(page).toHaveURL(/\/workspace\/[a-z0-9-]+\/admin\/subscription$/, { timeout: 30_000 })
    await r.recaption()
    const who = await identity(page)
    orgC = text(who.organizationId)
    await expect(page.getByText('Current subscription period', { exact: true })).toBeVisible({ timeout: 30_000 })
    await r.expectedMet(`Structure sent with 2 departments; workspace READY at /workspace/${text(who.workspaceSlug)}/`,
      [page.getByText('Current subscription period', { exact: true })], 'TC-WF01-ST09-workspace')
    await r.passed(ST09)
  })

  test('TC-WF01-ST10 Provisioning recovers after an API restart', async () => {
    test.setTimeout(360_000)
    await r.section(10, TOTAL, ST10, ['Fixture registrant with a pending Starter order', 'Interruption: docker restart of the API container after the payment'])
    await signOut()
    ownerD = await fixture(page.request)
    await registrationSession(page, ownerD)
    await r.step('Select Starter and create the payment order')
    const order = await purchaseStarter(page)
    await r.recaption()
    await r.step('payOS confirms the payment (signed webhook)')
    const signed = await confirmPayment(page, order)
    await r.step('Restart the API container and wait until it is healthy again')
    await restartApi(page.request)
    await r.step('Reload the checkout page and replay the same signed webhook')
    await page.reload()
    await r.recaption()
    const enter = page.getByRole('button', { name: 'Enter workspace' })
    await expect(enter).toBeVisible({ timeout: 90_000 })
    expect((await page.request.post('/api/v1/payments/payos/webhook', { data: signed })).status()).toBe(200)
    await r.expectedMet('"Enter workspace" after the restart; webhook replay HTTP 200', [enter], 'TC-WF01-ST10-recovered')
    await r.step('Enter the workspace and read the payment history')
    await enter.click()
    await expect(page.getByText('Current subscription period', { exact: true })).toBeVisible({ timeout: 30_000 })
    await r.recaption()
    orgD = text((await identity(page)).organizationId)
    const summary = await subscription(page, orgD)
    expect(Array.isArray(summary.paymentHistory) && summary.paymentHistory.length).toBe(1)
    await r.expectedMet('Exactly one paid period (payment history = 1)', [page.getByText('Current subscription period', { exact: true })], 'TC-WF01-ST10-one-period')
    await r.passed(ST10)
  })

  test('TC-WF01-ST11 Platform Administrator schedules a plan change', async () => {
    test.setTimeout(180_000)
    await r.section(11, TOTAL, ST11, ['Platform Administrator (fixture)', 'Plan: Starter · new description'])
    await signOut()
    platform = await fixture(page.request, true)
    await r.step('Sign in as Platform Administrator and open Platform › Subscription plans')
    await signInWorkspace(page, platform.email, platform.password, fixtureCode(platform))
    await page.goto('/platform-admin/subscriptions')
    await expect(page.getByRole('heading', { name: 'Subscription plans', exact: true })).toBeVisible({ timeout: 30_000 })
    await r.recaption()
    const starterPlan = async () => {
      const plans = (await (await page.request.get('/api/v1/platform/subscription-plans')).json() as unknown[]).map(record)
      return plans.find(plan => record(plan.terms).name === 'Starter') ?? plans[0]
    }
    let starter = await starterPlan()
    const name = text(record(starter.terms).name)
    if (starter.scheduled) {
      // A previous interrupted run may have left a scheduled change; cancel it so this run starts clean.
      await page.getByRole('button', { name: `Cancel scheduled change for ${name}`, exact: true }).click()
      await expect(page.getByRole('status', { name: 'Scheduled change' })).toHaveCount(0, { timeout: 20_000 })
      starter = await starterPlan()
    }
    await r.step(`Click "Edit ${name}", change the description and click "Schedule change"`)
    await page.getByRole('button', { name: `Edit ${name}`, exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit subscription plan' })
    await dialog.getByLabel('Description', { exact: true }).fill('WF-01 system test scheduled description')
    await dialog.getByRole('button', { name: 'Schedule change' }).click()
    await expect(dialog).toBeHidden({ timeout: 20_000 })
    const scheduled = page.getByRole('status', { name: 'Scheduled change' })
    await expect(scheduled).toBeVisible({ timeout: 20_000 })
    const after = await starterPlan()
    expect(after.revision).toBe(starter.revision)
    expect(record(after.terms)).toEqual(record(starter.terms))
    expect(record(after.scheduled).revision).toBe(Number(starter.revision) + 1)
    expect(record(record(after.scheduled).terms).description).toBe('WF-01 system test scheduled description')
    await r.expectedMet(`Version ${String(starter.revision)} stays current; scheduled change (version ${Number(starter.revision) + 1}) shows its effective date`, [scheduled], 'TC-WF01-ST11-scheduled')
    await r.step('Click "Cancel scheduled change"')
    await page.getByRole('button', { name: `Cancel scheduled change for ${name}`, exact: true }).click()
    await expect(scheduled).toHaveCount(0, { timeout: 20_000 })
    const cancelled = await starterPlan()
    expect(cancelled.scheduled ?? null).toBeNull()
    expect(record(cancelled.terms)).toEqual(record(starter.terms))
    await r.expectedMet('The scheduled change is removed; the current plan terms are unchanged',
      [page.getByRole('button', { name: `Edit ${name}`, exact: true })], 'TC-WF01-ST11-cancelled')
    await r.passed(ST11)
  })

  test('TC-WF01-ST12 Platform Administrator suspends a workspace', async () => {
    test.setTimeout(180_000)
    await r.section(12, TOTAL, ST12, [`Workspace of ST09 (${orgC.slice(0, 8)}…)`, 'Action: suspended = true, then restored'])
    await r.step('Open Workspace administration and suspend the workspace of ST09')
    await page.goto('/platform-admin/organizations')
    await expect(page.getByRole('heading', { name: 'Workspace administration', exact: true })).toBeVisible({ timeout: 30_000 })
    await r.recaption()
    expect((await mutate(page.request, `/api/v1/platform/workspaces/${orgC}/suspension`, { suspended: true }, 'PUT')).ok()).toBeTruthy()
    const platformCookies = await page.context().cookies()
    await r.step('Sign in as the Organization Administrator of ST09 and open Subscription')
    await signOut()
    await signInWorkspace(page, ownerC.email, PASSWORD, uiCode(ownerC))
    const slug = text((await identity(page)).workspaceSlug)
    await page.goto(`/workspace/${slug}/admin/subscription`)
    await r.recaption()
    const suspended = page.getByText('Suspended', { exact: true })
    await expect(suspended).toBeVisible({ timeout: 30_000 })
    const renew = page.getByRole('button', { name: 'Renew subscription', exact: true })
    await expect(renew).toBeDisabled()
    expect((await page.request.get(`/api/v1/organizations/${orgC}/target-roles`)).status()).toBe(403)
    expect((await page.request.get('/api/v1/subscription/access')).status()).toBe(403)
    expect((await page.request.get(`/api/v1/organizations/${orgC}/subscription`)).status()).toBe(200)
    await r.expectedMet('"Suspended"; renewal disabled; protected APIs 403; billing summary 200', [suspended, renew], 'TC-WF01-ST12-suspended')
    await r.step('The Platform Administrator restores the workspace')
    const side: BrowserContext = await browserRef.newContext({ baseURL: WF01_STACK })
    await side.addCookies(platformCookies)
    expect((await mutate(side.request, `/api/v1/platform/workspaces/${orgC}/suspension`, { suspended: false }, 'PUT')).ok()).toBeTruthy()
    await side.close()
    await page.reload()
    await expect(renew).toBeEnabled({ timeout: 30_000 })
    await r.passed(ST12)
  })

  test('TC-WF01-ST13 Organization Administrator buys additional Employee seats', async () => {
    test.setTimeout(240_000)
    await r.section(13, TOTAL, ST13, [`Organization Administrator of ST07 (${ownerB.email})`, 'Additional seats: 2'])
    await signOut()
    await r.step('Sign in as the Organization Administrator and open Subscription')
    await signInWorkspace(page, ownerB.email, ownerB.password, fixtureCode(ownerB))
    const slug = text((await identity(page)).workspaceSlug)
    await page.goto(`/workspace/${slug}/admin/subscription`)
    await r.recaption()
    await r.step('Click "Buy extra seats", enter 2 and click "Calculate price"')
    await page.getByRole('button', { name: 'Buy extra seats' }).click()
    const dialog = page.getByRole('dialog', { name: 'Buy extra Employee seats' })
    await dialog.getByRole('spinbutton').fill('2')
    await dialog.getByRole('button', { name: 'Calculate price' }).click()
    const quote = dialog.getByTestId('seat-addon-quote')
    await expect(quote).toBeVisible({ timeout: 20_000 })
    await expect(dialog.getByTestId('seat-addon-rate')).toContainText('Days charged')
    await r.expectedMet('Quote for 2 seats with the days charged', [quote], 'TC-WF01-ST13-quote')
    await r.step('Click "Create payment order"; payOS confirms the payment')
    await dialog.getByRole('button', { name: 'Create payment order' }).click()
    await expect(page).toHaveURL(/\/admin\/subscription\/payment-result\?order=/, { timeout: 30_000 })
    await r.recaption()
    const order = new URL(page.url()).searchParams.get('order') ?? ''
    await confirmPayment(page, order)
    await expect.poll(async () => record((await subscription(page, orgB)).current).addonSeats, { timeout: 30_000 }).toBe(2)
    await page.goto(`/workspace/${slug}/admin/subscription`)
    await r.recaption()
    const figures = page.getByLabel('Current period seats')
    await expect(figures).toContainText('Additional seats2', { timeout: 30_000 })
    await r.expectedMet('"Additional seats 2" in Current period seats', [figures], 'TC-WF01-ST13-seats-applied')
    await r.passed(ST13)
  })

  test('TC-WF01-ST14 Organization Administrator renews the subscription', async () => {
    test.setTimeout(240_000)
    await r.section(14, TOTAL, ST14, [`Organization Administrator of ST10 (${ownerD.email})`, 'Renewal plan: Starter'])
    await signOut()
    await r.step('Sign in as the Organization Administrator and open Subscription')
    await signInWorkspace(page, ownerD.email, ownerD.password, fixtureCode(ownerD))
    const slug = text((await identity(page)).workspaceSlug)
    await page.goto(`/workspace/${slug}/admin/subscription`)
    await r.recaption()
    const before = await subscription(page, orgD)
    await r.step('Click "Renew subscription", select Starter and create the payment order')
    await page.getByRole('button', { name: 'Renew subscription', exact: true }).click()
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Create payment order' }).click()
    await expect(page.getByRole('link', { name: 'Open payOS checkout' })).toBeVisible({ timeout: 30_000 })
    await r.recaption()
    const current = record(await (await page.request.get(`/api/v1/organizations/${orgD}/subscription/current-order`)).json())
    await r.step('payOS confirms the payment; reload the subscription page')
    await confirmPayment(page, text(record(current.order).orderId))
    const scheduled = page.getByText('Scheduled subscription period', { exact: true })
    await expect(scheduled).toBeVisible({ timeout: 30_000 })
    await page.reload()
    await r.recaption()
    const renew = page.getByRole('button', { name: 'Renew subscription', exact: true })
    await expect(renew).toBeDisabled({ timeout: 30_000 })
    const after = await subscription(page, orgD)
    expect(record(after.current).endsAt).toBe(record(before.current).endsAt)
    expect(record(after.scheduled).startsAt).toBe(record(before.current).endsAt)
    expect(Array.isArray(after.paymentHistory) && after.paymentHistory.length).toBe(2)
    await r.expectedMet('"Scheduled subscription period"; renewal disabled; 2 payments; current end unchanged', [scheduled, renew], 'TC-WF01-ST14-renewed')
    await r.passed(ST14)
  })

  test('TC-WF01-ST15 L&D Manager filters employees and opens a development profile', async () => {
    test.setTimeout(240_000)
    await r.section(15, TOTAL, ST15, [`L&D Manager: ${LD}`, 'Search: "no-such-employee-zz", then reset', `Employee profile: ${EMPLOYEE}`])
    await signOut()
    await r.step('Sign in as L&D Manager and open Employees')
    await signInWorkspace(page, LD, DEV_PASSWORD)
    const report = await (await page.request.get('/api/v1/ld/development/employees')).json() as { employees: { accountId: string, fullName: string, email: string }[] }
    expect(report.employees.length).toBeGreaterThan(0)
    await page.goto('/ld-manager/employees')
    await r.recaption()
    const rows = page.getByTestId('ld-employee-row')
    await expect(rows).toHaveCount(Math.min(10, report.employees.length), { timeout: 45_000 })
    await r.step('Search for an unknown name, then reset the filters')
    await page.getByRole('textbox', { name: 'Search employees' }).fill('no-such-employee-zz')
    const empty = page.getByText('No employees match these filters')
    await expect(empty).toBeVisible()
    await r.expectedMet('"No employees match these filters" for an unmatched search', [empty], 'TC-WF01-ST15-filtered')
    await page.getByRole('button', { name: 'Reset filters' }).first().click()
    await expect(rows).toHaveCount(Math.min(10, report.employees.length))
    await r.step('Open the employee development profile and its tabs')
    const chosen = report.employees.find(item => item.email === EMPLOYEE) ?? report.employees[0]
    await rows.filter({ hasText: chosen.fullName }).first().click()
    const heading = page.getByRole('heading', { name: chosen.fullName, level: 1 })
    await expect(heading).toBeVisible({ timeout: 30_000 })
    for (const tab of ['Skill gaps', 'Learning pathway', 'Assessment outcomes', 'Achievements']) {
      await page.getByRole('tab', { name: new RegExp(tab) }).click()
      await expect(page.getByRole('tabpanel')).toBeVisible()
      await page.waitForTimeout(600)
    }
    await r.expectedMet(`Profile of ${chosen.fullName} with competency, gap, pathway, assessment and achievement tabs`,
      [heading, page.getByRole('tablist')], 'TC-WF01-ST15-profile')
    await r.passed(ST15)
  })

  test('TC-WF01-ST16 An Employee cannot open the L&D development report', async () => {
    test.setTimeout(180_000)
    await r.section(16, TOTAL, ST16, [`Employee: ${EMPLOYEE}`, 'URL: /ld-manager/employees · GET /api/v1/ld/development/employees'])
    await signOut()
    await r.step('Sign in as Employee')
    await signInWorkspace(page, EMPLOYEE, DEV_PASSWORD)
    await r.step('Request the L&D development report and open the L&D employee page')
    const denied = await page.request.get('/api/v1/ld/development/employees')
    expect(denied.status()).toBe(403)
    await page.goto('/ld-manager/employees')
    await r.recaption()
    await page.waitForLoadState('networkidle')
    await expect(page.getByTestId('ld-employee-row')).toHaveCount(0)
    await r.expectedMet(`Report API HTTP ${denied.status()}; no report rows shown (${new URL(page.url()).pathname})`, [page.locator('body')], 'TC-WF01-ST16-denied')
    await r.passed(ST16)
  })
})
