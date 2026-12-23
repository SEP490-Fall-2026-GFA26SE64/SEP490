import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

/**
 * FR-04.07 Monitor employee development (L&D Manager). Runs against the isolated development Compose stack:
 *   SYSTEM_TEST_BASE_URL=http://127.0.0.1:28088 npx playwright test --config=playwright.system.config.ts FR-04-07-ld-employee-development
 * Uses only the public development fixture accounts documented in DEV-DEMO.md.
 */
const password = process.env.WORKSPACE_DEVELOPMENT_PASSWORD ?? 'Workspace-Development-490!'
const ld = 'ld@workspace.dev.invalid', employee = 'employee@workspace.dev.invalid'
const shots = 'test-results/FR-04-07'

async function login(page: Page, email: string, fixturePassword = password) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(fixturePassword)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await waitForWorkspaceEntry(page)
  await expect(page.getByRole('button', { name: 'User actions menu', exact: true })).toBeVisible({ timeout: 30_000 })
}
async function csrf(request: APIRequestContext) {
  const value = await (await request.get('/api/v1/workspace-auth/csrf')).json() as { headerName: string; token: string }
  return { [value.headerName]: value.token }
}
type Report = { employees: { accountId: string; fullName: string; email: string; departmentId: string | null; target: unknown }[] }

// The richer dashboard scrolls vertically by design; it must never overflow horizontally.
async function fitsLaptop(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement
    const dashboard = document.querySelector('.ld-dashboard')
    if (!dashboard) return Infinity
    let overflow = Math.max(root.scrollWidth - innerWidth, dashboard.scrollWidth - dashboard.clientWidth)
    for (let el = dashboard.parentElement; el; el = el.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) overflow = Math.max(overflow, el.scrollWidth - el.clientWidth)
    }
    return overflow
  })).toBeLessThanOrEqual(0)
}

test.describe.configure({ mode: 'serial' })

test('FR-04.07 isolated rankings preserve filters and fit laptop and mobile layouts', async ({ page }) => {
  test.setTimeout(120_000)
  const department = 'aa000000-0000-0000-0000-000000000001', position = 'bb000000-0000-0000-0000-000000000001'
  const employees = [1, 2].map(n => ({ accountId: `person-${n}`, fullName: `Person ${n}`, active: true,
    departmentId: n === 1 ? department : null, departmentName: n === 1 ? 'Engineering' : null,
    jobPositionId: position, jobPositionName: 'Engineer', assessments: { attempts: 0, finalized: 0, inProgress: 0, baselineFinalized: 0, passedGroups: 0, totalGroups: 0 },
    evidence: { achievedLevels: 0, needReview: 0, completedModules: 0 } }))
  const skills = Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, name: `Skill ${i}`, holders: i % 2, levels: { FOUNDATION: i % 2 }, missing: i === 2 ? 1 : 0,
    holderList: i % 2 ? [{ accountId: 'person-1', levels: ['FOUNDATION'] }] : [], belowTarget: i === 2 ? ['person-1'] : [] }))
  const competencies = [{ id: 'c1', name: 'Engineering craft', skillIds: ['s0', 's1', 's2'] }, { id: 'c2', name: 'Delivery', skillIds: ['s3', 's4', 's5'] }]
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route(/\/api\/v1\//, async route => {
    const url = new URL(route.request().url()), path = url.pathname
    if (path.endsWith('/workspace-auth/current')) return route.fulfill({ json: { roles: ['LD_MANAGER'], accountId: 'ld', organizationId: 'fixture', email: 'ld@example.test', fullName: 'Manager', stage: 'COMPLETE', workspaceReady: true, workspaceSlug: 'preview' } })
    if (path.endsWith('/subscription/access')) return route.fulfill({ json: {} })
    if (path.endsWith('/organizations/fixture/subscription')) return route.fulfill({ json: { organizationId: 'fixture', organizationName: 'Preview', workspaceStatus: 'ACTIVE', subscriptionStatus: 'ACTIVE', current: null, scheduled: null, usedSeats: 2, allocatedSeats: 2, admissionLimit: 2, paymentHistory: [] } })
    if (path.endsWith('/development/employees')) return route.fulfill({ json: { generatedAt: '2026-12-09T01:00:00Z', employees } })
    if (path.endsWith('/development/competency')) {
      expect(url.searchParams.get('department')).toBe(department)
      expect(url.searchParams.get('jobPosition')).toBe(position)
      return route.fulfill({ json: { employees: 1, withoutTargetData: 0, requirements: 3, fulfilled: 2, skills, competencies } })
    }
    return route.fulfill({ status: 404, json: { code: 'NOT_FOUND' } })
  })
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => localStorage.setItem('app_language', 'vi'))
  await page.goto(`/workspace/preview/ld-manager/dashboard?department=${department}&jobPosition=${position}`)
  await expect(page.getByRole('region', { name: 'Chỉ số phát triển chính' })).toBeVisible({ timeout: 30_000 })
  await fitsLaptop(page)
  await page.getByRole('tab', { name: 'Năng lực & kỹ năng' }).click()
  const map = page.getByRole('group', { name: 'Bản đồ độ phủ competency và kỹ năng' })
  await expect(map.getByRole('button', { name: /^Skill \d:/ })).toHaveCount(6)
  await expect(map.getByRole('button', { name: /^Engineering craft:/ })).toBeVisible()
  await map.getByRole('button', { name: /^Skill 1:/ }).click()
  const details = page.getByRole('complementary', { name: 'Chi tiết độ phủ' })
  await expect(details.getByRole('region', { name: 'Nhân viên có kỹ năng này' }).getByRole('link', { name: /Person 1/ })).toHaveAttribute('href', /\/ld-manager\/employees\/person-1$/)
  await fitsLaptop(page)
  await page.screenshot({ path: `${shots}/isolated-skills.png` })
  // Zoom controls, wheel zoom and search all drive the same map viewport.
  const zoomValue = page.locator('.ld-comp-zoom-value')
  await expect(zoomValue).toHaveText('100%')
  await page.getByRole('button', { name: 'Phóng to' }).click()
  await expect(zoomValue).toHaveText('140%')
  await map.scrollIntoViewIfNeeded()
  await map.hover({ position: { x: 200, y: 200 } })
  const box = (await map.boundingBox())!
  await page.mouse.wheel(0, -200)
  await expect(zoomValue).toHaveText('168%')
  await page.mouse.down(); await page.mouse.move(box.x + 280, box.y + 240, { steps: 5 }); await page.mouse.up()
  await expect(page.locator('.ld-comp-zoom')).toHaveAttribute('style', /translate\((?!0px, 0px)/)
  await page.getByRole('button', { name: 'Đặt lại thu phóng' }).click()
  await expect(zoomValue).toHaveText('100%')
  await page.getByRole('combobox', { name: 'Tìm competency hoặc kỹ năng' }).click()
  await page.getByRole('textbox', { name: 'Nhập tên...' }).fill('skill 4')
  await expect(page.getByRole('option')).toHaveCount(1)
  await page.getByRole('option', { name: /Skill 4/ }).click()
  await expect(details.getByRole('heading', { name: 'Skill 4' })).toBeVisible()
  await expect(zoomValue).toHaveText('240%')
  await expect(map.locator('text').filter({ hasText: /^Skill 4$/ })).toBeVisible()
  await page.screenshot({ path: `${shots}/isolated-search-zoom.png` })
  await page.getByRole('button', { name: 'Đặt lại thu phóng' }).click()
  await map.getByRole('button', { name: /^Skill 2:/ }).click()
  await expect(details.getByRole('region', { name: 'Chưa đạt cấp độ mục tiêu' }).getByRole('link', { name: /Person 1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Bản đồ nhiệt' }).click()
  await expect(page.locator('.ld-heat-skill')).toHaveCount(6)
  await page.getByRole('combobox', { name: 'Xếp hạng kỹ năng theo' }).click()
  await page.getByRole('option', { name: 'Nhiều người chưa đạt mục tiêu nhất' }).click()
  await expect(page.locator('.ld-heat-skill')).toHaveText(['Skill 2'])
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: `${shots}/isolated-mobile.png`, fullPage: true })
  expect(errors).toEqual([])
})

test('FR-04.07 setup: the employee chooses a real target role through the employee API', async ({ page }) => {
  test.setTimeout(120_000)
  await login(page, employee)
  const request = page.request
  const current = await (await request.get('/api/v1/employee/target-role-selection')).json() as { selection: { selectionId: string } | null }
  if (current.selection) return
  const roles = await (await request.get('/api/v1/employee/target-roles')).json() as { id: string; levels: { id: string }[] }[]
  expect(roles.length).toBeGreaterThan(0)
  for (const role of roles) for (const level of [...role.levels].reverse()) {
    const response = await request.put('/api/v1/employee/target-role-selection', { headers: { ...(await csrf(request)), 'Idempotency-Key': crypto.randomUUID() },
      data: { roleId: role.id, levelId: level.id, expectedCurrentSelectionId: null } })
    if (response.ok()) return
  }
  throw new Error('No selectable target role/level for the development employee')
})

test('FR-04.07 an Employee cannot read the L&D development report', async ({ page }) => {
  test.setTimeout(90_000)
  await login(page, employee)
  expect((await page.request.get('/api/v1/ld/development/employees')).status()).toBe(403)
  expect((await page.request.get('/api/v1/ld/development/competency')).status()).toBe(403)
})

test('FR-04.07 dashboard shows numbers and charts only, from the real report', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1366, height: 768 })
  await login(page, ld)
  const errors: string[] = []
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  const report = await (await page.request.get('/api/v1/ld/development/employees')).json() as Report
  expect(report.employees.length).toBeGreaterThan(0)
  await page.goto('/ld-manager/dashboard')
  const nav = page.getByRole('navigation', { name: 'Portal feature tabs' })
  await expect(nav.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute('aria-current', 'page', { timeout: 45_000 })
  await expect(nav.getByRole('link', { name: 'Employees', exact: true })).toHaveAttribute('href', /\/ld-manager\/employees$/)
  await expect(nav.getByRole('link', { name: 'Team Matrix' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Development dashboard' })).toBeVisible()
  const kpis = page.getByRole('region', { name: 'Key development indicators' })
  await expect(kpis.getByText(String(report.employees.length),   { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('img', { name: 'Development status distribution' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('list', { name: 'Development funnel' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Status by department' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pathway steps by department' })).toBeVisible()
  await expect(page.getByText('Avg. pathway progress')).toHaveCount(0)
  await expect(nav.getByRole('link', { name: 'Knowledge Graph' })).toHaveAttribute('href', /\/ld-manager\/knowledge-graph$/)
  for (const id of ['pipeline', 'departments', 'pathways', 'roles']) await expect(page.getByTestId(`section-${id}`)).toBeVisible()
  await page.getByRole('combobox', { name: 'Show section' }).click()
  await page.getByRole('option', { name: /Pathway/ }).first().click()
  await expect(page).toHaveURL(/section=pathways/)
  await expect(page.getByTestId('section-pathways')).toBeVisible()
  await expect(page.getByTestId('section-pipeline')).toHaveCount(0)
  await page.screenshot({ path: `${shots}/dashboard-section-pathways.png`, fullPage: true })
  await page.getByRole('combobox', { name: 'Show section' }).click()
  await page.getByRole('option', { name: 'All sections' }).click()
  await expect(page.getByTestId('section-pipeline')).toBeVisible()
  await fitsLaptop(page)
  await expect(page.getByRole('table')).toHaveCount(0)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${shots}/dashboard-desktop.png`, fullPage: true })
  await page.route('**/ld/development/competency', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 'DEPENDENCY_UNAVAILABLE' }) }), { times: 1 })
  await page.getByRole('tab', { name: 'Competency & skills' }).click()
  await expect(page.getByText('Cannot load competency data')).toBeVisible()
  const competency = page.waitForResponse(r => r.url().includes('/ld/development/competency') && r.status() === 200)
  await page.getByRole('button', { name: 'Retry' }).click()
  const data = await (await competency).json() as { requirements: number; skills: { name: string; holders: number; holderList: unknown[] }[] }
  if (!data.skills.length && !data.requirements) {
    // An organization without recognized skills or targets shows the explicit empty state instead of the map.
    await expect(page.getByText('No recognized skills or target requirements yet.')).toBeVisible()
  } else {
    await expect(page.getByRole('heading', { name: 'Competency & skill coverage' })).toBeVisible()
    await fitsLaptop(page)
    const held = data.skills.find(skill => skill.holders > 0)
    if (held) {
      // Clicking a skill on the coverage map lists the employees holding it, from the real report.
      await page.getByRole('group', { name: 'Competency and skill coverage map' }).getByRole('button', { name: new RegExp(`^${held.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`) }).first().click()
      const holders = page.getByRole('complementary', { name: 'Coverage details' }).getByRole('region', { name: 'Employees with this skill' })
      await expect(holders.getByRole('link')).toHaveCount(held.holderList.length)
    }
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${shots}/skills-desktop.png`, fullPage: true })
    await page.getByRole('button', { name: 'Heatmap' }).click()
    await page.getByRole('combobox', { name: 'Rank skills by' }).click()
    await page.getByRole('option', { name: 'Most people below target' }).click()
    await page.screenshot({ path: `${shots}/skills-heatmap-desktop.png`, fullPage: true })
  }
  await page.getByRole('tab', { name: 'Overview', exact: true }).click()
  // Selecting a chart segment opens the matching filtered employee list.
  await page.getByRole('heading', { name: 'Development status' }).locator('xpath=ancestor::article').getByRole('button').first().click()
  await expect(page).toHaveURL(/\/ld-manager\/employees\?status=/)
  expect(errors.filter(text => !text.includes('favicon') && !text.includes('503'))).toEqual([])
})

test('FR-04.07 the knowledge graph opens from the L&D manager portal', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1366, height: 768 })
  await login(page, ld)
  await page.goto('/ld-manager/dashboard')
  const nav = page.getByRole('navigation', { name: 'Portal feature tabs' })
  await nav.getByRole('link', { name: 'Knowledge Graph' }).click({ timeout: 45_000 })
  await expect(page).toHaveURL(/\/ld-manager\/knowledge-graph$/)
  await expect(nav.getByRole('link', { name: 'Knowledge Graph' })).toHaveAttribute('aria-current', 'page', { timeout: 45_000 })
  await expect(page.getByText('Your authenticated role cannot enter this workspace.')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 45_000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${shots}/ld-knowledge-graph.png` })
})

test('FR-04.07 employee list filters and opens a detailed development profile', async ({ page }) => {
  test.setTimeout(150_000)
  await login(page, ld)
  const errors: string[] = [], failed: string[] = []
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', response => { if (response.url().includes('/api/v1/ld/development') && !response.ok()) failed.push(response.url() + ' ' + response.status()) })
  const report = await (await page.request.get('/api/v1/ld/development/employees')).json() as Report
  await page.goto('/ld-manager/team-matrix')
  await expect(page).toHaveURL(/\/ld-manager\/employees$/, { timeout: 45_000 })
  await expect(page.getByRole('heading', { name: 'Employees', level: 1 })).toBeVisible({ timeout: 45_000 })
  const rows = page.getByTestId('ld-employee-row')
  await expect(rows).toHaveCount(Math.min(10, report.employees.length))
  await page.screenshot({ path: `${shots}/employees-desktop.png`, fullPage: true })

  await page.getByRole('textbox', { name: 'Search employees' }).fill('no-such-employee-zz')
  await expect(page.getByText('No employees match these filters')).toBeVisible()
  await page.getByRole('button', { name: 'Reset filters' }).first().click()
  await expect(rows).toHaveCount(Math.min(10, report.employees.length))

  const departmentId = report.employees.find(item => item.departmentId)?.departmentId
  if (departmentId) {
    await page.goto('/ld-manager/employees?department=' + encodeURIComponent(departmentId))
    await expect(rows).toHaveCount(report.employees.filter(item => item.departmentId === departmentId).length, { timeout: 45_000 })
  }

  const chosen = report.employees.find(item => item.email === employee) ?? report.employees[0]
  await page.goto('/ld-manager/employees')
  await expect(rows.first()).toBeVisible({ timeout: 45_000 })
  await rows.filter({ hasText: chosen.fullName }).first().click()
  await expect(page).toHaveURL(new RegExp('/ld-manager/employees/' + chosen.accountId))
  await expect(page.getByRole('heading', { name: chosen.fullName, level: 1 })).toBeVisible({ timeout: 30_000 })
  const detail = await (await page.request.get('/api/v1/ld/development/employees/' + chosen.accountId)).json() as { competency: { data: unknown }; employee: { target: unknown } }
  if (detail.competency.data) await expect(page.getByTestId('ld-competency-profile')).toBeVisible()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${shots}/detail-competency.png`, fullPage: true })
  for (const [tab, expected] of [['Skill gaps', /Open skill gaps|No open skill gaps|target role yet/], ['Learning pathway', /pathway/i], ['Assessment outcomes', /assessment/i], ['Achievements', /achievement/i]] as const) {
    await page.getByRole('tab', { name: new RegExp(tab) }).click()
    await expect(page.getByRole('tabpanel')).toContainText(expected)
    await page.waitForTimeout(1000)
    await page.screenshot({ path: `${shots}/detail-${tab.toLowerCase().replace(/\s+/g, '-')}.png`, fullPage: true })
  }
  await page.getByRole('link', { name: 'Back to employees' }).click()
  await expect(page).toHaveURL(/\/ld-manager\/employees$/)

  expect((await page.request.get('/api/v1/ld/development/employees/' + crypto.randomUUID())).status()).toBe(404)
  expect(failed).toEqual([])
  expect(errors.filter(text => !text.includes('favicon'))).toEqual([])
})

test('FR-04.07 mobile layout keeps list and detail usable', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, ld)
  await page.goto('/ld-manager/employees')
  await expect(page.getByTestId('ld-employee-row').first()).toBeVisible({ timeout: 45_000 })
  await page.screenshot({ path: `${shots}/employees-mobile.png`, fullPage: true })
  await page.getByTestId('ld-employee-row').first().click()
  await expect(page.getByRole('link', { name: 'Back to employees' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('tab', { name: /Competency profile/ })).toBeVisible({ timeout: 45_000 })
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${shots}/detail-mobile.png`, fullPage: true })
  await page.goto('/ld-manager/dashboard')
  await expect(page.getByRole('heading', { name: 'Development dashboard' })).toBeVisible({ timeout: 45_000 })
  await expect(page.getByRole('region', { name: 'Key development indicators' })).toBeVisible({ timeout: 45_000 })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${shots}/dashboard-mobile.png`, fullPage: true })
})

test('FR-04.07 Lotus Digital competency and combined scope at laptop and phone sizes', async ({ page }) => {
  const email = process.env.LOTUS_LD_EMAIL, pass = process.env.LOTUS_DEMO_PASSWORD
  test.skip(!email || !pass, 'Set Lotus Digital local demo fixture credentials')
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1366, height: 768 })
  await login(page, email!, pass!)
  await page.goto('/ld-manager/dashboard')
  await expect(page.getByRole('region', { name: 'Key development indicators' })).toBeVisible({ timeout: 45_000 })
  await fitsLaptop(page)
  await page.screenshot({ path: `${shots}/lotus-overview.png` })
  const { employees } = await (await page.request.get('/api/v1/ld/development/employees')).json() as {
    employees: { departmentId: string | null; jobPositionId: string | null }[] }
  const member = employees.find(e => e.departmentId && e.jobPositionId)
  expect(member).toBeTruthy()
  const scope = new URLSearchParams({ department: member!.departmentId!, jobPosition: member!.jobPositionId! })
  await page.goto('/ld-manager/dashboard?' + scope)
  const response = page.waitForResponse(r => r.url().includes('/ld/development/competency?'), { timeout: 45_000 })
  await page.getByRole('tab', { name: 'Competency & skills' }).click()
  const result = await response
  expect(result.status()).toBe(200)
  const data = await result.json() as { employees: number }
  expect(data.employees).toBe(employees.filter(e => e.departmentId === member!.departmentId && e.jobPositionId === member!.jobPositionId).length)
  await expect(page.getByRole('heading', { name: 'Competency & skill coverage' })).toBeVisible()
  await fitsLaptop(page)
  await page.screenshot({ path: `${shots}/lotus-skills.png` })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Heatmap' }).click()
  await page.getByRole('combobox', { name: 'Rank skills by' }).click()
  await page.getByRole('option', { name: 'Least widely held' }).click()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: `${shots}/lotus-mobile.png`, fullPage: true })
})
