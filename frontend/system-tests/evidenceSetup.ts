import { createHmac } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { expect, type APIRequestContext, type Browser, type Cookie } from '@playwright/test'

/*
 * Shared setup for TC-WF01 evidence specs on the isolated registration-test stack.
 * Pre-conditions are prepared here, outside the recorded browser context, so each feature video starts from the
 * system state its test cases describe instead of depending on another video.
 */

export const STACK_URL = 'http://127.0.0.1:8089'
export const INBOX = process.env.REGISTRATION_TEST_INBOX_URL ?? 'http://127.0.0.1:8026'
export const ADMIN_EMAIL = 'hoangsusp@gmail.com'
export const ADMIN_PASSWORD = 'Str0ngPassphrase!'
export const VERIFY_SUBJECT = 'Verify your Adapt-Learn-Graph registration'
const POSTGRES = 'adapt-learn-graph-registration-test-postgres-1'

export function requireStack(baseURL: string | undefined) {
  if (baseURL !== STACK_URL) throw new Error(`Use the isolated registration-test stack (${STACK_URL}).`)
}

export function psql(sql: string) {
  return promisify(execFile)('docker', ['exec', POSTGRES, 'psql', '-X', '-v', 'ON_ERROR_STOP=1',
    '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph', '-c', sql], { timeout: 15_000 })
}

// Frees a fixed test email on the isolated test database; earlier rows are renamed, not deleted.
export async function archiveAccount(email: string) {
  await psql(`UPDATE platform.account
    SET identifier = 'archived-' || to_char(statement_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || normalized_identifier,
        normalized_identifier = 'archived-' || to_char(statement_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || normalized_identifier
    WHERE normalized_identifier = '${email}';`)
}

export type Mail = { id: string, subject: string, code: string }

// Newest verification email for the address that arrived after `since`.
export async function verificationMail(request: APIRequestContext, email: string, since: number): Promise<Mail> {
  let mail: Mail | null = null
  await expect.poll(async () => {
    const response = await request.get(`${INBOX}/api/v1/messages?limit=50`)
    if (!response.ok()) throw new Error(`Mailpit API failed (${response.status()})`)
    const list = await response.json() as { messages: { ID: string, Subject: string, Created: string, To: { Address: string }[] }[] }
    const message = list.messages.find(item => Date.parse(item.Created) >= since - 5_000
      && item.To.some(recipient => recipient.Address.toLowerCase() === email))
    if (!message) return false
    const body = await (await request.get(`${INBOX}/api/v1/message/${message.ID}`)).json() as { Text: string }
    const code = body.Text.match(/Your verification code is: ([0-9]{6})/)?.[1]
    mail = code ? { id: message.ID, subject: message.Subject, code } : null
    return mail !== null
  }, { timeout: 60_000, message: `Mailpit receives the verification email for ${email}` }).toBe(true)
  return mail as unknown as Mail
}

export function totp(secret: string, time = Date.now()): string {
  const bytes: number[] = []
  let buffer = 0
  let bits = 0
  for (const character of secret.replace(/\s/g, '')) {
    const digit = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(character)
    if (digit < 0) throw new Error('Invalid authenticator setup key')
    buffer = (buffer << 5) | digit
    bits += 5
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)))
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest()
  const offset = digest[digest.length - 1] & 15
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0')
}

// Waits until the current 30-second TOTP window has enough time left to type and submit the code.
export async function freshTotpWindow() {
  const elapsed = Date.now() % 30_000
  if (elapsed > 24_000) await new Promise(resolve => setTimeout(resolve, 30_500 - elapsed))
}

export type CompletedRegistration = { email: string, secret: string, cookies: Cookie[] }

/*
 * Pre-condition: a registration for Acme Learning with verified email, enrolled authenticator and saved recovery codes.
 * Runs the real registration UI in an unrecorded context and returns its signed-in session cookies.
 */
export async function completedRegistration(browser: Browser, request: APIRequestContext,
  email = ADMIN_EMAIL): Promise<CompletedRegistration> {
  await archiveAccount(email)
  const context = await browser.newContext({ baseURL: STACK_URL, viewport: { width: 1280, height: 800 } })
  await context.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const page = await context.newPage()
  try {
    const started = Date.now()
    await page.goto('/guest/register')
    await page.locator('#registration-organizationName').fill('Acme Learning')
    await page.getByRole('combobox', { name: 'Country', exact: true }).click()
    await page.getByRole('textbox', { name: 'Search countries' }).fill('Vietnam')
    await page.getByRole('option', { name: 'Vietnam', exact: true }).click()
    await page.getByRole('combobox', { name: 'Industry', exact: true }).click()
    await page.getByRole('option', { name: 'Financial technology', exact: true }).click()
    await page.getByRole('button', { name: 'Continue to account', exact: true }).click()
    await page.locator('#registration-adminName').fill('QA Admin')
    await page.locator('#registration-adminEmail').fill(email)
    await page.locator('#registration-adminPhone').fill('+84 901 234 567')
    await page.locator('#registration-password').fill(ADMIN_PASSWORD)
    await page.locator('#registration-confirmation').fill(ADMIN_PASSWORD)
    await page.locator('#registration-policiesAccepted').check()
    await page.getByRole('button', { name: 'Create account', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible({ timeout: 20_000 })
    const mail = await verificationMail(request, email, started)
    await page.locator('#registration-proof').fill(mail.code)
    await page.getByRole('button', { name: 'Verify email', exact: true }).click()
    await page.getByRole('button', { name: 'Set up authenticator', exact: true }).click()
    const secret = await page.locator('[data-sensitive] code').innerText()
    await freshTotpWindow()
    await page.locator('#registration-proof').fill(totp(secret))
    await page.getByRole('button', { name: 'Confirm authenticator', exact: true }).click()
    await page.getByRole('button', { name: 'I have saved my recovery codes', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Registration complete', exact: true })).toBeVisible()
    return { email, secret, cookies: await context.cookies() }
  } finally {
    await context.close()
  }
}
