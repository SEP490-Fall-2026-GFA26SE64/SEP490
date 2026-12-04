import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
const XLSX: typeof import('xlsx') = createRequire(import.meta.url)('xlsx')
import { expect as baseExpect, test, type Page } from '@playwright/test'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const REPO_ROOT = path.resolve(__dirname, '../..')
const STEP1_EXCEL_PATH = path.join(REPO_ROOT, 'documents/research/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx')
const GOLDEN_SET_PATH = path.join(REPO_ROOT, 'documents/research/RQ1_Golden_Set_50_Dong_Thuan.xlsx')
const V4_RUN_DIR = path.join(REPO_ROOT, 'documents/research/results/rq1/20261204-v041')
const CATALOG_V02_DIR = path.join(REPO_ROOT, 'frontend/public/fixtures/rq1-catalog-v02')
const OFFICIAL_REPORT_PATH = path.join(REPO_ROOT, 'documents/research/results/rq1/20261126-final/report.json')

const expect = baseExpect.configure({ timeout: 15000 })
test.setTimeout(180000)

async function ensureBenchmarkRouteReady(page: Page, targetPath: string) {
  await page.goto(process.env.RQ1_REVIEW_PAGE ?? targetPath)
  // The SPA redirects to /login asynchronously; wait for either the login form or the benchmark tabs.
  await page.locator('#workspace-email').or(page.getByRole('tablist')).first().waitFor({ timeout: 120000 })
  if (page.url().includes('/login')) {
    await page.locator('#workspace-email').fill('platform.admin@adaptlearngraph.com')
    await page.locator('#workspace-password').fill('Platform-Admin-490!')
    await page.getByRole('button', { name: /Sign in|Đăng nhập/i }).click()
    await waitForWorkspaceEntry(page)
    await page.goto(process.env.RQ1_REVIEW_PAGE ?? targetPath)
  }
}

test.describe('Experiment 1 (RQ1) Recommendation Relevance Benchmark Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('app_language', 'vi')
    })
  })

  test('executes complete 2-step workflow: Step 1 upload 50 baseline profiles Excel -> generate skill gaps & module pathways -> Step 2 upload expert evaluation Excel -> compute Hit Rate@5', async ({
    page,
  }, testInfo) => {
    const browserErrors: string[] = []
    const failedCatalogRequests: string[] = []
    page.on('pageerror', error => browserErrors.push(error.message))
    page.on('requestfailed', request => { if (request.url().includes('/fixtures/rq1-catalog/')) failedCatalogRequests.push(request.url()) })
    await ensureBenchmarkRouteReady(page, '/platform-admin/rq1-benchmark')
    await expect(page.locator('main')).toBeVisible()
    // The v0.2 flow now lives in its own history view.
    await page.getByTestId('rq1-view-v2').click()

    // 1. Verify stored catalog KPI (20 Skills • 72 Modules) and initial locked Step 2 state
    await expect(page.getByText('20 Skills • 72 Modules')).toBeVisible()
    await expect(page.getByText(/Chờ nộp phiếu chuyên gia|Awaiting Expert File/i)).toBeVisible()
    await expect(page.getByTestId('rq1-step2-upload-btn')).toBeDisabled()

    // 2. Step 1: Upload the 50 Golden Set Baseline Profiles Excel file
    const step1Input = page.getByTestId('rq1-step1-file-input')
    await step1Input.setInputFiles(STEP1_EXCEL_PATH)

    // Verify all 50 profiles are parsed and pathway inspector renders
    await expect(page.getByText('50 Profiles')).toBeVisible()
    await expect(page.getByTestId('rq1-profile-item-SYN-0DBAA5DE1F7F')).toBeVisible()
    await expect(page.getByTestId('rq1-profile-item-SYN-0E35D5A7A52B')).toBeVisible()
    await expect(page.getByTestId('rq1-active-gap-count')).toHaveText('1')

    // Click second profile SYN-0E35D5A7A52B (Middle, 7 skill gaps)
    await page.getByTestId('rq1-profile-item-SYN-0E35D5A7A52B').click()
    await expect(page.getByTestId('rq1-active-gap-count')).toHaveText('7')
    // Top-5 lists for G0 and C0 are shown in the comparison tab.
    await page.getByRole('tab', { name: /2\. So sánh G0 và CBF|2\. Compare G0 and CBF/i }).click()
    await expect(page.getByText(/Graph-Traversal của Hệ thống \(G0 Top-5\)|System Graph-Traversal/i)).toBeVisible()
    await expect(page.getByText(/Content-Based Filtering \(C0 TF-IDF Top-5\)/i)).toBeVisible()

    // Before Step 2 upload, expert scoring badge shows awaiting Step 2
    await expect(
      page.getByText(/Chờ file đối chiếu ở Bước 2|Awaiting a reference file in Step 2/i)
    ).toBeVisible()

    // 3. Step 2: Upload the Expert Golden Set Evaluation Excel file
    await expect(page.getByTestId('rq1-step2-upload-btn')).toBeEnabled()
    const step2Input = page.getByTestId('rq1-step2-file-input')
    const downloadPromise = page.waitForEvent('download')
    await page.getByTestId('rq1-step2-template-btn').click()
    const download = await downloadPromise
    const templatePath = await download.path()
    const workbook = XLSX.readFile(templatePath!)
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets.Expert_Evaluations, { defval: '' })
    expect(rows).toHaveLength(50)
    expect(rows.every(row => row['Grade 0 Module IDs'] === '' && row['Grade 2 Module IDs'] === '')).toBe(true)
    await step2Input.setInputFiles({ name: download.suggestedFilename(), mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) })
    await expect(page.getByRole('alert')).toContainText('Chưa xác nhận nhãn từ chuyên gia độc lập')
    const modules = XLSX.utils.sheet_to_json<Record<string, string>>(workbook.Sheets.Module_Reference).map(row => row['Module ID'])
    // Software-test labels only; no claim of real expert annotation.
    rows.forEach(row => {
      row['Evaluation Source'] = 'HUMAN_EXPERT'
      row['Grade 2 Module IDs'] = modules[0]
      row['Grade 0 Module IDs'] = modules.slice(1).join(', ')
      row['Reviewer Note'] = 'PLAYWRIGHT TEST DOUBLE ONLY'
    })
    const upload = async () => {
      workbook.Sheets.Expert_Evaluations = XLSX.utils.json_to_sheet(rows)
      await step2Input.setInputFiles({ name: 'expert-test-only.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) })
    }
    await upload()

    // Verify Step 2 unlocks Hit Rate@5 and per-profile Grade 2 badges
    await expect(page.getByText(/Đã chấm 50 hồ sơ|Scored 50 profiles/i)).toBeVisible()
    await expect(page.getByText(/Chuyên gia: Grade|Expert: Grade/i).first()).toBeVisible()

    // 4. Switch to Tab 2: 50 Golden Set Expert Comparison & RQ1 Metrics
    const tab2 = page.getByRole('tab', { name: /2\. So sánh G0 và CBF|2\. Compare G0 and CBF/i })
    await tab2.click()
    await expect(page.getByText('Hit Rate@5 (HR@5 — Primary Metric)')).toBeVisible()
    await expect(page.getByText('Graded nDCG@5 (Linear Gain)')).toBeVisible()
    // The v0.3 view stays mounted (hidden) to keep its state, so only visible matches count here.
    await expect(page.getByText('Junior').filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByText('Middle').filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByText('Senior').filter({ visible: true }).first()).toBeVisible()

    // 5. Switch to the stored catalog view (20 Skills & 72 Modules)
    await page.getByTestId('rq1-view-catalog').click()
    await expect(page.getByText('MS-CORE01').filter({ visible: true }).first()).toBeVisible()
    await page.getByRole('button', { name: /72 Học phần|72 Learning Modules/i }).click()
    await expect(page.getByText('RQM-36A294466D67').filter({ visible: true }).first()).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('rq1-desktop.png'), fullPage: false })
    await page.getByTestId('rq1-view-v2').click()
    rows[0]['Grade 0 Module IDs'] = ''
    await upload()
    await expect(page.getByRole('alert')).toContainText('Chưa đủ dữ liệu đánh giá toàn bộ catalog')
    await expect(page.getByText(/Đã chấm 50 hồ sơ/)).toHaveCount(0)
    rows[0]['Grade 0 Module IDs'] = modules.slice(1).join(', ')
    const snapshot = JSON.parse(String(rows[0]['Profile JSON Snapshot']))
    const passed = snapshot.baselineObservations.find((b: { outcome: string }) => b.outcome === 'PASSED')
    const failed = snapshot.baselineObservations.find((b: { outcome: string }) => b.outcome === 'FAILED')
    passed.outcome = 'FAILED'; failed.outcome = 'PASSED'
    rows[0]['Profile JSON Snapshot'] = JSON.stringify(snapshot)
    await upload()
    await expect(page.getByRole('alert')).toContainText('Hồ sơ/baseline hoặc catalog của hai file không khớp')
    await page.setViewportSize({ width: 390, height: 844 })
    const collapseNav = page.getByRole('button', { name: /Thu gọn thanh điều hướng|Collapse navigation/i })
    if (await collapseNav.isVisible()) await collapseNav.click()
    // Toasts may auto-dismiss between listing and clicking.
    for (const button of await page.getByRole('button', { name: /Đóng thông báo|Dismiss notification/i }).all()) await button.click({ timeout: 2000 }).catch(() => {})
    await page.getByTestId('rq1-step2-template-btn').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('rq1-step2-template-btn')).toBeVisible()
    const templateBounds = await page.getByTestId('rq1-step2-template-btn').boundingBox()
    expect(templateBounds!.x + templateBounds!.width).toBeLessThanOrEqual(390)
    await page.screenshot({ path: testInfo.outputPath('rq1-mobile.png'), fullPage: false })
    expect(browserErrors).toEqual([])
    expect(failedCatalogRequests).toEqual([])
  })

  test('compares G0/C0 top-5 with the consensus Golden Set workbook and reproduces 48/50 vs 41/50', async ({ page }) => {
    const browserErrors: string[] = []
    page.on('pageerror', error => browserErrors.push(error.message))
    await ensureBenchmarkRouteReady(page, '/platform-admin/rq1-benchmark')
    await page.getByTestId('rq1-view-v2').click()
    await page.getByTestId('rq1-step1-file-input').setInputFiles(STEP1_EXCEL_PATH)
    await expect(page.getByText('50 Profiles')).toBeVisible()
    await page.getByTestId('rq1-step2-file-input').setInputFiles(GOLDEN_SET_PATH)
    await expect(page.getByText(/Đã đối chiếu 50 hồ sơ|50 profiles compared/i)).toBeVisible()
    await page.getByRole('tab', { name: /2\. So sánh G0 và CBF|2\. Compare G0 and CBF/i }).click()
    await expect(page.getByText('48/50 · 96%')).toBeVisible()
    await expect(page.getByText('41/50 · 82%')).toBeVisible()

    // After the demo the page exports the result: JSON matches the official run apart from runId.
    const jsonDownload = page.waitForEvent('download')
    await page.getByTestId('rq1-export-shortlist-json').click()
    const json = await jsonDownload
    expect(json.suggestedFilename()).toMatch(/^rq1-web-\d{8}-\d{6}\.json$/)
    const exported = JSON.parse(fs.readFileSync((await json.path())!, 'utf8'))
    const official = JSON.parse(fs.readFileSync(OFFICIAL_REPORT_PATH, 'utf8'))
    expect({ ...exported, runId: official.runId }).toEqual(official)

    const xlsxDownload = page.waitForEvent('download')
    await page.getByTestId('rq1-export-shortlist-xlsx').click()
    const xlsx = await xlsxDownload
    expect(xlsx.suggestedFilename()).toMatch(/^rq1-web-\d{8}-\d{6}\.xlsx$/)
    const workbook = XLSX.read(fs.readFileSync((await xlsx.path())!), { type: 'buffer' })
    expect(workbook.SheetNames).toEqual(['00_Run_Info', '01_Summary', '02_By_Role_Level', '03_50_Profiles'])
    expect(XLSX.utils.sheet_to_json(workbook.Sheets['03_50_Profiles'])).toHaveLength(50)
    expect(browserErrors).toEqual([])
  })

  test('RQ1 v0.3 flow: input, blind form, reviewer 1 / 2 / final slots, results and per-profile comparison', async ({ page }, testInfo) => {
    const browserErrors: string[] = []
    page.on('pageerror', error => browserErrors.push(error.message))
    await ensureBenchmarkRouteReady(page, '/platform-admin/rq1-benchmark')
    // v0.3 is now history; open its view. The four steps are labelled.
    await page.getByTestId('rq1-view-v3').click()
    const tab = page.getByTestId('rq1-v3-tab')
    await expect(tab).toBeVisible()
    await expect(tab.getByRole('list', { name: 'Các bước RQ1' })).toBeVisible()
    await expect(page.getByTestId('rq1-step-input')).toContainText('Đang dùng bộ 50 hồ sơ có sẵn')
    await expect(page.getByTestId('rq1-step-input')).toContainText('645 thẻ cần chấm')
    await expect(page.getByTestId('rq1-slot-final-upload')).toBeDisabled()

    const downloadPromise = page.waitForEvent('download')
    await tab.getByRole('button', { name: /Tải phiếu chấm mù/ }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('RQ1_v03_Phieu_Cham_Mu.xlsx')
    const formPath = testInfo.outputPath('blind-form.xlsx')
    await download.saveAs(formPath)

    // The blind form must not expose module ids, method names or ranks.
    const wb = XLSX.read(fs.readFileSync(formPath))
    const profileSheets = wb.SheetNames.filter((n) => /^HS\d{2,}$/.test(n))
    expect(profileSheets).toHaveLength(50)
    expect(wb.SheetNames).toContain('Tong_quan')
    const text = JSON.stringify(wb.SheetNames.map((n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1 })))
    expect(text).not.toMatch(/RQM-|MS-|\bG0\b|TF-IDF|Graph/)
    // Each profile sheet shows the role requirements at the target level.
    expect(JSON.stringify(XLSX.utils.sheet_to_json(wb.Sheets.HS01, { header: 1 }))).toContain('YÊU CẦU CỦA VAI TRÒ')

    const top5 = page.getByTestId('rq1-v3-top5')
    await expect(top5.getByText(/Duyệt đồ thị/)).toBeVisible()
    await expect(top5.getByText(/Lọc nội dung TF-IDF/)).toBeVisible()

    // TEST DOUBLE ONLY: grade every card 0 except the first card of each profile; never a research annotation.
    for (const name of profileSheets) {
      const sheet = wb.Sheets[name]
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null, blankrows: true })
      let first = true
      rows.forEach((row, i) => {
        if (!/^P\d+$/.test(String(row[0]))) return
        XLSX.utils.sheet_add_aoa(sheet, [[first ? 2 : 0, first ? 'N1' : null]], { origin: { r: i, c: 3 } })
        first = false
      })
    }
    const filledPath = testInfo.outputPath('graded-test-double.xlsx')
    XLSX.writeFile(wb, filledPath)
    await page.getByLabel('panel-form-a').setInputFiles(filledPath)
    await expect(page.getByTestId('rq1-slot-a')).toContainText('645/645')
    await expect(page.getByTestId('rq1-slot-a')).toContainText('Thiếu ngày chấm')
    await expect(page.getByTestId('rq1-v3-metrics')).toBeVisible()
    await page.getByLabel('panel-form-b').setInputFiles(filledPath)
    await expect(page.getByTestId('rq1-v3-agreement')).toContainText('1.000')
    await expect(page.getByTestId('rq1-v3-agreement')).toContainText('0 thẻ khác nhau')

    // Adjudication: with no disagreement the downloaded file is complete as is and becomes the final form.
    const adjudicationPromise = page.waitForEvent('download')
    await page.getByTestId('rq1-download-adjudication').click()
    const adjudication = await adjudicationPromise
    expect(adjudication.suggestedFilename()).toBe('RQ1_v03_Phan_Xu.xlsx')
    const adjudicationPath = testInfo.outputPath('adjudication.xlsx')
    await adjudication.saveAs(adjudicationPath)
    await page.getByLabel('panel-form-final').setInputFiles(adjudicationPath)
    await expect(page.getByTestId('rq1-slot-final')).toContainText('đã phân xử')
    await expect(tab.getByText('Theo: Phiếu cuối (đã phân xử)')).toBeVisible()

    // Per-profile comparison: pick HS02 and read every reviewer's grade next to each module.
    await page.getByTestId('rq1-profile-list').getByRole('button', { name: /HS02/ }).click()
    await expect(page.getByTestId('rq1-profile-verdict')).toContainText('hai người chấm lệch 0/')
    await expect(top5.getByText(/^N1:/).first()).toBeVisible()
    await expect(top5.getByText(/^N2:/).first()).toBeVisible()
    await expect(top5.getByText(/^Cuối:/).first()).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('rq1-v03-flow.png'), fullPage: true })

    // The superseded v0.2 flow is still reachable as history.
    await page.getByTestId('rq1-view-v2').click()
    await expect(page.getByText(/chỉ giữ để đối chiếu/)).toBeVisible()
    expect(browserErrors).toEqual([])
  })

  test('RQ1 v0.4.1 flow: shared gaps, five-module budget, panel picks and Top 5 from the level-free catalog, adjudication, results', async ({ page }, testInfo) => {
    const browserErrors: string[] = []
    page.on('pageerror', error => browserErrors.push(error.message))
    await ensureBenchmarkRouteReady(page, '/platform-admin/rq1-benchmark')
    const tab = page.getByTestId('rq1-v4-tab')
    // The engine runs in the browser on first load (both experiments are mounted); allow for a slow, loaded machine.
    await expect(tab).toBeVisible({ timeout: 60000 })
    await expect(tab.getByRole('list', { name: 'Các bước RQ1 v0.4' })).toBeVisible()
    await expect(page.getByTestId('rq1-v4-step-input')).toContainText('214 lỗ hổng (118 lỗ hổng cấp độ) · 72 module')
    await expect(page.getByTestId('rq1-v4-level-match')).toContainText('C: 78/250 đúng cấp · 141 đúng kỹ năng, sai cấp')
    await expect(page.getByTestId('rq1-v4-level-match')).toContainText('C+: 127/250 đúng cấp')
    await expect(page.getByTestId('rq1-v4-slot-final-upload')).toBeDisabled()

    const download = async (trigger: () => Promise<void>, name: string | RegExp, file: string) => {
      const promise = page.waitForEvent('download')
      await trigger()
      const d = await promise
      expect(d.suggestedFilename()).toMatch(name)
      const target = testInfo.outputPath(file)
      await d.saveAs(target)
      return target
    }
    const form = await download(() => page.getByTestId('rq1-v4-download-form').click(), 'RQ1_v041_Phieu_Chon_Module.xlsx', 'form.xlsx')
    const blank = XLSX.read(fs.readFileSync(form))
    const sheets = blank.SheetNames.filter(n => /^HS\d{2,}$/.test(n))
    expect(sheets).toHaveLength(50)
    // The catalog sheet lists 72 modules without level, skill or internal id.
    const catRows = XLSX.utils.sheet_to_json<unknown[]>(blank.Sheets.Catalog_module, { header: 1 })
    expect(catRows).toHaveLength(73)
    expect(JSON.stringify(catRows)).not.toMatch(/FOUNDATION|INTERMEDIATE|ADVANCED|Nền tảng|Trung cấp|Nâng cao|RQM-|RQS-/)
    expect(JSON.stringify(XLSX.utils.sheet_to_json(blank.Sheets.HS01, { header: 1 }))).toContain('Mục tiêu: Application Developer')

    // TEST DOUBLES ONLY, never research annotations: each gap gets the modules the catalog binds to it;
    // reviewer B writes "Không" for L01 of HS02.
    const runJson = JSON.parse(fs.readFileSync(path.join(V4_RUN_DIR, 'rankings.json'), 'utf8')) as {
      catalogCodes: Array<{ code: string; moduleId: string }>
      profiles: Array<{ profileId: string; gaps: Array<{ code: string; key: string }>; methods: Record<string, Array<{ moduleIds: string[] }>> }> }
    const codeOf = new Map(runJson.catalogCodes.map(c => [c.moduleId, c.code]))
    const bindings = JSON.parse(fs.readFileSync(path.join(CATALOG_V02_DIR, 'teaching-bindings.json'), 'utf8')) as Array<{ moduleId: string; skillId: string; knowledgeLevel: string }>
    const fill = (who: 'A' | 'B') => {
      const wb = XLSX.read(fs.readFileSync(form))
      sheets.forEach((name, i) => {
        XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: null, blankrows: true }).forEach((row, r) => {
          const t = /^T(\d)$/.exec(String(row[0]))
          if (t) {
            // Top 5: G's five modules, reviewer B reverses the order for HS03.
            const g5 = runJson.profiles[i].methods.G.map(u => codeOf.get(u.moduleIds[0]))
            const list = who === 'B' && i === 2 ? [...g5].reverse() : g5
            XLSX.utils.sheet_add_aoa(wb.Sheets[name], [[list[Number(t[1]) - 1] ?? null]], { origin: { r, c: 5 } })
            return
          }
          const gap = runJson.profiles[i].gaps.find(g => g.code === String(row[0]))
          if (!gap) return
          const codes = bindings.filter(b => `${b.skillId}|${b.knowledgeLevel}` === gap.key).map(b => codeOf.get(b.moduleId)).sort().join(', ') || 'Không'
          XLSX.utils.sheet_add_aoa(wb.Sheets[name], [[who === 'B' && i === 1 && gap.code === 'L01' ? 'Không' : codes]], { origin: { r, c: 5 } })
        })
      })
      XLSX.utils.sheet_add_aoa(wb.Sheets.Nguoi_cham, [[`TEST-${who}`], ['2026-12-04'], ['Thành viên nhóm'], ['Không'], ['Có'], ['09:00'], ['12:00']], { origin: 'B1' })
      const out = testInfo.outputPath(`form-${who}.xlsx`)
      XLSX.writeFile(wb, out)
      return out
    }

    // A blank form is refused with the reason.
    await page.getByLabel('v4-form-a').setInputFiles(form)
    await expect(page.getByTestId('rq1-v4-slot-a').getByRole('alert')).toContainText('chưa chọn module')
    await page.getByLabel('v4-form-a').setInputFiles(fill('A'))
    await expect(page.getByTestId('rq1-v4-slot-a')).toContainText('TEST-A · 214 lỗ hổng')
    await expect(page.getByTestId('rq1-v4-metrics')).toBeVisible()
    await page.getByLabel('v4-form-b').setInputFiles(fill('B'))
    await expect(page.getByTestId('rq1-v4-agreement')).toContainText('213/214')
    await expect(page.getByTestId('rq1-v4-agreement')).toContainText('1 lỗ hổng cần phân xử')
    await expect(page.getByTestId('rq1-v4-agreement')).toContainText('Top 5 trùng 49/50')

    const adjudication = await download(() => page.getByTestId('rq1-v4-download-adjudication').click(), 'RQ1_v041_Phan_Xu.xlsx', 'adjudication.xlsx')
    const adj = XLSX.read(fs.readFileSync(adjudication))
    const adjRows = XLSX.utils.sheet_to_json<unknown[]>(adj.Sheets.Phan_xu, { header: 1, defval: null })
    expect(adjRows).toHaveLength(3)
    expect(adjRows[2][2]).toBe('TOP5')
    XLSX.utils.sheet_add_aoa(adj.Sheets.Phan_xu, [[adjRows[1][4]], [adjRows[2][4]]], { origin: 'H2' })
    const adjudicated = testInfo.outputPath('adjudication-filled.xlsx')
    XLSX.writeFile(adj, adjudicated)
    await page.getByLabel('v4-adjudication').setInputFiles(adjudicated)
    await expect(page.getByTestId('rq1-v4-slot-final')).toContainText('đã phân xử')
    await expect(tab.getByText('Theo: Phiếu cuối (đã phân xử)')).toBeVisible()
    await expect(page.getByTestId('rq1-v4-byLevelGap')).toContainText('Có lỗ hổng cấp độ (n=32)')
    await expect(page.getByTestId('rq1-v4-metrics')).toContainText('C+ · Nội dung có cấp')
    // Binding-derived test doubles match the catalog exactly, so the page warns about reviewer independence.
    await expect(page.getByTestId('rq1-v4-panel-levels')).toContainText('cần xác nhận người chấm')

    // Per profile: per gap, the catalog modules, each reviewer's picks and whether G's and C's Top 5 hold one.
    await page.getByTestId('rq1-v4-profile-list').getByRole('button', { name: /HS02/ }).click()
    await expect(page.getByTestId('rq1-v4-profile-verdict')).toContainText('Phủ lỗ hổng')
    const compare = page.getByTestId('rq1-v4-gap-compare')
    await expect(compare.getByRole('row')).toHaveCount(1 + runJson.profiles[1].gaps.length)
    await expect(compare).toContainText('●')
    await expect(page.getByTestId('rq1-v4-top5')).toContainText('được chuyên gia chọn')
    await expect(page.getByTestId('rq1-v4-panel-top5')).toContainText('Phiếu cuối (đã phân xử)')
    await page.screenshot({ path: testInfo.outputPath('rq1-v04-flow.png'), fullPage: true })
    await page.setViewportSize({ width: 390, height: 900 })
    // Mobile: nothing in the v0.4 view may stick out of the page's content area (wide tables scroll in their own box).
    // The app shell keeps its sidebar at this width, so the limit is the right edge of <main>, not the viewport.
    const measureOverflow = () => page.evaluate(() => {
      const limit = document.querySelector('main')!.getBoundingClientRect().right
      const tab = document.querySelector('[data-testid="rq1-v4-tab"]')!
      return [...tab.querySelectorAll<HTMLElement>('*')]
        .filter(el => el.offsetParent !== null && el.getBoundingClientRect().right > limit + 1 && !el.closest('.overflow-x-auto'))
        .slice(0, 6).map(el => `${el.tagName} "${(el.textContent ?? '').slice(0, 30)}" → ${Math.round(el.getBoundingClientRect().right)} > ${Math.round(limit)}`)
    })
    // Poll: the shell re-lays out after the resize; a real overflow still fails after the timeout.
    await expect.poll(measureOverflow, { timeout: 10000 }).toEqual([])
    await page.screenshot({ path: testInfo.outputPath('rq1-v04-mobile.png'), fullPage: true })
    expect(browserErrors).toEqual([])
  })
})
