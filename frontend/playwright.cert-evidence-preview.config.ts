import { defineConfig } from '@playwright/test'

// Certificate evidence inline preview (Expert review dialog). UI-only: API responses are mocked in the spec.
export default defineConfig({
  testDir: './system-tests',
  testMatch: process.env.CERT_PREVIEW_MATCH ?? 'CERT-evidence-preview.spec.ts',
  outputDir: './test-results/cert-evidence-preview-run',
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: process.env.SYSTEM_TEST_BASE_URL ?? 'http://127.0.0.1:5191',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
  },
  webServer: process.env.SYSTEM_TEST_BASE_URL ? undefined : { command: process.env.CERT_PREVIEW_SERVER ?? 'npx vite --port 5191 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:5191', reuseExistingServer: true, timeout: 120_000 },
  projects: [{ name: 'chrome', use: { browserName: 'chromium' } }],
})
