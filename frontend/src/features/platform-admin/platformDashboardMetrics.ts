import type { Workspace } from '../subscription/subscriptionApi'
import type { FinanceSummary } from './platformDashboardApi'

const DAY = 86_400_000

export type PaymentGroup = 'confirmed' | 'pending' | 'unpaid'
const GROUP_OF: Record<string, PaymentGroup> = {
  PAID: 'confirmed',
  CREATING: 'pending', PENDING: 'pending', UNKNOWN: 'pending', PARTIAL: 'pending',
  UNPAID_TERMINAL: 'unpaid', EXCEPTION: 'unpaid',
}

/** Orders grouped into the three states the platform tracks; development bypasses are not payments and are left out. */
export function paymentGroups(breakdown: FinanceSummary['statusBreakdown']): Record<PaymentGroup, number> {
  const groups: Record<PaymentGroup, number> = { confirmed: 0, pending: 0, unpaid: 0 }
  breakdown.forEach(item => { const group = GROUP_OF[item.status]; if (group) groups[group] += item.orders })
  return groups
}

export function paymentGroupOf(status: string): PaymentGroup | null { return GROUP_OF[status] ?? null }

export function financeRatios(summary: FinanceSummary) {
  const groups = paymentGroups(summary.statusBreakdown)
  const settled = groups.confirmed + groups.pending + groups.unpaid
  const months = summary.monthlyRevenue
  const current = months.at(-1)?.revenueVnd ?? 0
  const previous = months.at(-2)?.revenueVnd ?? 0
  return {
    groups,
    successRate: settled ? Math.round(groups.confirmed / settled * 100) : null,
    averageOrder: summary.paidOrders ? Math.round(summary.paidRevenueVnd / summary.paidOrders) : null,
    revenuePerOrganization: summary.payingOrganizations ? Math.round(summary.paidRevenueVnd / summary.payingOrganizations) : null,
    currentMonth: current,
    monthOverMonth: previous ? Math.round((current - previous) / previous * 100) : null,
  }
}

export function countBy<T>(rows: T[], key: (row: T) => string | null | undefined, fallback: string) {
  const counts = new Map<string, number>()
  rows.forEach(row => { const value = key(row)?.trim() || fallback; counts.set(value, (counts.get(value) ?? 0) + 1) })
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

/** Organizations created in each of the last `months` calendar months, oldest first. */
export function organizationsPerMonth(rows: Workspace[], now = new Date(), months = 12) {
  const buckets = Array.from({ length: months }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1 - index), 1))
    return { month: date.toISOString().slice(0, 7), count: 0 }
  })
  rows.forEach(row => { const bucket = buckets.find(item => row.createdAt?.startsWith(item.month)); if (bucket) bucket.count++ })
  return buckets
}

export function organizationMetrics(rows: Workspace[], now = new Date()) {
  const used = rows.reduce((sum, row) => sum + (row.usedSeats ?? 0), 0)
  const allocated = rows.reduce((sum, row) => sum + (row.allocatedSeats ?? 0), 0)
  const active = rows.filter(row => row.subscription.status === 'ACTIVE')
  const expiring = active
    .map(row => ({ row, days: row.subscription.current ? Math.ceil((Date.parse(row.subscription.current.endsAt) - now.getTime()) / DAY) : NaN }))
    .filter(item => item.days >= 0 && item.days <= 30)
    .sort((a, b) => a.days - b.days)
  const month = now.toISOString().slice(0, 7)
  return {
    total: rows.length,
    newThisMonth: rows.filter(row => row.createdAt?.startsWith(month)).length,
    activeSubscriptions: active.length,
    coverage: rows.length ? Math.round(active.length / rows.length * 100) : 0,
    usedSeats: used,
    allocatedSeats: allocated,
    utilization: allocated ? Math.round(used / allocated * 100) : null,
    expiring,
    needsAttention: rows.filter(row => row.status === 'SUSPENDED' || row.setupState === 'FAILED').length,
  }
}
