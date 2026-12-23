import { expect, test } from '@playwright/test'

// Real question directory and styles with isolated HTTP responses: every cell must keep its content inside its own column.
const questions = ['SUBMITTED', 'DRAFT', 'PUBLISHED', 'RETIRED'].map((state, i) => ({
  id: `q${i}`, code: `Q-CE05493${i}-07A3-42DB-811E-A1D0BE267D50`, owner: 'expert', revision: 1, retired: state === 'RETIRED', request: i === 0 ? 'RETIRE' : null,
  versions: [{ id: `v${i}`, number: 1, state: state === 'RETIRED' ? 'PUBLISHED' : state, editedAt: '2026-12-23T07:46:00Z', submittedAt: null, reviewedAt: null, content: { prompt: 'Java OOP & SOLID Principles — Foundation. How should a service receive a replaceable dependency?', options: ['A', 'B', 'C', 'D'], correctAnswer: 1, skillId: 'skill', skillName: 'Java Concurrency & CompletableFuture', knowledgeLevel: 'INTERMEDIATE', mandatory: false, explanation: '' } }],
}))

for (const language of ['en', 'vi']) for (const width of [1280, 1440, 390]) test(`question rows stay inside their columns, ${language} ${width}px`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 })
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated' } })
    if (path.endsWith('/question-bank/session')) return route.fulfill({ json: { maxImportRows: 500, maxImportBytes: 10485760, actor: { id: 'expert', organization: 'org', role: 'DOMAIN_EXPERT' }, skills: [{ id: 'skill', name: 'Java', code: 'JAVA' }], experts: [{ id: 'expert', name: 'David Thompson' }], people: [{ id: 'expert', name: 'David Thompson' }], knowledge: [] } })
    if (path.endsWith('/question-bank')) return route.fulfill({ json: { id: 'bank', name: 'Bank', history: [], questions } })
    return route.fulfill({ json: [] })
  })
  await page.addInitScript(value => localStorage.setItem('app_language', value), language)
  await page.goto('/system-tests/support/import-review.html?kind=question')
  const rows = page.getByTestId('question-row')
  // Retired questions are hidden by default, so they are checked through the status filter.
  await expect(rows).toHaveCount(questions.length - 1)
  const names = language === 'vi' ? ['Chờ duyệt', 'Bản nháp', 'Đã phát hành', 'Ngừng sử dụng'] : ['Pending review', 'Draft', 'Published', 'Retired']
  for (const [i, tone] of ['pending', 'draft', 'published'].entries()) await expect(page.locator(`[data-testid=question-status] [data-tone=${tone}]`)).toHaveText(names[i])
  await rows.first().scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath(`questions-${language}-${width}.png`), animations: 'disabled' })
  const overflowing = () => rows.evaluateAll(items => items.flatMap((row, i) => Array.from(row.children).flatMap((cell, column) => {
    const range = document.createRange(); range.selectNodeContents(cell)
    const style = getComputedStyle(cell), edge = cell.getBoundingClientRect().right - parseFloat(style.paddingRight), over = range.getBoundingClientRect().right - edge
    return over > 1 ? [`row ${i} column ${column} +${Math.round(over)}px: ${cell.textContent?.slice(0, 40)}`] : []
  })))
  expect(await overflowing()).toEqual([])
  await page.getByLabel(language === 'vi' ? 'Lọc trạng thái' : 'Filter status').click()
  await page.getByRole('option', { name: names[3], exact: true }).click()
  await expect(page.locator('[data-testid=question-status] [data-tone=archived]')).toHaveText(names[3])
  expect(await overflowing()).toEqual([])
})
