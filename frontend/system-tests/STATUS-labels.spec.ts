import { expect, test, type Page } from '@playwright/test'

// Real directories with isolated HTTP: every backend state shows its own name and stays inside the status column.
const modules = [
  ['DRAFT', 'Draft', 'Bản nháp', 'draft'], ['SUBMITTED', 'Pending review', 'Chờ duyệt', 'pending'], ['RETURNED', 'Changes requested', 'Cần chỉnh sửa', 'returned'],
  ['PUBLISH_PENDING', 'Awaiting publication', 'Chờ phát hành', 'pending'], ['RELEASED', 'Published', 'Đã phát hành', 'published'],
  ['ARCHIVE_REQUESTED', 'Archive requested', 'Chờ duyệt lưu trữ', 'pending'], ['ARCHIVE_PENDING', 'Archiving', 'Đang lưu trữ', 'pending'], ['ARCHIVED', 'Archived', 'Đã lưu trữ', 'archived'],
]
const certificates = [
  ['DRAFT', 'Draft', 'Bản nháp', 'draft'], ['SUBMITTED', 'Pending review', 'Chờ duyệt', 'pending'], ['REJECTED', 'Changes requested', 'Cần chỉnh sửa', 'returned'],
  ['PUBLISHING', 'Approved · publishing', 'Đã duyệt · đang phát hành', 'pending'], ['PUBLISH_FAILED', 'Action needed', 'Cần xử lý', 'returned'], ['SUPERSEDED', 'Previous version', 'Bản trước', 'archived'], ['PUBLISHED', 'Published', 'Đã phát hành', 'published'],
]
const metadata = { id: 'm', version: '1', status: 'DRAFT', reviewStatus: 'NEEDS_EXPERT_REVIEW', reviewedBy: null, reviewedAt: null }
const documents = modules.map(([state], i) => ({ id: `m${i}`, organizationId: 'org', jobPositionIds: [], createdBy: 'expert', responsibleExpertId: 'expert', createdAt: '2026-12-23T00:00:00Z', lockVersion: 1, everReleased: false, archived: false, releasedRevision: state === 'RELEASED' ? 1 : null, history: [], revisions: [{ number: 1, state, editedBy: 'expert', editedAt: '2026-12-23T00:00:00Z', decidedBy: null, decidedAt: null, feedback: null, payload: { metadata: { ...metadata, id: `m${i}` }, title: `Module ${state}`, moduleType: 'LESSON_AND_PRACTICE', contentUri: 'c', contentType: 'text/markdown', contentVersion: '1.0', duration: 30, knowledgeLevel: 'INTERMEDIATE', teachings: [], content: { id: 'c', title: 'Lesson', markdown: '', contentType: 'text/markdown', contentVersion: '1.0', jobPositionIds: [], createdBy: null, createdAt: '2026-12-23T00:00:00Z', lessons: [{ id: 'l', title: 'Lesson', type: 'TEXT', body: '<p>Body</p>', bodyFormat: 'HTML', durationSeconds: 60 }] } } }] }))
const input = { skillId: 'skill', knowledgeLevel: 'INTERMEDIATE', description: 'Description', referenceUrl: 'https://example.com', expectedSkillVersion: '1', replacesDefinitionId: null }

async function open(page: Page, kind: string, language: string, width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated' } })
    if (path.endsWith('/certificate-definitions')) return route.fulfill({ json: { manager: false, skills: [], experts: [{ id: 'expert', name: 'David Thompson' }], published: [{ ...input, id: 'published', name: 'Certificate PUBLISHED', version: 1 }], drafts: certificates.map(([state], i) => ({ id: `c${i}`, revision: 1, state: state === 'SUPERSEDED' ? 'PUBLISHED' : state, input: { ...input, name: `Certificate ${state}` }, skillName: 'Java Concurrency', authorId: 'expert', reviewerId: null, reason: '', definitionId: state === 'PUBLISHED' ? 'published' : state === 'SUPERSEDED' ? 'old' : null, updatedAt: '2026-12-23T00:00:00Z' })) } })
    if (path.endsWith('/session')) return route.fulfill({ json: { id: 'expert', organizationId: 'org', roles: ['EXPERT'] } })
    if (path.endsWith('/module-list')) return route.fulfill({ json: { items: documents.map(doc => ({ module: doc.revisions[0].payload, authoring: doc })), total: documents.length, page: 1, pageSize: 10 } })
    if (path.endsWith('/modules')) return route.fulfill({ json: { items: documents, total: documents.length, page: 1, pageSize: 10 } })
    return route.fulfill({ json: [] })
  })
  await page.addInitScript(value => localStorage.setItem('app_language', value), language)
  await page.goto(`/system-tests/support/import-review.html?kind=${kind}`)
}

for (const language of ['en', 'vi']) for (const width of [1280, 390]) for (const [kind, states] of [['modules', modules], ['certificates', certificates]] as const) test(`${kind} statuses, ${language} ${width}px`, async ({ page }, info) => {
  await open(page, kind, language, width)
  for (const [state, en, vn, tone] of states) {
    const row = page.getByRole('row').filter({ hasText: new RegExp(`${kind === 'modules' ? 'Module' : 'Certificate'} ${state}(?![A-Z_])`) }).first()
    const badge = row.locator('[data-tone]')
    await expect(badge).toHaveText(language === 'vi' ? vn : en)
    await expect(badge).toHaveAttribute('data-tone', tone)
    const over = await badge.evaluate(node => { const cell = node.closest('td')!, text = document.createRange(); text.selectNodeContents(node); return Math.max(text.getBoundingClientRect().right, node.getBoundingClientRect().right) - (cell.getBoundingClientRect().right - parseFloat(getComputedStyle(cell).paddingRight)) })
    expect(over, state).toBeLessThanOrEqual(1)
  }
  await page.locator('[data-tone]').first().scrollIntoViewIfNeeded()
  await page.screenshot({ path: info.outputPath(`${kind}-${language}-${width}.png`), fullPage: true, animations: 'disabled' })
  if (kind === 'modules') {
    await page.getByRole('row').filter({ hasText: 'Module ARCHIVE_REQUESTED' }).getByRole('button', { name: language === 'vi' ? 'Xem module' : 'View module' }).click()
    await expect(page.getByRole('dialog').locator('[data-tone]').first()).toHaveText(language === 'vi' ? 'Chờ duyệt lưu trữ' : 'Archive requested')
  }
})
