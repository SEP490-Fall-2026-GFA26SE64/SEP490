import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { totp as base32Totp, freshTotpWindow } from './evidenceSetup'
import { record, SUBSCRIPTION_INBOX, text, totp as base64Totp, waitForWorkspaceEntry, type Account } from './subscriptionHelpers'

/*
 * Shared setup for the WF-01 system-test and E2E evidence videos on the isolated subscription-test stack:
 *   docker compose -p alg-report5-wf01 -f compose.dev.yml -f compose.subscription-test.yml up --build -d
 * Web 8092, Mailpit 8029. The stack runs the fake payOS provider and the __subscription-test fixtures.
 */

export const WF01_STACK = 'http://127.0.0.1:8092'
export const API_CONTAINER = process.env.WF01_API_CONTAINER ?? 'alg-report5-wf01-api-1'
export const POSTGRES_CONTAINER = process.env.WF01_POSTGRES_CONTAINER ?? 'alg-report5-wf01-postgres-1'
export const PASSWORD = 'Wf01 system test password!'
export const DEV_PASSWORD = process.env.WORKSPACE_DEVELOPMENT_PASSWORD ?? 'Workspace-Development-490!'

export function requireWf01Stack(baseURL: string | undefined) {
  if (baseURL !== WF01_STACK) throw new Error(`Use the isolated WF-01 subscription-test stack (${WF01_STACK}).`)
}

export const uniqueEmail = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8)}@example.test`

export function sql(statement: string) {
  return promisify(execFile)('docker', ['exec', POSTGRES_CONTAINER, 'psql', '-X', '-v', 'ON_ERROR_STOP=1',
    '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph', '-c', statement], { timeout: 15_000 })
}

export async function restartApi(request: APIRequestContext) {
  await promisify(execFile)('docker', ['restart', API_CONTAINER], { timeout: 90_000 })
  await expect.poll(async () => {
    try { return (await request.get('/api/v1/system/status', { timeout: 3000, failOnStatusCode: false })).status() }
    catch { return 0 }
  }, { timeout: 180_000, intervals: [2000] }).toBe(200)
}

export async function emailCode(request: APIRequestContext, email: string): Promise<string> {
  let code = ''
  await expect.poll(async () => {
    const list = record(await (await request.get(`${SUBSCRIPTION_INBOX}/api/v1/messages?limit=100`)).json())
    if (!Array.isArray(list.messages)) return false
    const found = list.messages.map(record).find(message => Array.isArray(message.To)
      && message.To.some(to => record(to).Address === email))
    if (!found) return false
    const body = record(await (await request.get(`${SUBSCRIPTION_INBOX}/api/v1/message/${text(found.ID)}`)).json())
    code = text(body.Text).match(/Your verification code is: ([0-9]{6})/)?.[1] ?? ''
    return code.length === 6
  }, { timeout: 60_000, message: `Mailpit receives the verification email for ${email}` }).toBe(true)
  return code
}

export async function fillOrganization(page: Page, organization: string) {
  await page.goto('/guest/register')
  await page.getByLabel('Business name', { exact: false }).fill(organization)
}

export async function fillAccount(page: Page, email: string, owner = 'WF01 Test Owner') {
  await page.getByRole('button', { name: 'Continue to account', exact: true }).click()
  await page.getByLabel('Full name', { exact: false }).fill(owner)
  await page.getByLabel('Login email', { exact: false }).fill(email)
  await page.getByLabel('Phone number', { exact: false }).fill('+84 901 234 567')
  await page.getByRole('checkbox', { name: /I agree/ }).check()
  await page.getByLabel('Password', { exact: false }).first().fill(PASSWORD)
  await page.getByLabel('Confirm Password', { exact: false }).fill(PASSWORD)
}

export async function verifyEmail(page: Page, request: APIRequestContext, email: string) {
  await page.getByLabel('Email verification code', { exact: false }).fill(await emailCode(request, email))
  await page.getByRole('button', { name: 'Verify email', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Set up your authenticator', exact: true })).toBeVisible({ timeout: 20_000 })
}

export async function enrollAuthenticator(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'Set up authenticator', exact: true }).click()
  const secret = (await page.locator('[data-sensitive] code').innerText()).replace(/\s/g, '')
  await freshTotpWindow()
  await page.getByLabel('Authenticator code', { exact: false }).fill(base32Totp(secret))
  await page.getByRole('button', { name: 'Confirm authenticator' }).click()
  await expect(page.getByRole('heading', { name: 'Save your recovery codes' })).toBeVisible({ timeout: 20_000 })
  return secret
}

export type UiOwner = { email: string, secret: string }

// Workspace sign-in through the real login page; answers the MFA challenge for fixture (base64) or UI (base32) secrets.
export async function signInWorkspace(page: Page, email: string, password: string, code?: () => string) {
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const challenge = page.getByLabel('Authenticator code', { exact: true })
  await expect.poll(async () => isWorkspace(page) || await challenge.isVisible(), { timeout: 30_000 }).toBe(true)
  if (!isWorkspace(page) && code) {
    await freshTotpWindow()
    await challenge.fill(code())
    await page.getByRole('button', { name: 'Verify', exact: true }).click()
  }
  await waitForWorkspaceEntry(page)
}
const isWorkspace = (page: Page) => /^\/(workspace\/[^/]+|platform-admin)\//.test(new URL(page.url()).pathname)
export const fixtureCode = (account: Account) => () => base64Totp(account.totpSecret)
export const uiCode = (owner: UiOwner) => () => base32Totp(owner.secret)

export async function expectTransferCheckout(page: Page, statusPath = '/api/v1/registration/subscription/current') {
  const pay = page.getByRole('tab', { name: 'Pay now', exact: true })
  await expect(pay).toBeVisible({ timeout: 30_000 })
  const response = await page.request.get(statusPath)
  expect(response.status()).toBe(200)
  const order = record(record(await response.json()).order)
  const id = text(order.orderId)
  await expect(page.getByText(`Order ID: ${id}`, { exact: true })).toBeVisible()
  await pay.click()
  const price = record(order.terms).priceVnd
  if (typeof price !== 'number' || !Number.isSafeInteger(price) || price <= 0) throw new Error('Invalid order price')
  const reference = text(record(order.instructions).transferDescription)
  expect(reference.trim()).not.toBe('')
  const panel = page.getByRole('tabpanel', { name: 'Pay now', exact: true })
  const qr = panel.getByRole('img', { name: 'VietQR payment code' })
  await expect(qr).toBeVisible()
  await expect(panel.getByText(`${price.toLocaleString('vi-VN')} VND`, { exact: true })).toBeVisible()
  await expect(panel.getByText(reference, { exact: true })).toBeVisible()
  return { id, qr }
}

export async function purchaseStarter(page: Page): Promise<string> {
  await page.goto('/guest/plans')
  await page.getByRole('button', { name: 'Select Starter', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Confirm purchase terms' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Create payment order', exact: true }).click()
  await expect(page).toHaveURL(/guest\/checkout\?order=/, { timeout: 30_000 })
  const { id } = await expectTransferCheckout(page)
  expect(id).toBe(new URL(page.url()).searchParams.get('order'))
  return id
}

export async function identity(page: Page) {
  return record(await (await page.request.get('/api/v1/workspace-auth/current')).json())
}

export async function subscription(page: Page, organizationId: string) {
  const response = await page.request.get(`/api/v1/organizations/${organizationId}/subscription`)
  expect(response.ok()).toBeTruthy()
  return record(await response.json())
}
