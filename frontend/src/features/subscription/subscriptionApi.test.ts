import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelScheduledPlanChange, getStatus, getWorkspaces, parsePlan, parseStatus, request, SubscriptionApiError, updatePlan } from './subscriptionApi'

const terms = { name: 'Starter', description: 'Description', priceVnd: 4900000, currency: 'VND', durationMonths: 1, employeeSeats: 20 }
describe('Subscription API contracts', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('loads an administrator receipt through the existing owner-authorized order endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ order: null, applicationState: 'NOT_APPLIED', workspace: null })))
    vi.stubGlobal('fetch', fetcher)
    await getStatus('/api/v1/organizations/organization/subscription', 'order')
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/subscription/orders/order')
  })
  it('retains every commercial field and rejects malformed required values', () => {
    expect(parsePlan({ planId: 'plan', versionId: 'version', code: 'starter', revision: 1, terms }).terms).toEqual(terms)
    expect(() => parsePlan({ planId: 'plan', versionId: 'version', code: 'starter', revision: 1, terms: { ...terms, priceVnd: '4900000' } })).toThrow()
  })
  it('keeps a scheduled next-month change separate from the effective terms', () => {
    const plan = parsePlan({ planId: 'plan', versionId: 'v1', code: 'starter', revision: 1, terms, effectiveFrom: '2026-01-01T00:00:00Z',
      scheduled: { versionId: 'v2', revision: 2, terms: { ...terms, priceVnd: 5900000 }, effectiveFrom: '2026-10-31T17:00:00Z' } })
    expect(plan.terms.priceVnd).toBe(4900000)
    expect(plan.scheduled).toEqual({ versionId: 'v2', revision: 2, terms: { ...terms, priceVnd: 5900000 }, effectiveFrom: '2026-10-31T17:00:00Z' })
    expect(parsePlan({ planId: 'plan', versionId: 'v1', code: 'starter', revision: 1, terms, effectiveFrom: null, scheduled: null }).scheduled).toBeNull()
    expect(() => parsePlan({ planId: 'plan', versionId: 'v1', code: 'starter', revision: 1, terms, scheduled: { versionId: 'v2', revision: 2, terms } })).toThrow()
  })
  it('replaces a pending change against its version and cancels it through the platform endpoint', async () => {
    const scheduledPlan = { planId: 'plan', versionId: 'v1', code: 'starter', revision: 1, terms, effectiveFrom: null,
      scheduled: { versionId: 'v2', revision: 2, terms, effectiveFrom: '2026-10-31T17:00:00Z' } }
    const csrf = () => new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'fixture' }))
    const fetcher = vi.fn()
      .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(new Response(JSON.stringify(scheduledPlan)))
      .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(new Response(JSON.stringify({ ...scheduledPlan, versionId: 'v3', scheduled: null })))
    vi.stubGlobal('fetch', fetcher)
    await updatePlan(scheduledPlan, terms)
    expect(JSON.parse(fetcher.mock.calls[1][1].body).expectedVersionId).toBe('v2')
    const cancelled = await cancelScheduledPlanChange(scheduledPlan)
    expect(fetcher.mock.calls[3][0]).toBe('/api/v1/platform/subscription-plans/plan/scheduled-change/cancel')
    expect(JSON.parse(fetcher.mock.calls[3][1].body)).toEqual({ expectedVersionId: 'v2' })
    expect(cancelled.scheduled).toBeNull()
    await expect(cancelScheduledPlanChange({ ...scheduledPlan, scheduled: null })).rejects.toThrow()
  })
  it('keeps unknown payment fields null and separates payment from readiness', () => {
    const status = parseStatus({ order: { orderId: 'order', terms, paymentStatus: 'PENDING', checkoutUrl: null, createdAt: '2026-10-23T00:00:00Z',
      providerOrderCode: 123456, confirmedAt: null, expiresAt: '2026-10-23T00:30:00Z', failureCode: null, observedPaidAmount: null }, applicationState: 'NOT_APPLIED',
    workspace: { organizationId: null, state: 'NOT_STARTED', failureCode: null } })
    expect(status.order?.observedPaidAmount).toBeNull()
    expect(status.order?.confirmedAt).toBeNull()
    expect(status.order?.providerOrderCode).toBe(123456)
    expect(status.workspace?.organizationId).toBeNull()
    expect(status.applicationState).toBe('NOT_APPLIED')
    expect(status.order?.instructions).toBeNull()
  })
  it('accepts complete transfer instructions and rejects malformed ones', () => {
    const order = { orderId: 'order', terms, paymentStatus: 'PENDING', checkoutUrl: null, createdAt: '2026-10-23T00:00:00Z',
      providerOrderCode: 123456, confirmedAt: null, expiresAt: '2026-10-23T00:30:00Z', failureCode: null, observedPaidAmount: null }
    const instructions = { qrCode: 'qr', bankBin: '970422', accountNumber: '1133', accountName: 'ADAPT', transferDescription: 'STA123456' }
    const parse = (value: unknown) => parseStatus({ order: { ...order, instructions: value }, applicationState: 'NOT_APPLIED', workspace: null })
    expect(parse(instructions).order?.instructions).toEqual(instructions)
    expect(() => parse({ ...instructions, bankBin: '97042' })).toThrow()
    expect(() => parse({ ...instructions, transferDescription: ' ' })).toThrow()
  })
  it('requires a scoped CSRF request before mutations and surfaces server failure', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ headerName: 'X-CSRF-TOKEN', token: 'fixture' })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'CONFLICT', message: 'Review changed terms.' }), { status: 409 }))
    vi.stubGlobal('fetch', fetcher)
    await expect(request('/api/v1/registration/subscription/orders', 'POST', {})).rejects.toBeInstanceOf(SubscriptionApiError)
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/registration/csrf')
    expect(fetcher.mock.calls[1][1].headers['X-CSRF-TOKEN']).toBe('fixture')
  })
  it('retains real workspace administrator and current plan fields, including nullable names', async () => {
    const workspace = { organizationId: 'org', name: 'Acme', status: 'SUSPENDED', setupState: 'READY',
      subscription: { status: 'ACTIVE', current: { name: 'Purchased Starter', startsAt: '2026-11-01T00:00:00Z', endsAt: '2026-12-01T00:00:00Z' } },
      administrators: [{ accountId: 'admin', fullName: null, email: 'admin@example.test', active: false, accountActive: true }] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([workspace]))))
    expect(await getWorkspaces()).toMatchObject([workspace])
  })
  it('preserves absent current subscription and empty administrator assignments', async () => {
    const workspace = { organizationId: 'org', name: 'Acme', status: 'ACTIVE', setupState: 'FAILED',
      subscription: { status: 'NONE', current: null }, administrators: [] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([workspace]))))
    expect(await getWorkspaces()).toMatchObject([workspace])
  })
  it('rejects malformed administrator flags instead of treating strings as true', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([{
      organizationId: 'org', name: 'Acme', status: 'ACTIVE', setupState: 'READY',
      subscription: { status: 'NONE', current: null },
      administrators: [{ accountId: 'admin', fullName: null, email: 'admin@example.test', active: 'false', accountActive: true }],
    }]))))
    await expect(getWorkspaces()).rejects.toThrow('Invalid server state.')
  })
})
