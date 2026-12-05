import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const winChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chromeExecutable = process.env.PLAYWRIGHT_CHROME_PATH
  ?? (existsSync(macChrome) ? macChrome : existsSync(winChrome) ? winChrome : undefined)

// Report 5 evidence for WF-03 Learning Module and WF-04 Question Bank (Nguyễn Trần Việt An).
// One recorded video per spec; the JSON report is copied to results-<kind>.json after each run.
export default defineConfig({
  testDir: './system-tests',
  testMatch: 'EVIDENCE-WF0[34]-*.spec.ts',
  outputDir: './test-results/evidence-wf0304',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['json', { outputFile: '../documents/testing/report_5/evidence/TC-WF03-04/results.json' }]],
  use: {
    baseURL: process.env.SYSTEM_TEST_BASE_URL ?? 'http://127.0.0.1:8094',
    headless: process.env.EVIDENCE_HEADED !== '1',
    viewport: { width: 1280, height: 800 },
    screenshot: 'off',
    trace: 'retain-on-failure',
    launchOptions: {
      ...(chromeExecutable ? { executablePath: chromeExecutable } : {}),
      slowMo: Number(process.env.EVIDENCE_SLOWMO ?? 300),
    },
  },
  projects: [{ name: 'evidence-chrome', use: { browserName: 'chromium' } }],
})
