import { chromium, expect } from '@playwright/test'
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? '../documents/testing/report_5/evidence/TC-WF05')
const results = JSON.parse(readFileSync(path.join(root, 'case-results.json'), 'utf8'))
if (!results.completed) throw new Error('A complete functional run is required before visual verification.')
const expected = results.checks.find(row => row.id === 'TC-WF05-F03').detail.existingOfficialEvidenceA
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
try {
  const page = await browser.newPage({ baseURL: 'http://127.0.0.1:8088', viewport: { width: 1280, height: 800 } })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Email', { exact: true }).fill('employee@technova.com')
  await page.getByLabel('Password', { exact: true }).fill(process.env.WF05_EMPLOYEE_PASSWORD ?? 'Password123!')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(/\/workspace\/[^/]+\/employee\//)
  await page.goto('/employee/my-mastery', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('Application Developer', { exact: true }).first()).toBeVisible({ timeout: 60000 })
  await expect(page.getByText('Loading target data...', { exact: true })).toHaveCount(0)
  await expect(page.getByText(/^Loading(?:\.{3})?$/)).toHaveCount(0, { timeout: 60000 })
  const evidence = []
  for (let index = 0; index < 100; index++) {
    const response = await page.request.get('/api/v1/employee/knowledge-profile?page=' + index)
    expect(response.status()).toBe(200)
    const data = await response.json()
    evidence.push(...data.items.filter(item => item.kind === 'EVIDENCE'))
    if (!data.hasMore) break
    if (index === 99) throw new Error('Incomplete knowledge profile pagination.')
  }
  expect(evidence).toHaveLength(expected)
  await page.evaluate(count => {
    const banner = document.createElement('div')
    banner.style.cssText = 'position:fixed;z-index:2147483647;right:12px;top:72px;background:hsl(var(--success));color:hsl(var(--card));padding:14px 18px;border-radius:10px;font:600 15px system-ui;box-shadow:0 8px 24px hsl(var(--foreground) / 0.12);max-width:46vw'
    banner.textContent = `TC-WF05-F03 · Verified from the real API: ${count} official achievements before and after Baseline.`
    document.body.appendChild(banner)
  }, expected)
  const qa = path.join(root, 'runs', results.run, 'visual-qa')
  mkdirSync(qa, { recursive: true })
  const screenshot = path.join(qa, 'TC-WF05-F03-achievements-unchanged.png')
  await page.screenshot({ path: screenshot })
  copyFileSync(screenshot, path.join(root, 'screenshots', 'TC-WF05-F03-achievements-unchanged.png'))
  const outcome = { checkedAt: new Date().toISOString(), run: results.run, url: page.url(), roleLoaded: true, loadingIndicators: 0, officialEvidenceBefore: expected, officialEvidenceAfter: evidence.length, status: 'Passed', note: 'Read-only post-run screenshot; original recording-time screenshot remains in the run screenshots directory.' }
  writeFileSync(path.join(qa, 'results.json'), JSON.stringify(outcome, null, 2))
  console.log(JSON.stringify(outcome))
} finally { await browser.close() }
