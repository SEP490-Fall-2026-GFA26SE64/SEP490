import { defineConfig } from '@playwright/test'
import base from './playwright.import-review.config'

// Runs against an already running app and API; set IMPORT_REVIEW_BASE_URL to the frontend that has this change.
export default defineConfig({ ...base, testMatch: 'IMPORT-review-real.spec.ts', webServer: undefined, workers: 1, timeout: 120_000,
  outputDir: 'test-results/import-review-real', use: { ...base.use, baseURL: process.env.IMPORT_REVIEW_BASE_URL ?? 'http://127.0.0.1:5857' } })
