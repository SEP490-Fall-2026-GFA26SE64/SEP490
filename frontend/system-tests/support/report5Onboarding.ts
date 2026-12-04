import { createHmac } from 'node:crypto'
import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { docker, psql } from './report5'

/*
 * Onboarding helpers for the isolated subscription-test stack (compose.dev.yml + compose.subscription-test.yml).
 * Payments are confirmed through the stack's loopback payOS provider fixture; no real payment is made.
 */

export const STACK = process.env.REPORT5_STACK ?? 'alg-report5-wf01'
export const POSTGRES = `${STACK}-postgres-1`
export const PLANS = {
  starter: { id: '10000000-0000-4000-8000-000000000001', name: 'Starter', price: '4.900', seats: 20 },
  growth: { id: '10000000-0000-4000-8000-000000000002', name: 'Growth', price: '12.250', seats: 50 },
  enterprise: { id: '10000000-0000-4000-8000-000000000003', name: 'Enterprise', price: '24.500', seats: 200 },
} as const
export type PlanCode = keyof typeof PLANS

export type Registrant = {
  accountId: string, registrationId: string, email: string, password: string, totpSecret: string, slug: string, name: string,
}

const record = (value: unknown) => value as Record<string, unknown>

export function totp(secret: string, time = Date.now()): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)))
  const hash = createHmac('sha1', Buffer.from(secret, 'base64')).update(counter).digest()
  const offset = hash[hash.length - 1] & 15
  return ((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0')
}

export const sql = async (text: string) => (await psql(POSTGRES, text)).stdout.trim()

// A completed registration (email verified, MFA enrolled) with a readable business name and workspace address.
export async function registrant(request: APIRequestContext, name = 'Acme Learning'): Promise<Registrant> {
  const response = await request.post('/api/v1/__subscription-test/registrant')
  expect(response.ok(), 'subscription-test fixture endpoint is available').toBeTruthy()
  const data = record(await response.json())
  const slug = `acme-${String(data.registrationId).slice(0, 8)}`
  await sql(`UPDATE platform.organization_registration SET organization_name='${name}', workspace_slug='${slug}',
    admin_name='QA Admin' WHERE registration_id='${String(data.registrationId)}'`)
  return { accountId: String(data.accountId), registrationId: String(data.registrationId), email: String(data.email),
    password: String(data.password), totpSecret: String(data.totpSecret), slug, name }
}

async function csrf(request: APIRequestContext, base: string) {
  return record(await (await request.get(`${base}/csrf`)).json())
}

export async function mutate(request: APIRequestContext, path: string, data?: unknown, method = 'POST') {
  const base = path.startsWith('/api/v1/registration') ? '/api/v1/registration' : '/api/v1/workspace-auth'
  const token = await csrf(request, base)
  return request.fetch(path, { method, data, headers: { [String(token.headerName)]: String(token.token) } })
}

// Signs the browser context into the registration session (password + authenticator code), as "Resume registration" does.
export async function registrationSession(page: Page, account: Registrant) {
  const signIn = await mutate(page.request, '/api/v1/registration/sign-in', { email: account.email, password: account.password })
  expect(signIn.ok(), 'registration sign-in').toBeTruthy()
  const stage = String(record(await signIn.json()).stage ?? '')
  if (stage !== 'COMPLETE') {
    const verify = await mutate(page.request, '/api/v1/registration/totp/verify', { code: totp(account.totpSecret) })
    expect(verify.ok(), 'registration authenticator verification').toBeTruthy()
  }
}

export async function createOrder(page: Page, plan: PlanCode = 'starter') {
  const plans = await (await page.request.get('/api/v1/registration/subscription/plans')).json() as { planId: string, versionId: string }[]
  const selected = plans.find(item => item.planId === PLANS[plan].id)
  if (!selected) throw new Error(`Plan ${plan} is not available`)
  const response = await mutate(page.request, '/api/v1/registration/subscription/orders',
    { planId: selected.planId, expectedVersionId: selected.versionId, idempotencyKey: crypto.randomUUID() })
  expect(response.ok(), 'payment order created').toBeTruthy()
  return String(record(record(await response.json()).order).orderId)
}

// Signed payOS webhook from the isolated provider fixture.
export async function pay(page: Page, orderId: string) {
  const signed = await page.request.post(`/api/v1/__subscription-test/pay/${orderId}`)
  expect(signed.ok()).toBeTruthy()
  const response = await page.request.post('/api/v1/payments/payos/webhook', { data: await signed.json() })
  expect(response.status()).toBe(200)
}

export async function workspaceState(registrationId: string) {
  return sql(`SELECT setup_state FROM platform.organization_workspace WHERE registration_id='${registrationId}'`)
}

export async function waitReady(registrationId: string) {
  await expect.poll(() => workspaceState(registrationId), { timeout: 90_000, message: 'workspace becomes READY' }).toBe('READY')
}

// Stops the isolated test database to reproduce "Database unavailable"; always paired with startDatabase().
export async function stopDatabase() {
  await docker('stop', POSTGRES)
}

export async function startDatabase() {
  await docker('start', POSTGRES)
  await expect.poll(async () => {
    try { return (await docker('inspect', '-f', '{{.State.Health.Status}}', POSTGRES)).stdout.trim() } catch { return '' }
  }, { timeout: 90_000, message: 'test database is healthy again' }).toBe('healthy')
}
