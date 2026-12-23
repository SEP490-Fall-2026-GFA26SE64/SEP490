import { describe, expect, it } from 'vitest'
import type { Workspace } from '../subscription/subscriptionApi'
import type { FinanceSummary } from './platformDashboardApi'
import { financeRatios, organizationMetrics, organizationsPerMonth, paymentGroups } from './platformDashboardMetrics'

const row = (id: string, overrides: Partial<Workspace> = {}): Workspace => ({
  organizationId: id, name: id, status: 'ACTIVE', setupState: 'READY', workspaceSlug: id, industry: null, headcount: null, country: null,
  createdAt: '2026-12-02T00:00:00Z', subscription: { status: 'NONE', current: null }, administrators: [], usedSeats: 0, allocatedSeats: 0, ...overrides,
})
const now = new Date('2026-12-10T00:00:00Z')

describe('platform dashboard metrics', () => {
  it('groups payment statuses into confirmed, pending and unpaid and ignores development bypasses', () => {
    expect(paymentGroups([
      { status: 'PAID', orders: 2 }, { status: 'PENDING', orders: 1 }, { status: 'CREATING', orders: 1 }, { status: 'UNKNOWN', orders: 1 },
      { status: 'PARTIAL', orders: 1 }, { status: 'UNPAID_TERMINAL', orders: 3 }, { status: 'EXCEPTION', orders: 1 }, { status: 'DEV_BYPASSED', orders: 9 },
    ])).toEqual({ confirmed: 2, pending: 4, unpaid: 4 })
  })

  it('derives finance ratios and leaves undefined ratios empty', () => {
    const months = [{ month: '2026-11', revenueVnd: 200, paidOrders: 1 }, { month: '2026-12', revenueVnd: 300, paidOrders: 2 }]
    const summary = { paidRevenueVnd: 500, paidOrders: 3, payingOrganizations: 2, monthlyRevenue: months,
      statusBreakdown: [{ status: 'PAID', orders: 3 }, { status: 'UNPAID_TERMINAL', orders: 1 }, { status: 'DEV_BYPASSED', orders: 5 }] } as FinanceSummary
    expect(financeRatios(summary)).toMatchObject({ successRate: 75, averageOrder: 167, revenuePerOrganization: 250, currentMonth: 300, monthOverMonth: 50 })
    expect(financeRatios({ ...summary, paidOrders: 0, payingOrganizations: 0, statusBreakdown: [], monthlyRevenue: [months[1]] }))
      .toMatchObject({ successRate: null, averageOrder: null, revenuePerOrganization: null, monthOverMonth: null })
  })

  it('sums seats, counts coverage and lists subscriptions ending within 30 days', () => {
    const active = (endsAt: string) => ({ status: 'ACTIVE', current: { name: 'Starter', startsAt: '2026-11-01T00:00:00Z', endsAt } })
    const metrics = organizationMetrics([
      row('soon', { subscription: active('2026-12-15T00:00:00Z'), usedSeats: 4, allocatedSeats: 5 }),
      row('later', { subscription: active('2027-03-01T00:00:00Z'), usedSeats: 2, allocatedSeats: 5, createdAt: '2026-10-01T00:00:00Z' }),
      row('none', { status: 'SUSPENDED' }),
    ], now)
    expect(metrics).toMatchObject({ total: 3, newThisMonth: 2, activeSubscriptions: 2, coverage: 67, usedSeats: 6, allocatedSeats: 10, utilization: 60, needsAttention: 1 })
    expect(metrics.expiring.map(item => [item.row.organizationId, item.days])).toEqual([['soon', 5]])
    expect(organizationMetrics([row('x')], now).utilization).toBeNull()
  })

  it('buckets organizations by creation month for the last 12 months', () => {
    const buckets = organizationsPerMonth([row('a'), row('b', { createdAt: '2026-01-05T00:00:00Z' }), row('old', { createdAt: '2025-01-01T00:00:00Z' })], now)
    expect(buckets).toHaveLength(12)
    expect(buckets[0]).toEqual({ month: '2026-01', count: 1 })
    expect(buckets[11]).toEqual({ month: '2026-12', count: 1 })
  })
})
