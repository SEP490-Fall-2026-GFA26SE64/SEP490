import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const chromeExecutable = process.env.PLAYWRIGHT_CHROME_PATH ?? (existsSync(macChrome) ? macChrome : undefined)

// FR-05.06 Skill Assessment configuration UX (Expert) on the running local stack. Never starts, resets or activates anything.
export default defineConfig({
  testDir: './system-tests',
  testMatch: 'FR-05.06-skill-config-ux.spec.ts',
  outputDir: './test-results/fr0506-skill-ux',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 420_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['json', { outputFile: '../documents/testing/system/evidence/FR-05.06-skill-config-ux/results.json' }]],
  use: {
    baseURL: process.env.SYSTEM_TEST_BASE_URL ?? 'http://localhost:8088',
    headless: true,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: chromeExecutable ? { executablePath: chromeExecutable } : {},
  },
})
