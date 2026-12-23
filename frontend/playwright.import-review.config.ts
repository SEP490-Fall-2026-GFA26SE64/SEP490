import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './system-tests', testMatch: ['IMPORT-review-layout.spec.ts', 'QUESTION-directory-layout.spec.ts', 'STATUS-labels.spec.ts', 'MODULE-batch-review-lessons.spec.ts', 'CERT-QUESTION-batch-review.spec.ts'], workers: 2, fullyParallel: true, retries: 0, timeout: 30_000,
  outputDir: 'test-results/import-review', reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5856', headless: true, screenshot: 'only-on-failure', ...(process.env.PLAYWRIGHT_CHROME_PATH ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROME_PATH } } : { channel: 'chrome' }) },
  webServer: { command: 'node node_modules/vite/bin/vite.js --config vite.import-review.config.ts --port 5856', url: 'http://127.0.0.1:5856/system-tests/support/import-review.html', reuseExistingServer: false, timeout: 60_000 },
})
