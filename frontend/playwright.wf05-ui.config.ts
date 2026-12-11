import path from 'node:path'
import { defineConfig } from '@playwright/test'
const artifacts = process.env.WF05_UI_OUTPUT_ROOT ?? path.resolve(import.meta.dirname, '../../../.tools/wf05-ui-tests-20261211')
const runId = process.env.WF05_UI_RUN_ID ?? new Date().toISOString().replace(/[:.]/g, '-')
if (!/^[a-z0-9-]+$/i.test(runId)) throw new Error('Invalid WF05_UI_RUN_ID')
const runDir = path.join(artifacts, 'browser', runId)
export default defineConfig({
  testDir: './system-tests', testMatch: 'WF05-current-ui.spec.ts', workers: 1, retries: 0, timeout: 45_000,
  expect: { timeout: 10_000 }, outputDir: runDir,
  reporter: [['list'], ['json', { outputFile: path.join(runDir, 'results.json') }]],
  use: { baseURL: 'http://127.0.0.1:5855', headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined) } },
  webServer: { command: 'node node_modules/vite/bin/vite.js --config vite.wf05-ui.config.ts --port 5855 --strictPort',
    url: 'http://127.0.0.1:5855/system-tests/support/wf05-current.html', reuseExistingServer: false, timeout: 60_000 },
})
