import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../../shared/i18n/LanguageContext'
import type { Workspace } from '../subscription/subscriptionApi'
import { PlatformDashboard } from './PlatformDashboardPage'

const workspace = (id: string, overrides: Partial<Workspace> = {}): Workspace => ({
  organizationId: id, name: `Org ${id}`, status: 'ACTIVE', setupState: 'READY', workspaceSlug: id, industry: null,
  headcount: null, country: null, createdAt: '2026-10-20T03:00:00Z',
  subscription: { status: 'ACTIVE', current: { name: 'Starter', startsAt: '2026-11-01T00:00:00Z', endsAt: '2026-12-01T00:00:00Z' } },
  administrators: [], usedSeats: 0, allocatedSeats: 0, ...overrides,
})
const months = Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, '0')}`, revenueVnd: i === 11 ? 1_000_000 : 0, paidOrders: i === 11 ? 1 : 0 }))
const finance = {
  paidRevenueVnd: 1_000_000, paidOrders: 1, pendingOrders: 2, failedOrders: 3, partialOrders: 1, partialReceivedVnd: 50_000,
  currency: 'VND', generatedAt: '2026-12-01T00:00:00Z',
  statusBreakdown: [{ status: 'PAID', orders: 1 }, { status: 'DEV_BYPASSED', orders: 4 }],
  monthlyRevenue: months,
  revenueByKind: [{ kind: 'PURCHASE', revenueVnd: 1_000_000, paidOrders: 1 }, { kind: 'RENEWAL', revenueVnd: 0, paidOrders: 0 },
    { kind: 'SEAT_ADDON', revenueVnd: 0, paidOrders: 0 }],
  recentTransactions: [{ orderId: 'o1', kind: 'PURCHASE', organizationId: 'a', organizationName: 'Org a', planName: 'Starter',
    amountVnd: 1_000_000, paymentStatus: 'PAID', createdAt: '2026-12-01T00:00:00Z', paidAt: '2026-12-01T00:05:00Z' }],
}
const clients: QueryClient[] = []
function show(path = '/platform-admin/dashboard') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  clients.push(client)
  render(<QueryClientProvider client={client}><LanguageProvider><MemoryRouter initialEntries={[path]}>
    <PlatformDashboard principal="platform" />
  </MemoryRouter></LanguageProvider></QueryClientProvider>)
}
function json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status }) }
function route(handlers: Record<string, () => Promise<Response>>) {
  return vi.fn((path: string) => handlers[path]?.() ?? Promise.reject(new Error(`unexpected ${path}`)))
}

describe('Platform administrator dashboard', () => {
  beforeEach(() => localStorage.setItem('app_language', 'en'))
  afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); vi.unstubAllGlobals() })

  it('shows organization KPIs and distributions from the workspace directory by default', async () => {
    const fetcher = route({ '/api/v1/platform/workspaces': () => Promise.resolve(json([
      workspace('a', { usedSeats: 3, allocatedSeats: 4 }), workspace('b', { status: 'SUSPENDED', setupState: 'FAILED', subscription: { status: 'NONE', current: null } }),
    ])) })
    vi.stubGlobal('fetch', fetcher)
    show()
    const kpis = await screen.findByRole('region', { name: 'Organization KPIs' })
    expect(within(kpis).getByText('Total organizations').closest('[class*="border"]')?.textContent).toContain('2')
    expect(within(kpis).getByText('Seat utilization').closest('[class*="border"]')?.textContent).toContain('75%')
    expect(within(screen.getByRole('list', { name: 'Current plans' })).getByText('Starter')).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Newest organizations' })).getByText('Org b')).toBeTruthy()
    expect(fetcher).not.toHaveBeenCalledWith('/api/v1/platform/finance/summary', expect.anything())
    expect(screen.getByRole('tab', { name: 'Organizations' }).getAttribute('aria-selected')).toBe('true')
  })

  it('shows an explicit empty organization state', async () => {
    vi.stubGlobal('fetch', route({ '/api/v1/platform/workspaces': () => Promise.resolve(json([])) }))
    show()
    expect(await screen.findByText('No organizations have been provisioned yet.')).toBeTruthy()
  })

  it('switches to finance and renders revenue, reconciliation warning and transactions', async () => {
    vi.stubGlobal('fetch', route({
      '/api/v1/platform/workspaces': () => Promise.resolve(json([])),
      '/api/v1/platform/finance/summary': () => Promise.resolve(json(finance)),
    }))
    show()
    await screen.findByText('No organizations have been provisioned yet.')
    await userEvent.click(screen.getByRole('tab', { name: 'Finance' }))
    const kpis = await screen.findByRole('region', { name: 'Finance KPIs' })
    expect(within(kpis).getByText('Paid revenue').closest('[class*="border"]')?.textContent).toMatch(/1,000,000/)
    expect(screen.getByRole('status').textContent).toContain('1 partially paid order(s)')
    expect(screen.getByRole('img', { name: 'Monthly revenue' })).toBeTruthy()
    const statuses = screen.getByRole('group', { name: 'Orders by payment status' })
    expect(within(statuses).getByText('Payment confirmed')).toBeTruthy()
    expect(within(statuses).getByText('Pending')).toBeTruthy()
    expect(within(statuses).getByText('Unpaid')).toBeTruthy()
    expect(statuses.textContent).not.toContain('Development bypass')
    expect(within(kpis).getByText('Payment success rate').closest('[class*="border"]')?.textContent).toContain('100%')
    expect(screen.getByRole('table').textContent).toContain('Org a')
  })

  it('opens the finance tab from the query string and surfaces failures with retry', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ code: 'FORBIDDEN', message: 'Not permitted.' }, 403))
      .mockResolvedValueOnce(json({ ...finance, partialOrders: 0, recentTransactions: [] }))
    vi.stubGlobal('fetch', fetcher)
    show('/platform-admin/dashboard?tab=finance')
    expect(await screen.findByText('Not permitted.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No payment orders yet.')).toBeTruthy()
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/platform/finance/summary')
  })
})
