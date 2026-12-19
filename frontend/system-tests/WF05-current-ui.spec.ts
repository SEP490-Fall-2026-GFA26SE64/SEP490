import { expect, test, type Page } from '@playwright/test'
import { rawUiAttempt, submissionId, uiAttempt, uiPathway } from './support/wf05UiFixtures'

// Real production components/styles with isolated HTTP responses. These are browser UI integration checks,
// separate from EVIDENCE-WF05-system-tests, which requires the actual isolated application and database.
async function fixture(page: Page) {
  const state = { plan: uiPathway(), failure: 0, historyFailure: false, outcome: 'failed' as 'failed' | 'passed' | 'active', total: 1, delay: false }
  let releaseRead = () => {}
  const readGate = new Promise<void>(resolve => { releaseRead = resolve })
  const unexpected: string[] = [], errors: string[] = [], writes: { path: string; body: Record<string, unknown>; key: string | undefined }[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('Failed to load resource')) errors.push(message.text()) })
  const certificateAttempt = () => rawUiAttempt(uiAttempt({ selectionId: state.plan.selectionId, selectionRevision: 4, stepId: 'concurrency', certificateSubmissionId: submissionId }, state.outcome, 'certificate-paper'))
  await page.route('**/api/v1/**', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname
    if (request.method() !== 'GET') {
      writes.push({ path, body: request.postDataJSON(), key: request.headers()['idempotency-key'] })
      if (path.endsWith('/baseline-attempts')) return route.fulfill({ json: certificateAttempt() })
      unexpected.push(request.method() + ' ' + path); return route.fulfill({ status: 501, json: { code: 'UNEXPECTED_MUTATION' } })
    }
    if (path.endsWith('/workspace-auth/csrf')) return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'isolated-ui-token' } })
    if (path === `/api/v1/employee/pathways/${state.plan.requestId}/complete-remaining`) return route.fulfill({ json: { phase: 'IDLE', detail: '' } })
    if (path.endsWith('/bypassed-gaps')) return route.fulfill({ json: [] })
    if (path.endsWith('/employee/pathway') || path.endsWith('/pathways/archive-fixture')) {
      if (state.delay) await readGate
      return route.fulfill(state.failure ? { status: state.failure, json: { code: state.failure === 403 ? 'FORBIDDEN' : 'DEPENDENCY_UNAVAILABLE' } } : { json: state.plan })
    }
    if (path.endsWith('/baseline-attempts/history')) {
      const moduleId = url.searchParams.get('moduleId')!
      const stepId = moduleId === 'foundation' ? 'java-foundation' : 'java-advanced'
      return route.fulfill({ json: [rawUiAttempt(uiAttempt({ selectionId: state.plan.selectionId, selectionRevision: 4, stepId, moduleId, moduleRevision: 1 }, moduleId === 'advanced-B' ? 'failed' : 'passed', moduleId + '-paper'))] })
    }
    if (path.endsWith('/skill-scope/history')) {
      if (state.historyFailure) return route.fulfill({ status: 503, json: { code: 'DEPENDENCY_UNAVAILABLE' } })
      const moduleId = url.searchParams.get('moduleId')
      const scopedAttempt = moduleId ? rawUiAttempt(uiAttempt({ selectionId: state.plan.selectionId, selectionRevision: 4, stepId: 'java-advanced', moduleId, moduleRevision: 1 }, 'failed', moduleId + '-paper')) : certificateAttempt()
      return route.fulfill({ json: { scope: { skillId: moduleId ? 'java' : url.searchParams.get('skillId'), knowledgeLevel: moduleId ? 'ADVANCED' : url.searchParams.get('knowledgeLevel'), skillVersion: 'v1' },
        items: [scopedAttempt], activeAttempts: !moduleId && state.outcome === 'active' ? [certificateAttempt()] : [], totalAttempts: state.total,
        unresolvedAttempts: 0, page: 0, pageSize: 20, hasMore: false, previousAttemptId: 'certificate-paper', maxAttempts: 10,
        retakeAvailableAt: null, policyIssue: null, observedAt: '2026-12-11T00:00:00Z' } })
    }
    if (path.endsWith('/baseline-attempts/certificate-paper')) return route.fulfill({ json: certificateAttempt() })
    if (path.endsWith('/certificate-submissions')) {
      const step = state.plan.steps[2]
      return route.fulfill({ json: [{ id: submissionId, requestId: state.plan.requestId, stepId: step.id, learnerId: 'fixture-learner', learnerName: 'Fixture learner', revision: 2,
        status: step.certificateProgress!.status, requirement: step.requirement, certificate: step.certificate, evidenceKind: 'LINK', link: 'https://example.test/submitted-proof',
        filename: null, mediaType: null, byteSize: null, submittedAt: '2026-12-11T00:00:00Z', replacesSubmissionId: null,
        decision: step.certificateProgress!.status === 'APPROVED' ? { decision: 'APPROVED', reason: '', expertId: 'fixture-expert', decidedAt: '2026-12-11T00:01:00Z' } : null }] })
    }
    unexpected.push('GET ' + path); return route.fulfill({ status: 501, json: { code: 'UNEXPECTED_READ' } })
  })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const open = async (query = '') => page.goto('/system-tests/support/wf05-current.html' + query)
  const clean = () => { expect(unexpected).toEqual([]); expect(errors).toEqual([]) }
  return { state, writes, open, clean, releaseRead }
}
const graph = (page: Page) => page.getByRole('region', { name: 'Interactive Roadmap' })
const timeline = (page: Page) => page.getByRole('complementary', { name: 'Adaptive Timeline' })
async function certificateDetails(page: Page) {
  await graph(page).getByRole('button', { name: /^Concurrency ·/ }).click()
  await graph(page).getByRole('button', { name: /Certificate Concurrency Certificate/ }).click()
  return page.getByRole('dialog', { name: 'Concurrency Certificate', exact: true })
}

for (const width of [1440, 390]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
    test('slow pathway read shows loading and cannot expose learning or assessment actions', async ({ page }) => {
      const f = await fixture(page); f.state.delay = true; await f.open()
      await expect(page.getByRole('status').filter({ hasText: /Loading/ }).first()).toBeVisible()
      await expect(graph(page).locator('.employee-graph-node')).toHaveCount(0)
      await expect(page.getByRole('button', { name: /Skill Assessment/ })).toHaveCount(0)
      expect(f.writes).toEqual([])
      f.releaseRead(); await expect(graph(page).getByRole('button', { name: /^Java ·/ })).toBeVisible()
      f.clean()
    })
    test('Skills group levels/progress; graph toggles but timeline always reopens; alternatives retain exact status', async ({ page }, info) => {
      const f = await fixture(page); await f.open()
      // The ordinary fixture Employee has helper access without an email/organization allowlist.
      await expect(page.getByRole('button', { name: 'Complete remaining requirements', exact: true })).toBeEnabled()
      const java = graph(page).getByRole('button', { name: /^Java ·/ })
      await expect(java).toHaveCount(1); await expect(java).toContainText('1/2')
      await java.click(); await expect(java).toHaveAttribute('aria-expanded', 'true')
      await java.click(); await expect(java).toHaveAttribute('aria-expanded', 'false')
      const jump = timeline(page).getByRole('button', { name: /Java/ }).first()
      await jump.click(); await jump.click(); await expect(java).toHaveAttribute('aria-expanded', 'true')
      await expect(java).toBeInViewport()
      await graph(page).getByRole('button', { name: /Required knowledge level Advanced/ }).click()
      const a = graph(page).getByRole('button', { name: /Module Java advanced-A/ }), b = graph(page).getByRole('button', { name: /Module Java advanced-B/ })
      await expect(a).toContainText('Assessment passed'); await expect(b).toContainText('Assessment not passed')
      await b.click(); await expect(page.getByRole('dialog')).toContainText('Java advanced-B')
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Retake Skill Assessment', exact: true })).toBeEnabled()
      await page.screenshot({ path: info.outputPath('grouped-skill-details.png'), fullPage: true })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(f.writes).toEqual([]); f.clean()
    })
    test('approved certificate has separate assessment status, direct retake, history and exact command after explicit click', async ({ page }, info) => {
      const f = await fixture(page); await f.open(); const dialog = await certificateDetails(page)
      await expect(dialog.getByText('Assessment not passed', { exact: true })).toBeVisible()
      const retake = dialog.getByRole('button', { name: 'Retake Skill Assessment', exact: true })
      await expect(retake).toBeEnabled(); expect(f.writes).toEqual([])
      await dialog.getByRole('button', { name: 'Assessment history', exact: true }).click()
      const history = page.getByRole('dialog', { name: 'Shared assessment history' }); await expect(history.getByRole('link', { name: 'View result' })).toHaveCount(1)
      await history.getByRole('button', { name: 'Close', exact: true }).click()
      await page.screenshot({ path: info.outputPath('certificate-retake.png'), fullPage: true })
      await retake.click(); await expect(page.getByRole('heading', { name: /Assessment navigation reached/ })).toBeVisible()
      expect(f.writes).toHaveLength(1); expect(f.writes[0].key).toBeTruthy()
      expect(f.writes[0].body).toMatchObject({ purpose: 'SKILL_ASSESSMENT', expectedSelectionId: f.state.plan.selectionId,
        expectedSelectionRevision: 4, stepId: 'concurrency', certificateSubmissionId: submissionId, previousAttemptId: 'certificate-paper' })
      expect(f.writes[0].body).not.toHaveProperty('moduleId', expect.any(String)); f.clean()
    })
    test('pending evidence and exhausted allowance cannot start; reload shows updated stored assessment state', async ({ page }, info) => {
      const f = await fixture(page); f.state.plan.steps[2].certificateProgress!.status = 'PENDING'; await f.open()
      let dialog = await certificateDetails(page); await expect(dialog.getByRole('button', { name: /Skill Assessment/ })).toHaveCount(0)
      f.state.plan.steps[2].certificateProgress!.status = 'APPROVED'; f.state.total = 10; await page.reload()
      dialog = await certificateDetails(page); await expect(dialog.getByRole('button', { name: 'Retake Skill Assessment', exact: true })).toBeDisabled()
      f.state.outcome = 'passed'; f.state.plan.steps[2].state = 'FULFILLED'; f.state.plan.steps[2].fulfilledEvidenceId = 'certificate-evidence'; await page.reload()
      dialog = await certificateDetails(page); await expect(dialog.getByText('Assessment passed', { exact: true })).toBeVisible()
      await page.screenshot({ path: info.outputPath('certificate-fulfilled.png'), fullPage: true })
      expect(f.writes).toEqual([]); f.clean()
    })
    test('history failure remains unavailable; archive is read-only', async ({ page }) => {
      const f = await fixture(page); f.state.historyFailure = true; await f.open()
      let dialog = await certificateDetails(page); await expect(dialog.getByRole('alert').first()).toBeVisible()
      await expect(dialog.getByRole('button', { name: /Retake Skill Assessment|Take Skill Assessment/ })).toHaveCount(0)
      f.state.historyFailure = false; f.state.plan.archived = true; await f.open('?archive=1')
      dialog = await certificateDetails(page); await expect(dialog.getByRole('button', { name: /Skill Assessment/ })).toHaveCount(0)
      expect(f.writes).toEqual([]); f.clean()
    })
    test('failed pathway read has retry feedback; forbidden read never exposes graph or actions', async ({ page }) => {
      const f = await fixture(page); f.state.failure = 503; await f.open()
      await expect(page.getByRole('alert').first()).toBeVisible(); await expect(graph(page).locator('.employee-graph-node')).toHaveCount(0)
      f.state.failure = 0; await page.getByRole('button', { name: /Retry/ }).first().click(); await expect(graph(page)).toBeVisible()
      f.state.failure = 403; await page.reload(); await expect(page.getByRole('alert').first()).toBeVisible(); await expect(graph(page).locator('.employee-graph-node')).toHaveCount(0)
      await expect(page.getByRole('button', { name: /Skill Assessment/ })).toHaveCount(0)
      expect(f.writes).toEqual([]); f.clean()
    })
  })
}
