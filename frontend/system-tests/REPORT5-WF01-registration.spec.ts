import { createHmac } from 'node:crypto'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import {
  expect, test, type APIRequestContext, type BrowserContext, type Cookie, type Locator, type Page,
} from '@playwright/test'

/*
 * Report 5 evidence for TC-WF01-F01 (registration), TC-WF01-F02 (email verification) and TC-WF01-F03 (MFA).
 * Each test is one UTCID of documents/testing/report_5/test-cases/TC-WF01-organization-registration.md.
 * One video per TC; every UTCID opens with an input/expected card and ends with the proof highlighted.
 * Run only against the isolated registration-test stack; see documents/testing/report_5/README.md.
 */

const INBOX = process.env.REGISTRATION_TEST_INBOX_URL ?? 'http://127.0.0.1:8026'
const POSTGRES = 'adapt-learn-graph-registration-test-postgres-1'
const OUT = path.resolve('test-results', 'report5-wf01')
const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF01')
const STATE_FILE = path.join(OUT, 'state.json')
const PAUSE = Number(process.env.REPORT5_PAUSE ?? 3000)
const PASSWORD = 'Str0ngPassphrase!'
const PASSWORD_12 = 'Str0ngPass1!'
const PASSWORD_11 = 'Str0ngPass!'
const SLUG = 'acme-learning'
const INVALID_PROOF = 'This verification code is invalid or has already been used.'
const emails = { A: 'hoangsusp@gmail.com', B: 'hoangsusp+tc02@gmail.com', C: 'hoangsusp+tc03@gmail.com' }

type Registration = { email: string, cookies: Cookie[] }
type State = Partial<Record<'A' | 'B' | 'C', Registration>>
type Case = { tc: string, id: string, type: 'N' | 'A' | 'B', title: string, input: string, expected: string }
type Overlay = {
  label: (text: string) => void
  card: (heading: string, title: string, input: string, expected: string) => void
  hideCard: () => void
  verdict: (text: string | null) => void
}

function loadState(): State {
  return existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) as State : {}
}

function saveRegistration(key: keyof State, value: Registration) {
  mkdirSync(OUT, { recursive: true })
  writeFileSync(STATE_FILE, JSON.stringify({ ...loadState(), [key]: value }, null, 2))
}

function requireRegistration(key: keyof State, source: string): Registration {
  const value = loadState()[key]
  if (!value) throw new Error(`Precondition not met: ${source} must pass first in this run.`)
  return value
}

function psql(sql: string) {
  return promisify(execFile)('docker', ['exec', POSTGRES, 'psql', '-X', '-v', 'ON_ERROR_STOP=1',
    '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph', '-c', sql], { timeout: 15_000 })
}

// Caption, UTCID cards, verdict banner and proof highlight drawn into the recording; aria-hidden keeps them out of queries.
const RECORDING_INIT = () => {
  localStorage.setItem('app_language', 'en')
  const element = (id: string, css: string) => {
    let node = document.getElementById(id)
    if (!node) {
      node = document.createElement('div')
      node.id = id
      node.setAttribute('aria-hidden', 'true')
      node.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;font-family:system-ui,sans-serif;${css}`
      document.documentElement.appendChild(node)
    }
    return node
  }
  const overlay = {
    label(text: string) {
      sessionStorage.setItem('report5-label', text)
      const node = element('report5-label', 'left:12px;bottom:12px;background:rgba(15,23,42,.92);color:#fff;'
        + 'font-size:14px;font-weight:600;line-height:1.4;padding:8px 14px;border-radius:8px;max-width:70vw')
      node.textContent = text
    },
    card(heading: string, title: string, input: string, expected: string) {
      const node = element('report5-card', 'inset:0;display:flex;align-items:center;justify-content:center;'
        + 'background:rgba(15,23,42,.72)')
      node.style.display = 'flex'
      node.innerHTML = ''
      const box = document.createElement('div')
      box.style.cssText = 'background:#fff;color:#0F172A;border-radius:14px;padding:28px 32px;width:720px;'
        + 'box-shadow:0 20px 50px rgba(0,0,0,.35);border-top:6px solid #EA580C'
      const add = (text: string, css: string) => {
        const line = document.createElement('div')
        line.textContent = text
        line.style.cssText = css
        box.appendChild(line)
      }
      add(heading, 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#EA580C')
      add(title, 'font-size:24px;font-weight:700;margin:6px 0 18px')
      add('INPUT', 'font-size:12px;font-weight:700;color:#64748B')
      add(input, 'font-size:16px;margin:4px 0 14px')
      add('EXPECTED', 'font-size:12px;font-weight:700;color:#64748B')
      add(expected, 'font-size:16px;margin-top:4px')
      node.appendChild(box)
    },
    hideCard() {
      const node = document.getElementById('report5-card')
      if (node) node.style.display = 'none'
    },
    verdict(text: string | null) {
      const node = element('report5-verdict', 'left:12px;bottom:58px;background:#16A34A;'
        + 'color:#fff;font-size:15px;font-weight:600;line-height:1.45;padding:10px 18px;border-radius:10px;'
        + 'max-width:70vw;box-shadow:0 8px 24px rgba(22,163,74,.35)')
      node.style.display = text ? 'block' : 'none'
      node.textContent = text ?? ''
      if (!text) document.querySelectorAll('[data-report5-proof]').forEach(item => {
        item.setAttribute('style', item.getAttribute('data-report5-proof') ?? '')
        item.removeAttribute('data-report5-proof')
      })
    },
  }
  Object.assign(window, { report5: overlay })
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style')
    style.textContent = '[data-sensitive]{filter:blur(6px)}'
    document.head.appendChild(style)
    const saved = sessionStorage.getItem('report5-label')
    if (saved) overlay.label(saved)
  })
}

type OverlayWindow = { report5: Overlay }

const TYPES = { N: 'Normal', A: 'Abnormal', B: 'Boundary' }

async function caption(page: Page, c: Case, note = '') {
  await page.evaluate(text => (window as unknown as OverlayWindow).report5.label(text),
    `${c.tc} · ${c.id} [${c.type}] ${c.title}${note}`)
}

async function intro(page: Page, c: Case) {
  await caption(page, c)
  await page.evaluate(([heading, title, input, expected]) =>
    (window as unknown as OverlayWindow).report5.card(heading, title, input, expected),
  [`${c.tc} · ${c.id} · ${TYPES[c.type]}`, c.title, c.input, c.expected])
  await page.waitForTimeout(PAUSE)
  await page.evaluate(() => (window as unknown as OverlayWindow).report5.hideCard())
}

// Green outline on the element proving the expected outcome; the original inline style is kept for restoring.
async function mark(proof: Locator) {
  await proof.evaluate(node => {
    const element = node as HTMLElement
    element.setAttribute('data-report5-proof', element.getAttribute('style') ?? '')
    element.style.outline = '3px solid #16A34A'
    element.style.outlineOffset = '3px'
    element.style.boxShadow = '0 0 0 8px rgba(22,163,74,.22)'
    element.scrollIntoView({ block: 'nearest' })
  })
}

async function prove(page: Page, name: string, verdict: string, proofs: Locator[]) {
  for (const proof of proofs) {
    if (await proof.count() > 0) await mark(proof.first())
  }
  await page.evaluate(text => (window as unknown as OverlayWindow).report5.verdict(text), `✔ PASS — ${verdict}`)
  await page.waitForTimeout(PAUSE)
  mkdirSync(path.join(EVIDENCE, 'screenshots'), { recursive: true })
  // Viewport-only: full-page screenshots resize the viewport and shrink the recorded video frames.
  await page.screenshot({ path: path.join(EVIDENCE, 'screenshots', `${name}.png`) })
  await page.evaluate(() => (window as unknown as OverlayWindow).report5.verdict(null))
}

function recordedCase(code: string) {
  const session = {} as { context: BrowserContext, page: Page }
  test.beforeAll(async ({ browser, baseURL }) => {
    session.context = await browser.newContext({
      baseURL, viewport: { width: 1280, height: 800 },
      recordVideo: { dir: path.join(OUT, 'videos-raw'), size: { width: 1280, height: 800 } },
    })
    await session.context.addInitScript(RECORDING_INIT)
    session.page = await session.context.newPage()
  })
  test.afterAll(async () => {
    const video = session.page?.video()
    await session.context?.close()
    if (!video) return
    mkdirSync(path.join(EVIDENCE, 'videos'), { recursive: true })
    await video.saveAs(path.join(EVIDENCE, 'videos', `${code}.webm`))
  })
  return session
}

async function openRegistration(context: BrowserContext, page: Page, registration: Registration | null) {
  await context.clearCookies()
  if (registration) await context.addCookies(registration.cookies)
  await page.goto('/guest/register')
}

type Mail = { id: string, code: string }
const RUN_STARTED = Date.now()

async function mailbox(request: APIRequestContext, email: string, atLeast = 1): Promise<Mail[]> {
  let mails: Mail[] = []
  await expect.poll(async () => {
    const response = await request.get(`${INBOX}/api/v1/messages?limit=200`)
    if (!response.ok()) throw new Error(`Mailpit API failed (${response.status()})`)
    const list = await response.json() as { messages: { ID: string, Created: string, To: { Address: string }[] }[] }
    const matches = list.messages.filter(message => Date.parse(message.Created) >= RUN_STARTED - 5_000
      && message.To.some(recipient => recipient.Address.toLowerCase() === email))
    mails = []
    for (const message of matches) {
      const body = await (await request.get(`${INBOX}/api/v1/message/${message.ID}`)).json() as { Text: string }
      const code = body.Text.match(/Your verification code is: ([0-9]{6})/)?.[1]
      if (code) mails.push({ id: message.ID, code })
    }
    return mails.length >= atLeast
  }, { timeout: 45_000, message: `Mailpit receives ${atLeast} verification email(s) for ${email}` }).toBe(true)
  return mails // newest first
}

// Opens the received email in the Mailpit inbox so the recording shows where the code comes from.
async function showEmail(page: Page, c: Case, mail: Mail, note: string, verdict?: string) {
  await page.goto(`${INBOX}/view/${mail.id}`)
  await caption(page, c, ` — ${note}`)
  const digits = new RegExp(mail.code.split('').join('\\s*'))
  const code = page.frameLocator('iframe').first().getByText(digits).last()
  await expect(code).toBeVisible({ timeout: 15_000 })
  if (verdict) {
    await prove(page, `${c.tc}-${c.id}-email`, verdict, [code])
  } else {
    await mark(code)
    await page.waitForTimeout(PAUSE)
  }
}

function totp(secret: string, time = Date.now()): string {
  const bytes: number[] = []
  let buffer = 0
  let bits = 0
  for (const character of secret) {
    const digit = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(character)
    if (digit < 0) throw new Error('Invalid authenticator test key')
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

type Signup = {
  business?: string, slug?: string, email: string, phone?: string,
  password?: string, confirmation?: string, terms?: boolean,
}

async function fillBusiness(page: Page, data: Signup) {
  await page.locator('#registration-organizationName').fill(data.business ?? 'Acme Learning')
  await page.getByRole('combobox', { name: 'Country', exact: true }).click()
  await page.getByRole('textbox', { name: 'Search countries' }).fill('Vietnam')
  await page.getByRole('option', { name: 'Vietnam', exact: true }).click()
  await page.getByRole('combobox', { name: 'Industry', exact: true }).click()
  await page.getByRole('option', { name: 'Financial technology', exact: true }).click()
  if (data.slug) await page.locator('#registration-subdomain').fill(data.slug)
  await page.getByRole('button', { name: 'Continue to account', exact: true }).click()
}

async function fillAccount(page: Page, data: Signup) {
  await expect(page.getByRole('heading', { name: 'Create your administrator account', exact: true })).toBeVisible()
  await page.locator('#registration-adminName').fill('QA Admin')
  await page.locator('#registration-adminEmail').fill(data.email)
  await page.locator('#registration-adminPhone').fill(data.phone ?? '+84 901 234 567')
  await page.locator('#registration-password').fill(data.password ?? PASSWORD)
  await page.locator('#registration-confirmation').fill(data.confirmation ?? data.password ?? PASSWORD)
  if (data.terms ?? true) await page.locator('#registration-policiesAccepted').check()
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
}

const errorAlert = (page: Page) => page.locator('#registration-error')

async function expectRejected(page: Page, message: string, heading: RegExp) {
  await expect(errorAlert(page)).toContainText(message)
  await expect(page.getByRole('heading', { name: heading })).toBeVisible()
}

async function proveRejected(page: Page, c: Case, message: string) {
  await prove(page, `${c.tc}-${c.id}`, `Stayed on the step and showed "${message}"`,
    [errorAlert(page), page.locator('[aria-invalid="true"]')])
}

test.beforeAll(async ({ baseURL }) => {
  if (baseURL !== 'http://127.0.0.1:8089') throw new Error('Use the isolated registration-test stack (http://127.0.0.1:8089).')
  rmSync(STATE_FILE, { force: true })
  for (const folder of ['videos', 'screenshots']) {
    const dir = path.join(EVIDENCE, folder)
    if (!existsSync(dir)) continue
    for (const file of readdirSync(dir)) if (/^TC-WF01-F0[1-3][.-]/.test(file)) rmSync(path.join(dir, file))
  }
  // Frees the fixed test emails and workspace address on the isolated test database; rows are renamed, not deleted.
  const list = Object.values(emails).map(email => `'${email}'`).join(',')
  await psql(`UPDATE platform.organization_registration
      SET workspace_slug = 'acme-learning-arch-' || substr(md5(registration_id::text), 1, 8)
      WHERE workspace_slug = '${SLUG}';
    UPDATE platform.account
      SET identifier = 'archived-' || to_char(now(), 'YYYYMMDDHH24MISS') || '-' || normalized_identifier,
          normalized_identifier = 'archived-' || to_char(now(), 'YYYYMMDDHH24MISS') || '-' || normalized_identifier
      WHERE normalized_identifier IN (${list});`)
})

test.describe('TC-WF01-F01 Registration', () => {
  const s = recordedCase('TC-WF01-F01')
  const tc = 'TC-WF01-F01'

  async function begin(c: Case) {
    await openRegistration(s.context, s.page, null)
    await expect(s.page.getByRole('heading', { name: /set up your business/ })).toBeVisible({ timeout: 30_000 })
    await intro(s.page, c)
  }

  async function registered(c: Case, key: keyof State, email: string, request: APIRequestContext) {
    await expect(s.page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible({ timeout: 15_000 })
    await expect(errorAlert(s.page)).toHaveCount(0)
    saveRegistration(key, { email, cookies: await s.context.cookies() })
    await prove(s.page, `${c.tc}-${c.id}`, 'Moved to "Verify your email"',
      [s.page.getByRole('heading', { name: 'Verify your email', exact: true })])
    const [mail] = await mailbox(request, email)
    await showEmail(s.page, c, mail, 'verification email in the mailbox',
      `Verification code ${mail.code} was sent to ${email}`)
  }

  // Validation-only cases run first so "Login email is not registered" still holds for hoangsusp@gmail.com.
  test('UTCID04 [A] Empty business name', async () => {
    const c: Case = { tc, id: 'UTCID04', type: 'A', title: 'Empty business name',
      input: 'Business name = "" (empty); other fields valid',
      expected: 'Stays on Business details; "Business name: Please complete this field."' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A, business: '' })
    await expectRejected(s.page, 'Business name: Please complete this field.', /set up your business/)
    await proveRejected(s.page, c, 'Business name: Please complete this field.')
  })

  test('UTCID05 [A] Invalid login email', async () => {
    const c: Case = { tc, id: 'UTCID05', type: 'A', title: 'Invalid login email',
      input: 'Login email = "hoangsusp@"', expected: 'Stays on the account step; "Login email: Enter a valid email address."' }
    await begin(c)
    await fillBusiness(s.page, { email: 'hoangsusp@' })
    await fillAccount(s.page, { email: 'hoangsusp@' })
    await expectRejected(s.page, 'Login email: Enter a valid email address.', /Create your administrator account/)
    await proveRejected(s.page, c, 'Login email: Enter a valid email address.')
  })

  test('UTCID07 [B] 6-digit phone number', async () => {
    const c: Case = { tc, id: 'UTCID07', type: 'B', title: '6-digit phone number',
      input: `Login email = "${emails.A}"; Phone number = "123456" (6 digits)`,
      expected: 'Stays on the account step; "Phone number: Enter a valid phone number with 7–15 digits."' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A })
    await fillAccount(s.page, { email: emails.A, phone: '123456' })
    await expectRejected(s.page, 'Phone number: Enter a valid phone number with 7–15 digits.', /Create your administrator account/)
    await proveRejected(s.page, c, 'Phone number: Enter a valid phone number with 7–15 digits.')
  })

  test('UTCID08 [B] 11-character password', async () => {
    const c: Case = { tc, id: 'UTCID08', type: 'B', title: '11-character password',
      input: `Login email = "${emails.A}"; Password = 11 characters`,
      expected: 'Stays on the account step; "Use a password with 12-128 characters."' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A })
    await fillAccount(s.page, { email: emails.A, password: PASSWORD_11 })
    await expectRejected(s.page, 'Use a password with 12-128 characters.', /Create your administrator account/)
    await proveRejected(s.page, c, 'Use a password with 12-128 characters.')
  })

  test('UTCID09 [A] Confirm password mismatch', async () => {
    const c: Case = { tc, id: 'UTCID09', type: 'A', title: 'Confirm Password different',
      input: `Login email = "${emails.A}"; Confirm Password ≠ Password`,
      expected: 'Stays on the account step; "Passwords do not match."' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A })
    await fillAccount(s.page, { email: emails.A, confirmation: `${PASSWORD}x` })
    await expectRejected(s.page, 'Passwords do not match.', /Create your administrator account/)
    await proveRejected(s.page, c, 'Passwords do not match.')
  })

  test('UTCID10 [A] Terms unchecked', async () => {
    const message = 'I agree to the Terms of Use and Privacy Policy.: Agree to the Terms of Use and Privacy Policy to continue.'
    const c: Case = { tc, id: 'UTCID10', type: 'A', title: 'Terms of Use and Privacy Policy unchecked',
      input: `Login email = "${emails.A}"; Terms checkbox unchecked`, expected: `Stays on the account step; "${message}"` }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A })
    await fillAccount(s.page, { email: emails.A, terms: false })
    await expectRejected(s.page, message, /Create your administrator account/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID01 [N] Valid inputs, blank workspace address', async ({ request }) => {
    const c: Case = { tc, id: 'UTCID01', type: 'N', title: 'Valid inputs, blank workspace address',
      input: `Acme Learning · Vietnam / Financial technology · Login email = "${emails.A}"`,
      expected: 'Moves to "Verify your email"; a verification code is sent to the login email' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.A })
    await fillAccount(s.page, { email: emails.A })
    await registered(c, 'A', emails.A, request)
  })

  test('UTCID02 [N] Valid inputs with workspace address', async ({ request }) => {
    const c: Case = { tc, id: 'UTCID02', type: 'N', title: 'Valid inputs with workspace address',
      input: `Workspace address = "${SLUG}"; Login email = "${emails.B}"`,
      expected: 'Moves to "Verify your email"; a verification code is sent to the login email' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.B, slug: SLUG })
    await fillAccount(s.page, { email: emails.B })
    await registered(c, 'B', emails.B, request)
  })

  test('UTCID03 [B] 12-character password and 7-digit phone', async ({ request }) => {
    const c: Case = { tc, id: 'UTCID03', type: 'B', title: '12-character password and 7-digit phone',
      input: `Login email = "${emails.C}"; Phone = "0901234" (7 digits); Password = 12 characters`,
      expected: 'Moves to "Verify your email"; a verification code is sent to the login email' }
    await begin(c)
    await fillBusiness(s.page, { email: emails.C })
    await fillAccount(s.page, { email: emails.C, password: PASSWORD_12, phone: '0901234' })
    await registered(c, 'C', emails.C, request)
  })

  test('UTCID06 [A] Login email already registered', async () => {
    const existing = requireRegistration('A', 'TC-WF01-F01 UTCID01')
    const message = 'Registration cannot be created with these details. Sign in to resume an existing registration.'
    const c: Case = { tc, id: 'UTCID06', type: 'A', title: 'Login email already registered',
      input: `Login email = "${existing.email}" (registered in UTCID01)`, expected: `Stays on the account step; "${message}"` }
    await begin(c)
    await fillBusiness(s.page, { email: existing.email })
    await fillAccount(s.page, { email: existing.email })
    await expectRejected(s.page, message, /Create your administrator account/)
    await proveRejected(s.page, c, message)
  })
})

test.describe('TC-WF01-F02 Email verification', () => {
  test.describe.configure({ mode: 'serial' })
  const s = recordedCase('TC-WF01-F02')
  const tc = 'TC-WF01-F02'
  let previous: Mail = { id: '', code: '' }

  async function resume(key: 'A' | 'B', c: Case) {
    await openRegistration(s.context, s.page, requireRegistration(key, 'TC-WF01-F01'))
    await expect(s.page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible()
    await intro(s.page, c)
  }

  async function backToApp(c: Case) {
    await s.page.goto('/guest/register')
    await expect(s.page.getByRole('heading', { name: 'Verify your email', exact: true })).toBeVisible()
    await caption(s.page, c)
  }

  async function submit(code: string) {
    await s.page.locator('#registration-proof').fill(code)
    await s.page.getByRole('button', { name: 'Verify email', exact: true }).click()
  }

  async function verified(c: Case, key: 'A' | 'B') {
    const heading = s.page.getByRole('heading', { name: 'Set up your authenticator', exact: true })
    await expect(heading).toBeVisible()
    const registration = requireRegistration(key, 'TC-WF01-F01')
    saveRegistration(key, { email: registration.email, cookies: await s.context.cookies() })
    await prove(s.page, `${c.tc}-${c.id}`, 'Email verified; moved to "Set up your authenticator"', [heading])
  }

  test('UTCID01 [N] Latest code', async ({ request }) => {
    const c: Case = { tc, id: 'UTCID01', type: 'N', title: 'Latest code from the email',
      input: `Code from the newest email sent to ${emails.B}`, expected: 'Moves to "Set up your authenticator"' }
    await resume('B', c)
    const [latest] = await mailbox(request, emails.B)
    await showEmail(s.page, c, latest, `newest email, code ${latest.code}`)
    await backToApp(c)
    await submit(latest.code)
    await verified(c, 'B')
  })

  test('UTCID03 [A] Empty code', async () => {
    const message = 'Email verification code: Please complete this field.'
    const c: Case = { tc, id: 'UTCID03', type: 'A', title: 'Empty code',
      input: `Registration ${emails.A}; Email verification code = ""`, expected: `Stays on "Verify your email"; "${message}"` }
    await resume('A', c)
    await submit('')
    await expectRejected(s.page, message, /^Verify your email$/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID04 [B] 5-digit code', async () => {
    const message = 'Email verification code: Check the format and length of this value.'
    const c: Case = { tc, id: 'UTCID04', type: 'B', title: '5-digit code',
      input: 'Email verification code = "12345"', expected: `Stays on "Verify your email"; "${message}"` }
    await intro(s.page, c)
    await submit('12345')
    await expectRejected(s.page, message, /^Verify your email$/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID05 [A] Wrong code', async ({ request }) => {
    const [latest] = await mailbox(request, emails.A)
    previous = latest
    const wrong = latest.code === '000000' ? '000001' : '000000'
    const c: Case = { tc, id: 'UTCID05', type: 'A', title: 'Wrong code',
      input: `Email verification code = "${wrong}"`, expected: `Stays on "Verify your email"; "${INVALID_PROOF}"` }
    await intro(s.page, c)
    await submit(wrong)
    await expectRejected(s.page, INVALID_PROOF, /^Verify your email$/)
    await proveRejected(s.page, c, INVALID_PROOF)
  })

  test('UTCID07 [B] Expired code (requested more than 10 minutes ago)', async () => {
    const message = 'The email code expired. Request a new code.'
    const c: Case = { tc, id: 'UTCID07', type: 'B', title: 'Expired code (requested more than 10 minutes ago)',
      input: `Email code ${previous.code}, made older than 10 minutes on the test database`,
      expected: `Stays on "Verify your email"; "${message}"` }
    await intro(s.page, c)
    // Simulates the 10-minute lifetime on the isolated test database instead of waiting.
    const result = await psql(`UPDATE platform.registration_email_verification SET expires_at = now() - interval '1 second'
       WHERE account_id = (SELECT account_id FROM platform.account WHERE normalized_identifier = '${emails.A}')`)
    expect(result.stdout).toContain('UPDATE 1')
    await submit(previous.code)
    await expectRejected(s.page, message, /^Verify your email$/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID06 [A] Previous code after requesting a new code', async ({ request }) => {
    const c: Case = { tc, id: 'UTCID06', type: 'A', title: 'Previous code after "Send new email code"',
      input: `Click "Send new email code", then enter the previous code ${previous.code}`,
      expected: `Stays on "Verify your email"; "${INVALID_PROOF}"` }
    await intro(s.page, c)
    const resend = s.page.getByRole('button', { name: 'Send new email code', exact: true })
    await caption(s.page, c, ' — waiting for "Send new email code" (60 s)')
    await expect(resend).toBeEnabled({ timeout: 70_000 })
    await resend.click()
    const mails = await mailbox(request, emails.A, 2)
    await showEmail(s.page, c, mails[1], `previous email, code ${mails[1].code}`)
    await backToApp(c)
    await submit(mails[1].code)
    await expectRejected(s.page, INVALID_PROOF, /^Verify your email$/)
    await proveRejected(s.page, c, INVALID_PROOF)
  })

  test('UTCID02 [N] Latest code after requesting a new code', async ({ request }) => {
    const [latest] = await mailbox(request, emails.A, 2)
    const c: Case = { tc, id: 'UTCID02', type: 'N', title: 'Latest code after "Send new email code"',
      input: `Code ${latest.code} from the newest email sent to ${emails.A}`, expected: 'Moves to "Set up your authenticator"' }
    await intro(s.page, c)
    await showEmail(s.page, c, latest, `newest email, code ${latest.code}`)
    await backToApp(c)
    await submit(latest.code)
    await verified(c, 'A')
  })
})

test.describe('TC-WF01-F03 MFA enrollment', () => {
  test.describe.configure({ mode: 'serial' })
  const s = recordedCase('TC-WF01-F03')
  const tc = 'TC-WF01-F03'
  let secret = ''

  async function setup(key: 'A' | 'B', c: Case) {
    await openRegistration(s.context, s.page, requireRegistration(key, 'TC-WF01-F02'))
    await expect(s.page.getByRole('heading', { name: 'Set up your authenticator', exact: true })).toBeVisible()
    await intro(s.page, c)
    await s.page.getByRole('button', { name: 'Set up authenticator', exact: true }).click()
    secret = await s.page.locator('[data-sensitive] code').innerText()
  }

  async function submit(code: string) {
    await s.page.locator('#registration-proof').fill(code)
    await s.page.getByRole('button', { name: 'Confirm authenticator', exact: true }).click()
  }

  async function recoveryCodes(c: Case) {
    const heading = s.page.getByRole('heading', { name: 'Save your recovery codes', exact: true })
    await expect(heading).toBeVisible()
    const codes = await s.page.locator('[data-sensitive] li').allTextContents()
    expect(codes).toHaveLength(10)
    expect(new Set(codes).size).toBe(10)
    await prove(s.page, `${c.tc}-${c.id}`, 'MFA enrolled; 10 one-time recovery codes are displayed (blurred)',
      [heading, s.page.locator('ol[data-sensitive]')])
  }

  test('UTCID02 [B] Code from the previous 30-second window', async () => {
    const c: Case = { tc, id: 'UTCID02', type: 'B', title: 'Code from the previous 30-second window',
      input: `Registration ${emails.B}; authenticator code of the previous 30-second step`,
      expected: 'MFA is enrolled and 10 one-time recovery codes are displayed' }
    await setup('B', c)
    const elapsed = Date.now() % 30_000
    if (elapsed > 18_000) await s.page.waitForTimeout(30_500 - elapsed)
    await submit(totp(secret, Date.now() - 30_000))
    await recoveryCodes(c)
  })

  test('UTCID03 [A] Empty code', async () => {
    const message = 'Authenticator code: Please complete this field.'
    const c: Case = { tc, id: 'UTCID03', type: 'A', title: 'Empty code',
      input: `Registration ${emails.A}; Authenticator code = ""`, expected: `Stays on "Set up your authenticator"; "${message}"` }
    await setup('A', c)
    await submit('')
    await expectRejected(s.page, message, /^Set up your authenticator$/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID04 [B] 5-digit code', async () => {
    const message = 'Authenticator code: Check the format and length of this value.'
    const c: Case = { tc, id: 'UTCID04', type: 'B', title: '5-digit code',
      input: 'Authenticator code = "12345"', expected: `Stays on "Set up your authenticator"; "${message}"` }
    await intro(s.page, c)
    await submit('12345')
    await expectRejected(s.page, message, /^Set up your authenticator$/)
    await proveRejected(s.page, c, message)
  })

  test('UTCID05 [A] Wrong code', async () => {
    const now = Date.now()
    const valid = [-30_000, 0, 30_000].map(offset => totp(secret, now + offset))
    const wrong = valid.includes('000000') ? '000001' : '000000'
    const c: Case = { tc, id: 'UTCID05', type: 'A', title: 'Wrong code',
      input: `Authenticator code = "${wrong}"`, expected: `Stays on "Set up your authenticator"; "${INVALID_PROOF}"` }
    await intro(s.page, c)
    await submit(wrong)
    await expectRejected(s.page, INVALID_PROOF, /^Set up your authenticator$/)
    await proveRejected(s.page, c, INVALID_PROOF)
  })

  test('UTCID06 [B] Code older than 2 minutes', async () => {
    const c: Case = { tc, id: 'UTCID06', type: 'B', title: 'Code older than 2 minutes',
      input: 'Authenticator code generated 2 minutes ago', expected: `Stays on "Set up your authenticator"; "${INVALID_PROOF}"` }
    await intro(s.page, c)
    await submit(totp(secret, Date.now() - 120_000))
    await expectRejected(s.page, INVALID_PROOF, /^Set up your authenticator$/)
    await proveRejected(s.page, c, INVALID_PROOF)
  })

  test('UTCID01 [N] Current code', async () => {
    const c: Case = { tc, id: 'UTCID01', type: 'N', title: 'Current code from the app',
      input: 'Current six-digit authenticator code', expected: 'MFA is enrolled and 10 one-time recovery codes are displayed' }
    await intro(s.page, c)
    await submit(totp(secret))
    await recoveryCodes(c)
  })

  test('UTCID07 [N] I have saved my recovery codes', async () => {
    const c: Case = { tc, id: 'UTCID07', type: 'N', title: 'Click "I have saved my recovery codes"',
      input: 'Recovery codes are displayed', expected: '"Registration complete" shows the registration summary' }
    await intro(s.page, c)
    await s.page.getByRole('button', { name: 'I have saved my recovery codes', exact: true }).click()
    const heading = s.page.getByRole('heading', { name: 'Registration complete', exact: true })
    await expect(heading).toBeVisible()
    await expect(s.page.getByText('Acme Learning', { exact: true })).toBeVisible()
    await expect(s.page.getByText(emails.A, { exact: true })).toBeVisible()
    await prove(s.page, `${c.tc}-${c.id}`, `Registration complete; summary shows Acme Learning and ${emails.A}`,
      [heading, s.page.locator('main dl')])
  })

  test('UTCID08 [N] Continue to subscription plans', async () => {
    const c: Case = { tc, id: 'UTCID08', type: 'N', title: 'Click "Continue to subscription plans"',
      input: '"Registration complete" page is displayed', expected: 'Subscription plans page (/guest/plans) is opened' }
    await intro(s.page, c)
    await s.page.getByRole('link', { name: 'Continue to subscription plans', exact: true }).click()
    await expect(s.page).toHaveURL(/\/guest\/plans$/)
    await caption(s.page, c)
    await prove(s.page, `${c.tc}-${c.id}`, 'Subscription plans page /guest/plans is opened',
      [s.page.getByRole('heading', { level: 1 })])
  })
})
