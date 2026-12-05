import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../../shared/i18n/LanguageContext'
import { PaymentStatusPanel } from './PaymentStatusPanel'
import { enterWorkspace, type Status } from './subscriptionApi'

vi.mock('./subscriptionApi', async importOriginal => ({
  ...await importOriginal<typeof import('./subscriptionApi')>(),
  enterWorkspace: vi.fn(),
}))

const pending: Status = { order: { orderId: 'order', terms: { name: 'Starter', description: 'Description', priceVnd: 4900000, currency: 'VND', durationMonths: 1, employeeSeats: 20 },
  paymentStatus: 'PAID', checkoutUrl: null, providerOrderCode: 123456, confirmedAt: '2026-10-23T00:10:00Z', observedPaidAmount: 4900000, failureCode: null, createdAt: '2026-10-23T00:00:00Z', expiresAt: '2026-10-23T00:30:00Z',
  kind: 'REGISTRATION', addonSeats: 0, addonAmountVnd: 0, seatAddonKind: null, instructions: null },
applicationState: 'NOT_APPLIED', workspace: { organizationId: null, state: 'NOT_STARTED', failureCode: null } }
const instructions = { qrCode: '00020101021238570010A000000727', bankBin: '970422', accountNumber: '113366668888',
  accountName: 'ADAPT LEARN GRAPH', transferDescription: 'STA123456' }
const awaiting = (extra: Partial<NonNullable<Status['order']>>): Status => ({ ...pending, order: { ...pending.order!, paymentStatus: 'PENDING',
  confirmedAt: null, observedPaidAmount: null, createdAt: new Date(Date.now() - 60_000).toISOString(),
  expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(), ...extra } })
describe('Truthful payment status', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals() })
  function show(status: Status) {
    render(<QueryClientProvider client={new QueryClient()}><LanguageProvider><MemoryRouter>
      <PaymentStatusPanel status={status} guest principal="owner" base="/api/v1/registration/subscription" refresh={() => {}} />
    </MemoryRouter></LanguageProvider></QueryClientProvider>)
  }
  it('paid does not imply active or workspace-ready', () => {
    show(pending)
    expect(screen.getByText('Payment confirmed')).toBeTruthy()
    expect(screen.getByText('Not activated')).toBeTruthy()
    expect(screen.getByText('Workspace not ready')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Enter workspace' })).toBeNull()
    expect(screen.getByText('123456')).toBeTruthy()
    expect(screen.getByText('System confirmation time')).toBeTruthy()
  })
  it('offers workspace handoff only after committed activation and readiness', () => {
    show({ ...pending, applicationState: 'APPLIED', workspace: { organizationId: 'organization', state: 'READY', failureCode: null } })
    expect(screen.getByRole('button', { name: 'Enter workspace' })).toBeTruthy()
  })
  it('labels development bypass without implying money was received or offering checkout', () => {
    show({ ...pending, order: { ...pending.order!, paymentStatus: 'DEV_BYPASSED',
      observedPaidAmount: null, confirmedAt: null }, applicationState: 'APPLIED',
      workspace: { organizationId: 'organization', state: 'READY', failureCode: null } })
    expect(screen.getByText('Development payment bypass')).toBeTruthy()
    expect(screen.getByText('Development bypass (not paid)')).toBeTruthy()
    expect(screen.getByText('No payment received')).toBeTruthy()
    expect(screen.queryByText('Payment confirmed')).toBeNull()
    expect(screen.queryByText('Thank you for your payment')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Open payOS checkout' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reconcile payment' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Enter workspace' })).toBeTruthy()
  })
  it('shows the in-app English bank transfer checkout instead of the payOS page', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    show(awaiting({ checkoutUrl: 'https://pay.payos.vn/web/link', instructions }))
    expect(screen.getByRole('tab', { name: 'Payment details' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('Order total')).toBeTruthy()
    expect(screen.queryByRole('img', { name: 'VietQR payment code' })).toBeNull()
    await user.click(screen.getByRole('tab', { name: 'Pay now' }))
    expect(screen.queryByText('Order total')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Pay by bank transfer' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'VietQR payment code' })).toBeTruthy()
    expect(screen.getByText('MB Bank')).toBeTruthy()
    expect(screen.getByText('STA123456')).toBeTruthy()
    expect(screen.getByText('Waiting for your transfer')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Open payOS checkout' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Copy Transfer content' }))
    expect(writeText).toHaveBeenCalledWith('STA123456')
    expect(await screen.findByText('Copied')).toBeTruthy()
  })
  it('keeps the payOS link for orders created before in-app instructions existed', () => {
    show(awaiting({ checkoutUrl: 'https://pay.payos.vn/web/link' }))
    expect(screen.getByRole('link', { name: 'Open payOS checkout' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Pay by bank transfer' })).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
  })
  it('hides transfer details after the checkout deadline', () => {
    show(awaiting({ instructions, expiresAt: new Date(Date.now() - 1000).toISOString() }))
    expect(screen.queryByRole('img', { name: 'VietQR payment code' })).toBeNull()
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.getByText(/checkout deadline has passed/)).toBeTruthy()
  })
  it('enters the provisioned workspace under its slug URL', async () => {
    vi.mocked(enterWorkspace).mockResolvedValue({ accountId: 'owner', organizationId: 'organization', email: 'owner@example.test',
      fullName: 'Owner', roles: ['ORGANIZATION_ADMINISTRATOR'], stage: 'COMPLETE', workspaceReady: true, workspaceSlug: 'acme-learning' } as never)
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    show({ ...pending, applicationState: 'APPLIED', workspace: { organizationId: 'organization', state: 'READY', failureCode: null } })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Enter workspace' }))
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/workspace/acme-learning/admin/subscription'))
  })
})