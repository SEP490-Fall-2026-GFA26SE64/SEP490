import { defineConfig } from '@playwright/test'
import path from 'node:path'

const baseURL = process.env.SYSTEM_TEST_BASE_URL ?? 'http://127.0.0.1:28088'
const target = new URL(baseURL)
if (target.hostname !== '127.0.0.1' || target.port !== '28088') {
  throw new Error('WF-05 recordings require the isolated Compose web port 28088.')
}
const runId = process.env.WF05_RUN_ID ?? new Date().toISOString().replace(/[:.]/g, '-')
if (!/^[a-z0-9-]+$/i.test(runId)) throw new Error('Invalid WF05_RUN_ID')
process.env.WF05_RUN_ID = runId
const outputDir = path.resolve(process.env.WF05_OUTPUT_ROOT ?? 'test-results/report5-wf05', runId)

export default defineConfig({
  testDir: './system-tests',
  testMatch: /EVIDENCE-WF05-(system-tests|e2e|nfr-pathway-processing)\.spec\.ts/,
  outputDir,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 240_000,
  expect: { timeout: 20_000 },
  reporter: [['line'], ['json', { outputFile: path.join(outputDir, 'results.json') }]],
  use: {
    baseURL,
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    },
    screenshot: 'only-on-failure',
    trace: process.env.WF05_VERIFY_ONLY === '1' ? 'off' : 'retain-on-failure',
  },
})
