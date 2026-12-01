import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const defaultWinChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chromeExecutable =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  (process.platform === 'win32' && existsSync(defaultWinChrome) ? defaultWinChrome : undefined)

const externalBaseUrl = process.env.SYSTEM_TEST_BASE_URL
const baseURL = externalBaseUrl ?? 'http://127.0.0.1:5174'

// Report 5 TC-WF02-F01..F20 evidence run: 20 recorded videos (1 per TC), 142 per-UTCID screenshots, and results.json.
export default defineConfig({
  testDir: './system-tests',
  testMatch: 'REPORT5-WF02-unit-tests.spec.ts',
  outputDir: './test-results/report5-wf02',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  reporter: [
    ['list'],
    ['json', { outputFile: '../documents/testing/report_5/evidence/TC-WF02/results.json' }],
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
  use: {
    baseURL,
    headless: process.env.REPORT5_HEADED !== '1',
    viewport: { width: 1280, height: 800 },
    screenshot: 'off',
    trace: 'retain-on-failure',
    launchOptions: {
      ...(chromeExecutable ? { executablePath: chromeExecutable } : {}),
      slowMo: Number(process.env.REPORT5_SLOWMO ?? 500),
    },
  },
  projects: [{ name: 'report5-wf02-chrome', use: { browserName: 'chromium' } }],
})
