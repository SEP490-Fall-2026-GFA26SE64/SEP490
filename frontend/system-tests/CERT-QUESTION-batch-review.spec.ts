import { expect, test, type Page } from '@playwright/test'

// Real L&D batch review of certificates and questions with isolated HTTP: a list first, View opens one beside it.
const skill = 'Containerizing Services with Docker', at = '2026-12-23T07:32:00Z'
const levels = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']
const certificateName = (i: number) => `Docker Certified Associate ${i + 1}: Container Images, Registries and Secure Deployment`
const prompt = (i: number) => `Scenario ${i + 1}: the security team rejects an image that is 780 MB, contains Maven and the source code, and runs as root. What should you change first?`
const drafts = levels.map((knowledgeLevel, i) => ({ id: `c0de2681-41f0-4246-b2f6-c0078931acc${i}`, revision: 1, state: 'SUBMITTED', skillName: skill, authorId: 'expert', reviewerId: null, reason: '', definitionId: null, updatedAt: at, input: { skillId: 'skill', knowledgeLevel, name: certificateName(i), description: 'Shows the learner can build, scan and run container images.\n'.repeat(30), referenceUrl: 'https://example.com/docker', expectedSkillVersion: '1', replacesDefinitionId: null } }))
const questions = levels.map((knowledgeLevel, i) => ({ id: `q${i}`, code: `Q-CE05493${i}-07A3-42DB-811E-A1D0BE267D50`, owner: 'expert', revision: 1, retired: false, request: null, versions: [{ id: `v${i}`, number: 1, state: 'SUBMITTED', editedAt: at, submittedAt: at, reviewedAt: null, content: { prompt: prompt(i), options: ['Use a multi-stage build and a non-root user', 'Add more memory', 'Rename the image', 'Publish it to another registry'].map(option => `${option}. `.repeat(6)), correctAnswer: 0, skillId: 'skill', skillName: skill, knowledgeLevel, mandatory: false, explanation: 'A multi-stage build leaves the tools and source code out of the final image.' } }] }))

async function open(page: Page, kind: string, width: number) {
  await page.setViewportSize({ width, height: 850 })
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated' } })
    if (path.endsWith('/viewed')) return route.fulfill({ json: drafts.find(draft => path.includes(draft.id)) })
    if (path.endsWith('/certificate-definitions')) return route.fulfill({ json: { manager: true, skills: [{ skillId: 'skill', skillCode: 'DOCKER', skillName: skill, version: '1', levels }], experts: [{ id: 'expert', name: 'David Thompson' }], published: [], drafts } })
    if (path.endsWith('/question-bank/session')) return route.fulfill({ json: { maxImportRows: 500, maxImportBytes: 10485760, actor: { id: 'manager', organization: 'org', role: 'LD_MANAGER' }, skills: [{ id: 'skill', name: skill, code: 'DOCKER' }], experts: [{ id: 'expert', name: 'David Thompson' }], people: [{ id: 'expert', name: 'David Thompson' }], knowledge: [] } })
    if (path.endsWith('/question-bank')) return route.fulfill({ json: { id: 'bank', name: 'Bank', history: [], questions } })
    if (path.endsWith('/session')) return route.fulfill({ json: { id: 'manager', organizationId: 'org', roles: ['LD_MANAGER'] } })
    return route.fulfill({ json: [] })
  })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto(`/system-tests/support/import-review.html?kind=${kind}&manager`)
}

const screens = [
  { kind: 'certificates', unit: 'certificate', back: 'Reject', name: certificateName(1), shown: 'Intermediate' },
  { kind: 'question', unit: 'question', back: 'Return with reason', name: prompt(1), shown: 'Correct answer' },
]
for (const { kind, unit, back, name, shown } of screens) for (const width of [1440, 1100, 390]) test(`${kind}: list first, then one opens on View, ${width}px`, async ({ page }, info) => {
  await open(page, kind, width)
  await page.getByRole('button', { name: /^Batch approve \(3\)/ }).click()
  const dialog = page.getByRole('dialog', { name: `Batch approve ${unit}s` }), preview = dialog.getByTestId('batch-review-preview')
  await expect(dialog.getByTestId('batch-review-row')).toHaveCount(3)
  await expect(preview).toBeHidden()
  await expect(dialog.getByText('3 selected · 0/3 reviewed')).toBeVisible()
  await page.screenshot({ path: info.outputPath(`${kind}-list-${width}.png`), animations: 'disabled' })

  await dialog.getByRole('button', { name: `View ${name}`, exact: true }).click()
  await expect(preview.getByText(shown, { exact: true })).toBeVisible()
  await expect(dialog.getByText('3 selected · 1/3 reviewed')).toBeVisible()
  const decisions = [preview.getByRole('button', { name: back, exact: true }), preview.getByRole('button', { name: `Approve this ${unit}`, exact: true })]
  for (const button of decisions) await expect(button).toBeInViewport({ ratio: 1 })
  expect(await preview.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  await page.screenshot({ path: info.outputPath(`${kind}-view-${width}.png`), animations: 'disabled' })
  if (width >= 1024) {
    // Long content scrolls under the name and the decision buttons, which stay in place.
    const body = preview.locator('.overflow-y-auto').first(), before = await decisions[1].boundingBox()
    const scrolled = await body.evaluate(node => { node.scrollTop = node.scrollHeight; return node.scrollTop })
    expect(scrolled).toBeGreaterThan(0)
    expect(await decisions[1].boundingBox()).toEqual(before)
  }

  await dialog.getByRole('button', { name: `Hide ${name}`, exact: true }).click()
  await expect(preview).toBeHidden()
  await expect(dialog.getByText('3 selected · 1/3 reviewed')).toBeVisible()
})
