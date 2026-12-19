import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { waitForWorkspaceEntry } from './subscriptionHelpers'

export const WF02_PASSWORD = 'Password123!'
export const EXPERT_EMAIL = 'expert@technova.com'
export const MANAGER_EMAIL = 'manager@technova.com'

export function requireWf02Stack(baseURL: string | undefined) {
  if (!baseURL || !/127\.0\.0\.1:8093|localhost:8093/.test(baseURL)) {
    throw new Error(`WF-02 evidence tests must run against the isolated WF-02 stack (8093); got ${baseURL}`)
  }
}

export async function loginWorkspace(page: Page, email: string): Promise<string> {
  await page.context().clearCookies()
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  await page.goto('/login')
  await page.getByPlaceholder('Enter your email').fill(email)
  await page.locator('input[type="password"]').fill(WF02_PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await waitForWorkspaceEntry(page)
  await expect(page.getByRole('button', { name: 'User actions menu', exact: true })).toBeVisible({ timeout: 30_000 })
  const match = page.url().match(/\/workspace\/([^/]+)/)
  if (!match) {
    throw new Error(`Could not determine workspace slug from URL: ${page.url()}`)
  }
  return match[1]
}

export async function apiLogin(request: APIRequestContext, email: string): Promise<{ orgId: string; slug: string; headers: Record<string, string> }> {
  const csrfRes = await request.get('/api/v1/workspace-auth/csrf')
  const csrf = await csrfRes.json()
  const headers = { [csrf.headerName]: csrf.token }
  const signIn = await request.post('/api/v1/workspace-auth/sign-in', {
    data: { email, password: WF02_PASSWORD },
    headers,
  })
  expect(signIn.status()).toBe(200)
  const identity = await signIn.json()
  const csrf2 = await (await request.get('/api/v1/workspace-auth/csrf')).json()
  return {
    orgId: identity.organizationId,
    slug: identity.workspaceSlug,
    headers: { [csrf2.headerName]: csrf2.token },
  }
}
