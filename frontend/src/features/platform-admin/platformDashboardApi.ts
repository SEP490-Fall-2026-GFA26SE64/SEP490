import { request } from '../subscription/subscriptionApi'

export type PaymentKind = 'PURCHASE' | 'RENEWAL' | 'SEAT_ADDON' | string

export interface FinanceSummary {
  paidRevenueVnd: number
  paidOrders: number
  pendingOrders: number
  failedOrders: number
  partialOrders: number
  partialReceivedVnd: number
  currency: string
  generatedAt: string
  statusBreakdown: { status: string; orders: number }[]
  monthlyRevenue: { month: string; revenueVnd: number; paidOrders: number }[]
  revenueByKind: { kind: PaymentKind; revenueVnd: number; paidOrders: number }[]
  recentTransactions: {
    orderId: string; kind: PaymentKind; organizationId: string | null; organizationName: string | null
    planName: string; amountVnd: number; paymentStatus: string; createdAt: string; paidAt: string | null
  }[]
  revenueByPlan: { plan: string; revenueVnd: number; paidOrders: number }[]
  payingOrganizations: number
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid server response.')
  return value as Record<string, unknown>
}
function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Invalid server text.')
  return value
}
function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Invalid server number.')
  return value
}
function optionalText(value: unknown): string | null { return value == null ? null : text(value) }
function list<T>(value: unknown, parse: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Invalid server list.')
  return value.map(item => parse(object(item)))
}

export function parseFinanceSummary(value: unknown): FinanceSummary {
  const v = object(value)
  return {
    paidRevenueVnd: count(v.paidRevenueVnd), paidOrders: count(v.paidOrders), pendingOrders: count(v.pendingOrders),
    failedOrders: count(v.failedOrders), partialOrders: count(v.partialOrders), partialReceivedVnd: count(v.partialReceivedVnd),
    currency: text(v.currency), generatedAt: text(v.generatedAt),
    statusBreakdown: list(v.statusBreakdown, s => ({ status: text(s.status), orders: count(s.orders) })),
    monthlyRevenue: list(v.monthlyRevenue, m => ({ month: text(m.month), revenueVnd: count(m.revenueVnd), paidOrders: count(m.paidOrders) })),
    revenueByKind: list(v.revenueByKind, k => ({ kind: text(k.kind), revenueVnd: count(k.revenueVnd), paidOrders: count(k.paidOrders) })),
    recentTransactions: list(v.recentTransactions, t => ({
      orderId: text(t.orderId), kind: text(t.kind), organizationId: optionalText(t.organizationId),
      organizationName: optionalText(t.organizationName), planName: text(t.planName), amountVnd: count(t.amountVnd),
      paymentStatus: text(t.paymentStatus), createdAt: text(t.createdAt), paidAt: optionalText(t.paidAt),
    })),
    revenueByPlan: v.revenueByPlan == null ? [] : list(v.revenueByPlan, p => ({ plan: text(p.plan), revenueVnd: count(p.revenueVnd), paidOrders: count(p.paidOrders) })),
    payingOrganizations: v.payingOrganizations == null ? 0 : count(v.payingOrganizations),
  }
}

export async function getFinanceSummary(): Promise<FinanceSummary> {
  return parseFinanceSummary(await request('/api/v1/platform/finance/summary'))
}
