import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const defaultWinChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chromeExecutable =
  process.env.PLAYWRIGHT_CHROME_PATH ??
  (process.platform === 'win32' && existsSync(defaultWinChrome) ? defaultWinChrome : undefined)

const externalBaseUrl = process.env.SYSTEM_TEST_BASE_URL
const baseURL = externalBaseUrl ?? 'http://127.0.0.1:5174'

export default defineConfig({
  testDir: './system-tests',
  testMatch: [
    'REQ-WF02-report5-flow.spec.ts',
    'REQ-WF02-e2e-workflow.spec.ts',
    'REQ-WF02-state-transitions.spec.ts',
  ],
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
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
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: chromeExecutable ? { executablePath: chromeExecutable } : undefined,
  },
  projects: [{ name: 'wf02-chromium', use: { browserName: 'chromium' } }],
})
