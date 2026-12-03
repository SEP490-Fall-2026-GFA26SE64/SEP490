import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './system-tests', testMatch: 'EVIDENCE-WF05-baseline.spec.ts',
  outputDir: './test-results/evidence-wf05', workers: 1, retries: 0,
  timeout: 900_000, expect: { timeout: 30_000 },
  reporter: [['list'], ['json', { outputFile: process.env.WF05_RESULTS_FILE ?? './test-results/evidence-wf05/results.json' }]],
  use: { baseURL: 'http://127.0.0.1:8088', headless: true, viewport: { width: 1280, height: 800 }, navigationTimeout: 30_000, actionTimeout: 30_000,
    trace: 'off', screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', slowMo: 200 } },
})
