import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import { confirmPayment, record, text } from './subscriptionHelpers'
import { enrollAuthenticator, fillAccount, fillOrganization, identity, requireWf01Stack, sql, uniqueEmail, verifyEmail } from './wf01Stack'

/*
 * End-to-end evidence for WF-01 Organization Onboarding (TC-WF01-E2E01 of documents/testing/report_5/Hoang/E2E-WF-Test):
 * one uninterrupted guest journey from registration to the provisioned workspace on the isolated subscription-test stack.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const RAW = path.resolve('test-results', 'evidence-wf01', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)

const E2E01: EvidenceCase = {
  id: 'TC-WF01-E2E01',
  title: 'Guest onboards an organization from registration to the provisioned workspace',
  preconditions: ['Application is running with payOS (test provider), email verification and MFA enabled.', 'No registration exists for the email.'],
  expected: [
    'Registration, email verification and MFA enrollment complete without workspace access.',
    'A Starter payment order is created; a forged success redirect does not activate it.',
    'After the verified payOS payment the workspace becomes READY and opens under /workspace/<slug>/.',
    'The administrator lands in the workspace with an active subscription period.',
  ],
}

test('TC-WF01-E2E01 Guest onboards an organization end to end', async ({ browser, baseURL }) => {
  test.setTimeout(300_000)
  requireWf01Stack(baseURL)
  // Isolated report stack only: clear registration throttling buckets left by earlier evidence runs.
  await sql('DELETE FROM platform.registration_rate_limit')
  const email = uniqueEmail('e2e01')
  const r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
  const page = r.page
  try {
    await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
    await page.goto('/guest/register')
    await r.intro('WF-01 Organization Onboarding — End-to-end workflow', [E2E01])
    await r.section(1, 1, E2E01, ['Organization: WF01 E2E Org', `Administrator: ${email}`, 'Plan: Starter'])

    await r.step('1. Register the organization and the administrator account')
    await fillOrganization(page, 'WF01 E2E Org')
    await fillAccount(page, email, 'WF01 E2E Owner')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible({ timeout: 20_000 })

    await r.step('2. Verify the email with the 6-digit code from the inbox')
    await verifyEmail(page, page.request, email)

    await r.step('3. Enroll the authenticator and save the recovery codes')
    await enrollAuthenticator(page)
    await page.getByRole('button', { name: 'I have saved my recovery codes' }).click()
    const complete = page.getByRole('heading', { name: 'Registration complete', exact: true })
    await expect(complete).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enter workspace' })).toHaveCount(0)
    await r.expectedMet('Registration complete; no workspace access yet', [complete], 'TC-WF01-E2E01-registered')

    await r.step('4. Choose Starter and create the payment order')
    await page.getByRole('link', { name: 'Continue to subscription plans', exact: true }).click()
    await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
    await page.getByRole('dialog', { name: 'Confirm purchase terms' }).getByRole('button', { name: 'Create payment order', exact: true }).click()
    await expect(page).toHaveURL(/\/guest\/checkout\?order=[0-9a-f-]{36}$/, { timeout: 20_000 })
    const order = new URL(page.url()).searchParams.get('order') ?? ''
    const link = page.getByRole('link', { name: 'Open payOS checkout' })
    await expect(link).toBeVisible({ timeout: 30_000 })
    await r.expectedMet(`Starter order ${order.slice(0, 8)}… with "Open payOS checkout"`, [page.getByText('Payment details', { exact: true }), link], 'TC-WF01-E2E01-order')

    await r.step('5. A forged success redirect does not activate; payOS then confirms the payment')
    await page.goto(`/guest/checkout?order=${order}&status=PAID&success=true`)
    await r.recaption()
    const notActivated = page.getByText('Not activated', { exact: true })
    await expect(notActivated).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('button', { name: 'Enter workspace' })).toHaveCount(0)
    await r.expectedMet('Forged redirect: "Not activated"', [notActivated], 'TC-WF01-E2E01-forged-redirect')
    await confirmPayment(page, order)
    const enter = page.getByRole('button', { name: 'Enter workspace' })
    await expect(enter).toBeVisible({ timeout: 120_000 })
    await r.expectedMet('Verified payment; workspace READY — "Enter workspace"', [enter], 'TC-WF01-E2E01-ready')

    await r.step('6. Enter the workspace')
    await enter.click()
    await expect(page).toHaveURL(/\/workspace\/[a-z0-9-]+\/admin\/subscription$/, { timeout: 30_000 })
    await r.recaption()
    const who = await identity(page)
    const slug = text(who.workspaceSlug)
    const period = page.getByText('Current subscription period', { exact: true })
    await expect(period).toBeVisible({ timeout: 30_000 })
    const summary = record(await (await page.request.get(`/api/v1/organizations/${text(who.organizationId)}/subscription`)).json())
    expect(summary.current).toBeTruthy()
    await r.expectedMet(`Workspace /workspace/${slug}/ with an active subscription period`, [period], 'TC-WF01-E2E01-workspace')
    await r.passed(E2E01)
  } finally {
    await r.finish(path.join(EVIDENCE, 'videos', 'TC-WF01-E2E01.webm'))
  }
})
