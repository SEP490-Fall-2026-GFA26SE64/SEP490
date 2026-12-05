import { execFileSync } from 'node:child_process'
import { expect, test, type APIRequestContext, type Browser, type Locator, type Page } from '@playwright/test'

/*
 * Shared helpers for the Report 5 evidence of WF-03 (Learning Module) and WF-04 (Question Bank).
 * Target: the isolated Compose project "alg-report5-an" (web 8094). Accounts are the Lotus Digital demo
 * organization created by DemoOrganizationsSeedBootstrap (public synthetic fixture password).
 */

export const WF0304_STACK = 'http://127.0.0.1:8094'
export const SLUG = 'lotus-digital'
export const PASSWORD = 'Password123!'
export const EXPERT = 'dat.le@lotus-digital.example.com' // Le Van Dat
export const PEER_EXPERT = 'hanh.duong@lotus-digital.example.com'
export const LD = 'ld.manager@lotus-digital.example.com'
export const EMPLOYEE = 'an.pham@lotus-digital.example.com'
export const SKILL = 'Docker'

export function requireStack(baseURL: string | undefined) {
  test.skip(baseURL !== WF0304_STACK, `Requires the isolated alg-report5-an stack at ${WF0304_STACK}`)
}

export const ws = (path: string) => `/workspace/${SLUG}${path}`
export const runId = () => Date.now().toString(36).toUpperCase()

/** Read-only SQL against the isolated stack database (never the shared development database). */
export function sql(query: string): string {
  return execFileSync('docker', ['exec', 'alg-report5-an-postgres-1', 'psql', '-U', 'adapt_learn_graph', '-d', 'adapt_learn_graph', '-Atc', query],
    { encoding: 'utf8' }).trim()
}

export async function signIn(page: Page, email: string) {
  await page.context().clearCookies()
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.getByPlaceholder('Enter your email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  const signed = page.waitForResponse(r => r.url().endsWith('/workspace-auth/sign-in') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  expect((await signed).status()).toBe(200)
  await expect(page).toHaveURL(/\/workspace\/[^/]+\//, { timeout: 30_000 })
}

/** A browser context outside the recording, used only to prepare pre-conditions. */
export async function helperPage(browser: Browser, baseURL: string, email: string) {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 } })
  await context.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const page = await context.newPage()
  await signIn(page, email)
  return page
}

export async function csrfPost(request: APIRequestContext, url: string, data: unknown) {
  const csrf = await (await request.get('/api/v1/workspace-auth/csrf')).json() as { headerName: string; token: string }
  return request.post(url, { data, headers: { [csrf.headerName]: csrf.token } })
}

// ---------------- WF-03 Learning Module ----------------

export const MODULES = '/api/v1/module-management'
export type ModuleDoc = { id: string; lockVersion: number; responsibleExpertId: string; revisions: { number: number; state: string; feedback: string | null; payload: { title: string } }[] }

export async function openModules(page: Page, role: 'expert' | 'ld-manager' = 'expert') {
  await page.goto(ws(role === 'expert' ? '/expert/modules' : '/ld-manager/modules'), { waitUntil: 'domcontentloaded' })
  await settle(page, page.getByRole('heading', { name: 'Module Directory' }))
}

/** The Vite dev server occasionally leaves the first render on "Loading your session…"; reload once before failing. */
export async function settle(page: Page, ready: Locator) {
  try {
    await expect(ready).toBeVisible({ timeout: 25_000 })
  } catch {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(ready).toBeVisible({ timeout: 45_000 })
  }
}

export async function searchModule(page: Page, title: string) {
  await page.getByPlaceholder('Search name or ID…').first().fill(title)
  const row = moduleRow(page, title)
  await expect(row).toBeVisible({ timeout: 20_000 })
  return row
}

export const moduleRow = (page: Page, title: string) => page.locator('tr').filter({ hasText: title })

export async function fillModuleDetails(page: Page, title: string) {
  const editor = page.getByRole('dialog', { name: 'Module editor' })
  await editor.getByRole('textbox', { name: 'Title' }).fill(title)
  await editor.getByRole('button', { name: 'Skill', exact: true }).click()
  await page.getByPlaceholder('Search skill by name or code…').fill(SKILL)
  await page.getByRole('option').filter({ hasText: new RegExp(`^${SKILL}`) }).first().click()
  await editor.getByRole('combobox', { name: 'Knowledge level' }).click()
  await page.getByRole('option', { name: 'Foundation', exact: true }).click()
  return editor
}

export async function fillLesson(page: Page) {
  const editor = page.getByRole('dialog', { name: 'Module editor' })
  await editor.getByRole('button', { name: 'Next →' }).click()
  await editor.getByRole('textbox', { name: 'Lesson title' }).fill('Containers and images')
  await editor.getByRole('textbox', { name: 'Reading content' }).click()
  await page.keyboard.type('A container runs an image. Build an image with docker build and start it with docker run.')
  return editor
}

/** Creates a draft through the UI (Create module → details → lesson → Save draft). */
export async function createModuleDraft(page: Page, title: string) {
  await openModules(page)
  await page.getByRole('button', { name: 'Create module' }).click()
  await fillModuleDetails(page, title)
  const editor = await fillLesson(page)
  await editor.getByRole('button', { name: 'Save draft' }).click()
  await expect(editor).toBeHidden({ timeout: 90_000 })
}

export async function rowAction(page: Page, row: Locator, action: string) {
  await row.getByRole('button', { name: /^Actions for / }).click()
  await page.getByText(action, { exact: true }).last().click()
}

export async function confirmDialog(page: Page, feedback?: string) {
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Confirm', exact: true }) }).last()
  if (feedback !== undefined) await dialog.getByRole('textbox').fill(feedback)
  const done = page.waitForResponse(r => /\/module-management\/modules\/[^/]+\/actions$/.test(r.url()) && r.request().method() === 'POST')
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click()
  return done
}

export async function moduleByTitle(request: APIRequestContext, title: string): Promise<ModuleDoc> {
  const page = await (await request.get(`${MODULES}/modules?search=${encodeURIComponent(title)}&pageSize=50`)).json() as { items: ModuleDoc[] }
  const doc = page.items.find(d => d.revisions.at(-1)?.payload.title === title)
  expect(doc, `module ${title}`).toBeTruthy()
  return doc!
}

export async function submitModuleViaUi(page: Page, title: string) {
  await openModules(page)
  const row = await searchModule(page, title)
  await rowAction(page, row, 'Submit for review')
  expect((await confirmDialog(page)).status()).toBe(200)
  await expect(row).toContainText('Pending review', { timeout: 20_000 })
}

export async function openApprovalRequest(page: Page, title: string) {
  await page.goto(ws('/ld-manager/approvals'), { waitUntil: 'domcontentloaded' })
  const row = page.getByRole('row').filter({ hasText: title }).filter({ has: page.getByRole('button', { name: 'Review request' }) }).first()
  await expect(row).toBeVisible({ timeout: 30_000 })
  await row.getByRole('button', { name: 'Review request' }).click()
  const review = page.getByRole('dialog').filter({ hasText: title }).last()
  await expect(review.getByRole('button', { name: 'Approve and release' })).toBeVisible({ timeout: 20_000 })
  return review
}

// ---------------- WF-04 Question Bank ----------------

export const BANK = '/api/v1/question-bank'
export type BankVersion = { number: number; state: string; reason: string | null; reviewedBy: string | null; content: { prompt: string } }
export type BankQuestion = { id: string; code: string; owner: string; retired: boolean; request: unknown; versions: BankVersion[] }
export type BankHistory = { question: string; action: string; reason: string | null }
export type Question = { prompt: string; options: [string, string, string, string]; explanation: string }

export async function openBank(page: Page, role: 'expert' | 'ld-manager' = 'expert') {
  await page.goto(ws(role === 'expert' ? '/expert/assessment-bank' : '/ld-manager/question-bank'), { waitUntil: 'domcontentloaded' })
  await settle(page, page.getByRole('heading', { name: 'Question Bank Directory' }))
}

export const questionRow = (page: Page, prompt: string) => page.getByTestId('question-row').filter({ hasText: prompt })

export async function searchQuestion(page: Page, prompt: string) {
  await page.getByPlaceholder('Search questions…').fill(prompt)
  const row = questionRow(page, prompt)
  await expect(row).toBeVisible({ timeout: 20_000 })
  return row
}

/** Fills the "Create draft question" form. Without options the question is intentionally incomplete. */
export async function fillQuestion(page: Page, prompt: string, full?: Omit<Question, 'prompt'>) {
  const dialog = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: /draft question$/ }) })
  await dialog.getByRole('textbox', { name: 'Question prompt' }).fill(prompt)
  if (full) {
    for (const [i, letter] of (['A', 'B', 'C', 'D'] as const).entries()) await dialog.getByRole('textbox', { name: `Option ${letter}` }).fill(full.options[i])
    await dialog.getByRole('radio', { name: 'Correct answer A' }).click()
    await dialog.getByRole('textbox', { name: 'Answer explanation' }).fill(full.explanation)
  }
  await dialog.getByRole('button', { name: 'MicroSkill', exact: true }).click()
  await page.getByPlaceholder('Search skill by name or code…').fill(SKILL)
  await dialog.getByRole('option', { name: new RegExp(`^${SKILL} [0-9a-f]{8}-`) }).first().click()
  await dialog.getByRole('combobox', { name: 'Knowledge level' }).click()
  await page.getByRole('option', { name: 'Foundation', exact: true }).click()
  return dialog
}

/** Waits for the next state-changing Question Bank request. */
export const bankWrite = (page: Page) =>
  page.waitForResponse(r => r.url().includes(BANK) && ['POST', 'PUT'].includes(r.request().method()))

/** Create question → fill → Save draft (used inside and outside the recording). */
export async function createQuestionDraft(page: Page, prompt: string, full?: Omit<Question, 'prompt'>) {
  await openBank(page)
  await page.getByRole('button', { name: 'Create question' }).click()
  const dialog = await fillQuestion(page, prompt, full)
  const saved = bankWrite(page)
  await dialog.getByRole('button', { name: 'Save draft' }).click()
  expect((await saved).status()).toBeLessThan(300)
  await expect(dialog).toBeHidden({ timeout: 30_000 })
}

export async function questionMenu(page: Page, row: Locator, action: string) {
  await row.getByRole('button', { name: /^Actions for / }).click()
  await page.getByRole('dialog', { name: /^Actions for / }).getByRole('button', { name: action, exact: true }).click()
}

export async function openQuestionDetails(page: Page, row: Locator) {
  await row.getByRole('button', { name: /^View details / }).click()
  const details = page.getByRole('dialog', { name: 'Question details' })
  await expect(details).toBeVisible()
  return details
}

/** Fills the reason of "Confirm question action" (optional) and clicks the confirm button. */
export async function confirmQuestionAction(page: Page, reason?: string, button = 'Confirm') {
  const dialog = page.getByRole('dialog', { name: 'Confirm question action' })
  if (reason !== undefined) await dialog.locator('textarea').fill(reason)
  const done = bankWrite(page)
  await dialog.getByRole('button', { name: button, exact: true }).click()
  return done
}

export async function bankState(request: APIRequestContext) {
  const res = await request.get(BANK)
  expect(res.status()).toBe(200)
  return await res.json() as { questions: BankQuestion[]; history: BankHistory[] }
}

export async function questionByPrompt(request: APIRequestContext, prompt: string) {
  const bank = await bankState(request)
  const question = bank.questions.find(q => q.versions.at(-1)?.content.prompt === prompt)
  expect(question, `question ${prompt}`).toBeTruthy()
  return { question: question!, latest: question!.versions.at(-1)!, history: bank.history.filter(h => h.question === question!.id) }
}
