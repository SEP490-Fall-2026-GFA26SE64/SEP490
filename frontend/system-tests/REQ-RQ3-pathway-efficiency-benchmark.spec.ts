import { expect as baseExpect, test, type Page } from '@playwright/test'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

const expect = baseExpect.configure({ timeout: 15000 })
test.setTimeout(120000)

async function ensureBenchmarkRouteReady(page: Page, targetPath: string) {
  await page.goto(process.env.RQ3_REVIEW_PAGE ?? targetPath)
  // The SPA redirects to /login asynchronously; wait for either the login form or the page tabs.
  await page.locator('#workspace-email').or(page.getByRole('tablist')).first().waitFor({ timeout: 120000 })
  if (page.url().includes('/login')) {
    await page.locator('#workspace-email').fill('platform.admin@adaptlearngraph.com')
    await page.locator('#workspace-password').fill('Platform-Admin-490!')
    await page.getByRole('button', { name: /Sign in|Đăng nhập/i }).click()
    await waitForWorkspaceEntry(page)
    await page.goto(process.env.RQ3_REVIEW_PAGE ?? targetPath)
  }
}

test.describe('Experiment 3 (RQ3) Adaptive Pathway Efficiency Benchmark Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app_language', 'vi')
    })
  })

  test('displays 100-profile × 30-replicate RQ3 trajectory comparison, reloads saved results, inspects strata & sensitivity grid, filters individual learner profiles, and passes desktop & mobile layout checks', async ({
    page,
  }, testInfo) => {
    const browserErrors: string[] = []
    const failedFixtureRequests: string[] = []
    page.on('pageerror', (error) => browserErrors.push(error.message))
    page.on('requestfailed', (request) => {
      if (request.url().includes('/fixtures/rq3-samples/')) {
        failedFixtureRequests.push(request.url())
      }
    })

    await ensureBenchmarkRouteReady(page, '/platform-admin/rq3-benchmark')
    await expect(page.locator('main')).toBeVisible()

    // 1. Verify KPI cards and Checkpoint Trajectory Table (0, 10, 20, 30, 40)
    await expect(page.getByText('100 × 30')).toBeVisible()
    await expect(page.getByText('+0.0427').first()).toBeVisible()
    await expect(page.getByText('72 / 27 / 1')).toBeVisible()
    await expect(page.getByTestId('rq3-checkpoint-table')).toBeVisible()
    await expect(page.getByText('0.7067').first()).toBeVisible()
    await expect(page.getByText('0.6128').first()).toBeVisible()
    await expect(page.getByText('0.5701').first()).toBeVisible()

    // 2. The run bar replays the saved run (never a new simulation); all learners keeps the registered aggregate.
    await expect(page.getByTestId('rq3-run-config')).toContainText('không có mô phỏng mới nào được chạy')
    const runBtn = page.getByTestId('rq3-run-button')
    await expect(runBtn).toBeEnabled()
    await expect(runBtn).toHaveText(/Chạy mô phỏng/)
    await runBtn.click()
    await expect(page.getByTestId('rq3-checkpoint-table')).toBeVisible()

    // Exports carry a timestamp so repeated demo downloads never overwrite each other.
    const jsonDownload = page.waitForEvent('download')
    await page.getByTestId('rq3-export-json').click()
    expect((await jsonDownload).suggestedFilename()).toMatch(/^rq3-pilot100-20261125-r2-runtime-parity-web-\d{8}-\d{6}\.json$/)
    const csvDownload = page.waitForEvent('download')
    await page.getByTestId('rq3-export-csv').click()
    expect((await csvDownload).suggestedFilename()).toMatch(/^rq3-pilot100-20261125-r2-runtime-parity-profiles-web-\d{8}-\d{6}\.csv$/)

    // 3. Switch to Tab 2: Strata & Sensitivity Analysis
    await page.getByTestId('rq3-tab-strata').click()
    await expect(page.getByText('HAS_UNACHIEVED_PREREQUISITES')).toBeVisible()
    await expect(page.getByText('ALL_PREREQUISITES_ALREADY_ACHIEVED')).toBeVisible()
    await expect(page.getByText('Primary (η=0.20, λ=0.50, assessment cost 1, budget 40)')).toBeVisible()
    await expect(page.getByTestId('rq3-secondary-outcomes')).toBeVisible()
    await expect(page.getByTestId('rq3-sensitivity-table').getByText('Long horizon (budget 80)')).toBeVisible()
    await expect(page.getByTestId('rq3-sensitivity-table').getByText('Equal initial knowledge control')).toBeVisible()

    // 4. Switch to Tab 3: 100-Profile Trajectory Inspector
    await page.getByTestId('rq3-tab-inspector').click()
    await expect(page.getByText('SYN-76155D6F7B2C').first()).toBeVisible()

    // Test empty search state and reset filter edge case
    const searchInput = page.getByPlaceholder(/Tìm mã hồ sơ|Search profile ID/i)
    await searchInput.fill('NON-EXISTENT-PROFILE-XYZ')
    await expect(
      page.getByText(/Không tìm thấy hồ sơ phù hợp|No learner profiles match/i),
    ).toBeVisible()
    await page.getByRole('button', { name: /Đặt lại bộ lọc|Reset filters/i }).click()
    await expect(page.getByText('SYN-76155D6F7B2C').first()).toBeVisible()

    await page.screenshot({ path: testInfo.outputPath('rq3-desktop.png'), fullPage: false })

    // 5. Verify mobile viewport (390×844) layout
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('rq3-run-button')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('rq3-mobile.png'), fullPage: false })

    expect(browserErrors).toEqual([])
    expect(failedFixtureRequests).toEqual([])
  })

  test('replays one learner step by step for budget 40 and until completion, with three policy lanes', async ({ page }, testInfo) => {
    const browserErrors: string[] = []
    page.on('pageerror', (error) => browserErrors.push(error.message))
    await ensureBenchmarkRouteReady(page, '/platform-admin/rq3-benchmark')
    await expect(page.getByTestId('rq3-run-config')).toBeVisible()

    // Pick learner SYN-76155D6F7B2C, replicate 1, budget 40, then run.
    await page.getByRole('combobox', { name: 'Học viên' }).click()
    await page.getByRole('option', { name: /SYN-76155D6F7B2C/ }).click()
    await page.getByTestId('rq3-run-button').click()
    const replay = page.getByTestId('rq3-learner-replay')
    await expect(replay).toBeVisible()
    for (const lane of ['S0', 'A0', 'S1']) await expect(page.getByTestId(`rq3-lane-${lane}`)).toBeVisible()
    await expect(page.getByTestId('rq3-replay-chart')).toBeVisible()

    // Step once, then jump to the end: the cursor never passes 40 in budget mode and every lane stops.
    await page.getByTestId('rq3-replay-play').click() // pause the auto-play
    await page.getByTestId('rq3-replay-end').click()
    await expect(page.getByTestId('rq3-replay-cursor')).toHaveText(/^(\d+) \/ \1 đơn vị$/)
    const horizon = Number((await page.getByTestId('rq3-replay-cursor').textContent())!.split(' ')[0])
    expect(horizon).toBeLessThanOrEqual(40)
    for (const lane of ['S0', 'A0', 'S1']) await expect(page.getByTestId(`rq3-lane-${lane}`).getByText(/^Dừng: /)).toBeVisible()
    await expect(page.getByTestId('rq3-lane-A0').getByText(/^Học: /).first()).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('rq3-replay-budget40.png'), fullPage: true })

    // Same learner until completion: every lane ends with the pathway released.
    await page.getByRole('combobox', { name: 'Chế độ chạy' }).click()
    await page.getByRole('option', { name: /Chạy tới khi hoàn thành/ }).click()
    await page.getByTestId('rq3-run-button').click()
    await page.getByTestId('rq3-replay-end').click()
    for (const lane of ['S0', 'A0', 'S1']) await expect(page.getByTestId(`rq3-lane-${lane}`).getByText('Dừng: hoàn tất lộ trình')).toBeVisible()

    // All learners until completion shows the runner's completion summary.
    await page.getByRole('combobox', { name: 'Học viên' }).click()
    await page.getByRole('option', { name: /Tất cả 100 học viên/ }).click()
    await page.getByTestId('rq3-run-button').click()
    await expect(page.getByTestId('rq3-completion-summary')).toContainText('3000/3000')
    await page.screenshot({ path: testInfo.outputPath('rq3-completion-summary.png'), fullPage: true })
    expect(browserErrors).toEqual([])
  })
})
