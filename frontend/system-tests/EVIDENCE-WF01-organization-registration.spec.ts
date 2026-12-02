import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import {
  ADMIN_EMAIL as EMAIL, ADMIN_PASSWORD as PASSWORD, INBOX, VERIFY_SUBJECT as SUBJECT, archiveAccount, freshTotpWindow,
  requireStack, totp, verificationMail, type Mail,
} from './evidenceSetup'

/*
 * Evidence video for the Organization Registration feature: TC-WF01-F01, F02 and F03 of
 * documents/testing/report_5/TC-WF01/TC-WF01-organization-registration.md, recorded as one video with one section per TC.
 * Run only against the isolated registration-test stack; see documents/testing/report_5/README.md.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const RAW = path.resolve('test-results', 'evidence-wf01', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)

const F01: EvidenceCase = {
  id: 'TC-WF01-F01',
  title: 'Guest registers a new organization and its System Administrator account',
  preconditions: ['Application and mail server are running.', 'Browser has no active registration session.',
    `${EMAIL} is not already registered.`],
  expected: [`The "Verify your email" page is displayed for ${EMAIL}.`,
    `${EMAIL} receives the email "${SUBJECT}" with a six-digit verification code.`],
}
const F02: EvidenceCase = {
  id: 'TC-WF01-F02',
  title: 'Administrator verifies the login email with the emailed code',
  preconditions: ['Application and mail server are running.', `A registration for ${EMAIL} exists; its email is not yet verified.`,
    'The administrator is signed in to it and the browser is on "Verify your email".', 'The code is used within 10 minutes.'],
  expected: ['The email is verified without error.', 'The "Set up your authenticator" page is displayed.'],
}
const F03: EvidenceCase = {
  id: 'TC-WF01-F03',
  title: 'Administrator enrolls MFA (authenticator app) and completes the registration',
  preconditions: [`A registration for ${EMAIL} (Acme Learning) exists; email verified, no authenticator enrolled.`,
    'The administrator is signed in and the browser is on "Set up your authenticator".',
    'An authenticator app with a synchronized clock (simulated by computing the TOTP code).'],
  expected: ['10 recovery codes are displayed after confirming the authenticator.',
    'The "Registration complete" page shows the entered organization and administrator details.',
    'The subscription plans page (/guest/plans) is opened.'],
}
const CASES = [F01, F02, F03]

test.describe.configure({ mode: 'serial' })

test.describe('Organization Registration (TC-WF01-F01 – F03)', () => {
  let r: EvidenceRecorder
  let mail: Mail
  let started = 0

  test.beforeAll(async ({ browser, baseURL }) => {
    requireStack(baseURL)
    await archiveAccount(EMAIL)
    started = Date.now()
    r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
    await r.page.goto('/guest/register')
    await expect(r.page.getByRole('heading', { name: /set up your business/ })).toBeVisible({ timeout: 30_000 })
    await r.intro('Organization Registration', CASES)
  })

  test.afterAll(async () => {
    await r?.finish(path.join(EVIDENCE, 'videos', 'TC-WF01-organization-registration.webm'))
  })

  test('TC-WF01-F01 Register organization and System Administrator account', async ({ request }) => {
    const page = r.page
    await r.section(1, 3, F01, ['Business name: Acme Learning · Country: Vietnam · Industry: Financial technology',
      'Workspace address: (empty, generated automatically)', `Full name: QA Admin · Login email: ${EMAIL}`,
      'Phone number: +84 901 234 567 · Password / Confirm Password: Str0ngPassphrase!'])

    await r.step('Open the Register page (/guest/register)')
    await expect(page).toHaveURL(/\/guest\/register$/)
    await r.step('Business details → Business name: "Acme Learning"')
    await page.locator('#registration-organizationName').pressSequentially('Acme Learning', { delay: 40 })
    await r.step('Select Country: "Vietnam"')
    await page.getByRole('combobox', { name: 'Country', exact: true }).click()
    await page.getByRole('textbox', { name: 'Search countries' }).fill('Vietnam')
    await page.getByRole('option', { name: 'Vietnam', exact: true }).click()
    await r.step('Select Industry: "Financial technology"')
    await page.getByRole('combobox', { name: 'Industry', exact: true }).click()
    await page.getByRole('option', { name: 'Financial technology', exact: true }).click()
    await r.step('Leave Workspace address empty (generated automatically)')
    await expect(page.locator('#registration-subdomain')).toHaveValue('')
    await r.step('Click "Continue to account"')
    await page.getByRole('button', { name: 'Continue to account', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Create your administrator account', exact: true })).toBeVisible()
    await r.step('System Administrator account → Full name: "QA Admin"')
    await page.locator('#registration-adminName').pressSequentially('QA Admin', { delay: 40 })
    await r.step(`Login email: "${EMAIL}"`)
    await page.locator('#registration-adminEmail').pressSequentially(EMAIL, { delay: 30 })
    await r.step('Phone number: "+84 901 234 567"')
    await page.locator('#registration-adminPhone').pressSequentially('+84 901 234 567', { delay: 30 })
    await r.step('Password and Confirm Password: "Str0ngPassphrase!"')
    await page.locator('#registration-password').fill(PASSWORD)
    await page.locator('#registration-confirmation').fill(PASSWORD)
    await r.step('Tick "I agree to the Terms of Use and Privacy Policy"')
    await page.locator('#registration-policiesAccepted').check()
    await r.step('Click "Create account"')
    await page.getByRole('button', { name: 'Create account', exact: true }).click()

    const verifyHeading = page.getByRole('heading', { name: 'Verify your email', exact: true })
    await expect(verifyHeading).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('#registration-error')).toHaveCount(0)
    await expect(page.getByText(EMAIL, { exact: true }).first()).toBeVisible()
    await r.expectedMet(`"Verify your email" page is displayed for ${EMAIL}`,
      [verifyHeading, page.getByText(EMAIL, { exact: true })], 'TC-WF01-F01-verify-email-page')

    mail = await verificationMail(request, EMAIL, started)
    expect(mail.subject).toBe(SUBJECT)
    await r.step(`Check the mailbox of ${EMAIL} (Mailpit test inbox)`)
    await page.goto(`${INBOX}/view/${mail.id}`)
    await r.recaption()
    const code = page.frameLocator('iframe').first().getByText(new RegExp(mail.code.split('').join('\\s*'))).last()
    await expect(code).toBeVisible({ timeout: 15_000 })
    await r.expectedMet(`Email "${SUBJECT}" received with six-digit code ${mail.code}`,
      [page.getByText(SUBJECT).first(), code], 'TC-WF01-F01-verification-email')
    await r.passed(F01)
  })

  test('TC-WF01-F02 Verify the login email with the emailed code', async () => {
    const page = r.page
    await page.goto('/guest/register')
    const verifyHeading = page.getByRole('heading', { name: 'Verify your email', exact: true })
    await expect(verifyHeading).toBeVisible()
    await r.section(2, 3, F02, [`Registration: ${EMAIL} (email not verified)`, 'Email verification code: the code from the newest email'])

    await r.step('On "Verify your email", wait until the status shows the email has been sent')
    const sent = page.getByText('Your verification email has been sent. Check your inbox and spam folder.')
    await expect(sent).toBeVisible({ timeout: 30_000 })
    await r.highlight([sent])
    await page.waitForTimeout(1500)
    await r.step(`Open the mailbox of ${EMAIL} and open the newest verification email`)
    await page.goto(`${INBOX}/view/${mail.id}`)
    await r.recaption()
    const code = page.frameLocator('iframe').first().getByText(new RegExp(mail.code.split('').join('\\s*'))).last()
    await expect(code).toBeVisible({ timeout: 15_000 })
    await r.step(`Copy the six-digit verification code: ${mail.code}`)
    await r.highlight([code])
    await page.waitForTimeout(2000)
    await r.step('Back in the app, fill "Email verification code" with the copied code')
    await page.goto('/guest/register')
    await expect(verifyHeading).toBeVisible()
    await page.locator('#registration-proof').pressSequentially(mail.code, { delay: 120 })
    await r.step('Click "Verify email"')
    await page.getByRole('button', { name: 'Verify email', exact: true }).click()

    const mfaHeading = page.getByRole('heading', { name: 'Set up your authenticator', exact: true })
    await expect(mfaHeading).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('#registration-error')).toHaveCount(0)
    await r.expectedMet('Email verified without error; "Set up your authenticator" page is displayed',
      [mfaHeading], 'TC-WF01-F02-set-up-authenticator-page')
    await r.passed(F02)
  })

  test('TC-WF01-F03 Enroll MFA and complete the registration', async () => {
    const page = r.page
    const mfaHeading = page.getByRole('heading', { name: 'Set up your authenticator', exact: true })
    await expect(mfaHeading).toBeVisible()
    await r.section(3, 3, F03, [`Registration: ${EMAIL} · Acme Learning · QA Admin`,
      'Authenticator code: current six-digit TOTP code for the manual setup key (key and codes are blurred)'])

    await r.step('Click "Set up authenticator"')
    await page.getByRole('button', { name: 'Set up authenticator', exact: true }).click()
    const setup = page.locator('div[data-sensitive]')
    await expect(setup).toBeVisible()
    await r.step('Scan the QR code, or enter the Manual setup key in the authenticator app')
    const secret = await page.locator('[data-sensitive] code').innerText()
    await r.highlight([page.locator('div[data-sensitive] svg')])
    await page.waitForTimeout(1500)
    await freshTotpWindow()
    await r.step('Fill "Authenticator code" with the current six-digit code from the app')
    await page.locator('#registration-proof').pressSequentially(totp(secret), { delay: 120 })
    await r.step('Click "Confirm authenticator"')
    await page.getByRole('button', { name: 'Confirm authenticator', exact: true }).click()

    const codesHeading = page.getByRole('heading', { name: 'Save your recovery codes', exact: true })
    await expect(codesHeading).toBeVisible({ timeout: 15_000 })
    const codes = await page.locator('ol[data-sensitive] li').allTextContents()
    expect(codes).toHaveLength(10)
    expect(new Set(codes).size).toBe(10)
    await r.expectedMet('10 recovery codes are displayed (blurred for privacy)',
      [codesHeading, page.locator('ol[data-sensitive]')], 'TC-WF01-F03-recovery-codes')

    await r.step('Save the codes and click "I have saved my recovery codes"')
    await page.getByRole('button', { name: 'I have saved my recovery codes', exact: true }).click()
    const completeHeading = page.getByRole('heading', { name: 'Registration complete', exact: true })
    await expect(completeHeading).toBeVisible()
    const summary = page.locator('main dl')
    for (const value of ['Acme Learning', 'QA Admin', EMAIL, 'Vietnam', 'Financial technology']) {
      await expect(summary.getByText(value, { exact: true })).toBeVisible()
    }
    await expect(summary).toContainText(/\/workspace\/acme-learning/)
    await r.expectedMet('"Registration complete" shows Acme Learning, QA Admin, the login email, Vietnam and Financial technology',
      [completeHeading, summary], 'TC-WF01-F03-registration-complete')

    await r.step('Click "Continue to subscription plans"')
    await page.getByRole('link', { name: 'Continue to subscription plans', exact: true }).click()
    await expect(page).toHaveURL(/\/guest\/plans$/)
    const plansHeading = page.getByRole('heading', { level: 1 })
    await expect(plansHeading).toBeVisible()
    await r.recaption()
    await r.expectedMet('Subscription plans page /guest/plans is opened', [plansHeading], 'TC-WF01-F03-subscription-plans')
    await r.passed(F03)
  })
})
