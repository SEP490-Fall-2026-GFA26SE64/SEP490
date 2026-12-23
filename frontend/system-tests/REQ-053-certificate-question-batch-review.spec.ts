import { test, expect, type Page } from '@playwright/test'
import type { BankContent, BankSession, BankView } from '../src/shared/api/questionBankApi'

async function login(page: Page) {
  const request = page.context().request, csrf = await (await request.get('/api/v1/workspace-auth/csrf')).json()
  expect((await request.post('/api/v1/workspace-auth/sign-in', { headers: { [csrf.headerName]: csrf.token }, data: { email: 'manager@technova.com', password: process.env.MAIN_SMOKE_PASSWORD ?? 'Password123!' } })).status()).toBe(200)
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  // Every mutation below is stubbed, so the page-level CSRF token is a fixture too; this keeps a busy dev backend out of the timing.
  await page.route('**/api/v1/workspace-auth/csrf', route => route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'fixture-token' } }))
}

function draft(index: number) {
  const skill = index % 2 ? { skillId: 'react', skillName: 'React hooks' } : { skillId: 'sql', skillName: 'Database design' }
  return { id: 'c' + index, revision: 2, state: 'SUBMITTED', skillName: skill.skillName, authorId: index % 3 ? 'expert-a' : 'expert-b', reviewerId: null, reason: '', definitionId: null, updatedAt: '2026-11-04T09:00:00Z', input: { skillId: skill.skillId, knowledgeLevel: 'ADVANCED', name: 'Certificate ' + index, description: 'Description for certificate ' + index, referenceUrl: 'https://example.org/cert-' + index, expectedSkillVersion: '1', replacesDefinitionId: null } }
}

async function certificates(page: Page) {
  await login(page)
  const drafts = Array.from({ length: 6 }, (_, i) => draft(i + 1))
  const state = { viewed: [] as string[], decisions: [] as { id: string; decision: string; reason: string }[][] }
  await page.route('**/api/v1/ld-manager/certificate-definitions**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/viewed')) { state.viewed.push(path.split('/').at(-2)!); return route.fulfill({ json: drafts.find(d => path.includes(d.id)) }) }
    if (path.endsWith('/decisions')) {
      const rows = route.request().postDataJSON() as { id: string; decision: string; reason: string }[]
      state.decisions.push(rows)
      for (const row of rows) { const d = drafts.find(x => x.id === row.id)!; d.state = row.decision === 'APPROVE' ? 'PUBLISHED' : 'REJECTED'; d.reason = row.reason }
      return route.fulfill({ json: rows.map(row => drafts.find(d => d.id === row.id)) })
    }
    return route.fulfill({ json: { drafts, published: [], manager: true, experts: [{ id: 'expert-a', name: 'Expert Alpha' }, { id: 'expert-b', name: 'Expert Beta' }], skills: [{ skillId: 'sql', skillCode: 'SQL', skillName: 'Database design', version: '1', levels: ['ADVANCED'] }, { skillId: 'react', skillCode: 'RX', skillName: 'React hooks', version: '1', levels: ['ADVANCED'] }] } })
  })
  await page.goto('/workspace/workspace-development/ld-manager/certificates')
  return state
}

for (const width of [1440, 390]) test(`certificate batch approves opened certificates directly and the rest after acknowledgement at ${width}px`, async ({ page }, info) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width, height: 900 })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  const state = await certificates(page)
  await expect(page.getByRole('heading', { name: 'Certificate Approvals', level: 1 })).toBeAttached({ timeout: 45000 })
  await expect(page.locator('[data-tone="pending"]').first()).toBeVisible()
  await page.getByRole('button', { name: /Batch approve \(6\)/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Batch approve certificates' })
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(6)
  await expect(dialog.getByText('6 selected · 0/6 reviewed')).toBeVisible()
  await dialog.getByRole('button', { name: 'View Certificate 2', exact: true }).click()
  await expect(dialog.getByText('6 selected · 1/6 reviewed')).toBeVisible()
  await dialog.getByRole('region', { name: 'Certificates awaiting approval' }).getByRole('button', { name: 'View Certificate 4', exact: true }).click()
  await expect(dialog.getByTestId('batch-review-preview').getByText('Certificate 4').first()).toBeVisible()
  await expect.poll(() => [...new Set(state.viewed)].sort(), { timeout: 30000 }).toEqual(['c2', 'c4'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('certificate-batch.png') })
  // Approving with unopened certificates selected asks for an explicit acknowledgement before anything is sent.
  const approve = dialog.getByRole('button', { name: 'Approve', exact: true })
  await approve.click()
  const confirm = page.getByRole('dialog', { name: 'Some certificates are not reviewed yet' })
  await expect(confirm.getByRole('alert')).toContainText('4 of 6 selected certificate(s) have not been opened')
  await expect(confirm.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  expect(state.decisions).toHaveLength(0)

  // Only the opened certificates selected: Approve sends them straight away.
  const list = dialog.getByRole('region', { name: 'Certificates awaiting approval' })
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).uncheck()
  for (const n of [2, 4]) await list.getByRole('checkbox', { name: `Select Certificate ${n}` }).check()
  await approve.click()
  await expect.poll(() => state.decisions, { timeout: 30000 }).toHaveLength(1)
  expect(state.decisions[0].map(d => d.id).sort()).toEqual(['c2', 'c4'])
  expect(state.decisions[0].every(d => d.decision === 'APPROVE')).toBe(true)
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(4, { timeout: 15000 })

  // The unopened rest is approved in one batch after the acknowledgement; each revision's view is recorded first.
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).check()
  await approve.click()
  await confirm.getByRole('checkbox').check()
  await confirm.getByRole('button', { name: 'Approve', exact: true }).click()
  await expect.poll(() => state.decisions, { timeout: 30000 }).toHaveLength(2)
  expect(state.decisions[1].map(d => d.id).sort()).toEqual(['c1', 'c3', 'c5', 'c6'])
  expect([...new Set(state.viewed)].sort()).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'])
  expect(errors).toEqual([])
})

test('certificate reject from the batch preview requires a reason', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const state = await certificates(page)
  await page.getByRole('button', { name: /Batch approve \(6\)/ }).click({ timeout: 45000 })
  const dialog = page.getByRole('dialog', { name: 'Batch approve certificates' })
  await dialog.getByRole('button', { name: 'View Certificate 2', exact: true }).click()
  await dialog.getByTestId('batch-review-preview').getByRole('button', { name: 'Reject', exact: true }).click()
  const reject = page.getByRole('dialog', { name: 'Reject certificate' })
  await expect(reject.getByRole('button', { name: 'Reject', exact: true })).toBeDisabled()
  await reject.getByRole('textbox').fill('Reference URL is not the official issuer.')
  await reject.getByRole('button', { name: 'Reject', exact: true }).click()
  await expect.poll(() => state.decisions, { timeout: 30000 }).toEqual([[{ id: 'c2', revision: 2, decision: 'REJECT', reason: 'Reference URL is not the official issuer.' }]])
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(5, { timeout: 15000 })
})

test('question batch uses the split view and approves only opened questions with markReviewed', async ({ page }) => {
  test.setTimeout(180000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await login(page)
  const session: BankSession = { actor: { id: 'manager', organization: 'fixture', role: 'LD_MANAGER' }, skills: [{ id: 'skill', name: 'Accessible UI' }], experts: [{ id: 'expert', name: 'Alex' }], people: [{ id: 'expert', name: 'Alex' }], maxImportRows: 500, maxImportBytes: 10485760 }
  const content = (i: number): BankContent => ({ prompt: 'Question prompt number ' + i, options: ['A one', 'B two', 'C three', 'D four'], correctAnswer: 0, skillId: 'skill', skillName: 'Accessible UI', knowledgeLevel: 'FOUNDATION', mandatory: false, explanation: 'Because.' })
  let bank: BankView = { id: 'bank', name: 'Fixture', history: [], questions: Array.from({ length: 5 }, (_, i) => ({ id: 'q' + i, code: 'Q-' + (i + 1), createdBy: 'expert', createdAt: null, owner: 'expert', revision: 1, retired: false, request: null, versions: [{ id: 'v' + i, number: 1, state: 'SUBMITTED', content: content(i + 1), editedBy: 'expert', editedAt: null, submittedBy: 'expert', submittedAt: null, reviewedBy: null, reviewedAt: null, reason: null, viewed: {} }] })) }
  const approvals: { questions: { id: string }[]; markReviewed: boolean }[] = []
  await page.route('**/api/v1/question-bank**', route => {
    const url = route.request().url()
    if (url.endsWith('/session')) return route.fulfill({ json: session })
    if (url.endsWith('/notifications')) return route.fulfill({ json: [] })
    if (url.endsWith('/approve')) {
      const body = route.request().postDataJSON(); approvals.push(body)
      const ids = new Set(body.questions.map((q: { id: string }) => q.id))
      bank = { ...bank, questions: bank.questions.map(q => ids.has(q.id) ? { ...q, revision: q.revision + 1, versions: q.versions.map(v => ({ ...v, state: 'PUBLISHED' })) } : q) }
    }
    return route.fulfill({ json: bank })
  })
  await page.goto('/workspace/workspace-development/ld-manager/question-bank')
  await page.getByRole('button', { name: /Batch/ }).first().click({ timeout: 45000 })
  const dialog = page.getByRole('dialog', { name: 'Batch approve questions' })
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(5)
  await dialog.getByRole('button', { name: 'View Question prompt number 1', exact: true }).click()
  await expect(dialog.getByTestId('batch-review-preview').getByText('Question prompt number 1')).toBeVisible()
  await dialog.getByRole('region', { name: 'Questions awaiting approval' }).getByRole('button', { name: 'View Question prompt number 3', exact: true }).click()
  await dialog.getByRole('button', { name: 'Approve', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Some questions are not reviewed yet' })
  await expect(confirm.getByRole('alert')).toContainText('3 of 5 selected question(s) have not been opened')
  await confirm.getByRole('button', { name: /Review remaining/ }).click()
  await expect(dialog.getByTestId('batch-review-preview').getByText('Question prompt number 2')).toBeVisible()
  await dialog.getByRole('checkbox', { name: 'Select all shown' }).uncheck()
  for (const n of [1, 3]) await dialog.getByRole('checkbox', { name: `Select Question prompt number ${n}`, exact: true }).check()
  await dialog.getByRole('button', { name: 'Approve', exact: true }).click()
  await expect.poll(() => approvals, { timeout: 30000 }).toHaveLength(1)
  expect(approvals[0].markReviewed).toBe(true)
  expect(approvals[0].questions.map(q => q.id).sort()).toEqual(['q0', 'q2'])
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(3, { timeout: 15000 })
})
