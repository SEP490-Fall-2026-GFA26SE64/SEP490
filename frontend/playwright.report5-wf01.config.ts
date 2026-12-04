import { defineConfig } from '@playwright/test'

const chromeExecutable = process.env.PLAYWRIGHT_CHROME_PATH
  ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

// Report 5 TC-WF01 runs: one recorded video per test case, slowed down so every UTCID is readable.
// REPORT5_RUN lets the recorder replace a TC's previous evidence only once per run.
process.env.REPORT5_RUN ??= String(Date.now())
export default defineConfig({
  testDir: './system-tests',
  testMatch: 'REPORT5-WF01-*.spec.ts',
  outputDir: './test-results/report5-wf01',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: [['list'], ['json', { outputFile: `../documents/testing/report_5/evidence/TC-WF01/${process.env.REPORT5_RESULTS ?? 'results.json'}` }]],
  use: {
    baseURL: process.env.SYSTEM_TEST_BASE_URL ?? 'http://127.0.0.1:8089',
    headless: process.env.REPORT5_HEADED !== '1',
    viewport: { width: 1280, height: 800 },
    screenshot: 'off',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: chromeExecutable,
      slowMo: Number(process.env.REPORT5_SLOWMO ?? 250),
    },
  },
  projects: [{ name: 'report5-chrome', use: { browserName: 'chromium' } }],
})
