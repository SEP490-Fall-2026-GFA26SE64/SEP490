import { defineConfig } from '@playwright/test'

const chromeExecutable = process.env.PLAYWRIGHT_CHROME_PATH
  ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

// TC-WF01 feature evidence: one recorded video per feature with one section per functional test case.
export default defineConfig({
  testDir: './system-tests',
  testMatch: 'EVIDENCE-WF01-*.spec.ts',
  outputDir: './test-results/evidence-wf01',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  reporter: [['list'], ['json', { outputFile: '../documents/testing/report_5/evidence/TC-WF01/results.json' }]],
  use: {
    baseURL: process.env.SYSTEM_TEST_BASE_URL ?? 'http://127.0.0.1:8089',
    headless: process.env.EVIDENCE_HEADED !== '1',
    viewport: { width: 1280, height: 800 },
    screenshot: 'off',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: chromeExecutable,
      slowMo: Number(process.env.EVIDENCE_SLOWMO ?? 300),
    },
  },
  projects: [{ name: 'evidence-chrome', use: { browserName: 'chromium' } }],
})
