import type { Member, Order, PendingActivation, Summary } from '../../subscription/subscriptionApi'

export type AlertLevel = 'ok' | 'warning' | 'critical'

export const SEAT_WARNING_RATIO = 0.9
export const EXPIRY_WARNING_DAYS = 14
const DAY_MS = 24 * 60 * 60 * 1000

export const DASHBOARD_ROLES = ['ORGANIZATION_ADMINISTRATOR', 'LD_MANAGER', 'DOMAIN_EXPERT', 'EMPLOYEE'] as const

// Matches the backend catalog rule: ACTIVE and PUBLISHED target roles are both available to employees.
const PUBLISHED_TARGET_ROLE_STATUSES = new Set(['ACTIVE', 'PUBLISHED'])

export function publishedTargetRoleCount(statuses: string[]) {
  return statuses.filter(status => PUBLISHED_TARGET_ROLE_STATUSES.has(status.toUpperCase())).length
}

export function isActiveMember(member: Member) {
  return member.active && member.accountActive
}

export function memberStats(members: Member[]) {
  const active = members.filter(isActiveMember)
  const byRole = Object.fromEntries(DASHBOARD_ROLES.map(role => [role, 0])) as Record<(typeof DASHBOARD_ROLES)[number], number>
  for (const member of active) {
    for (const role of member.roles) {
      if (role in byRole) byRole[role as keyof typeof byRole] += 1
    }
  }
  return { total: members.length, active: active.length, inactive: members.length - active.length, byRole }
}

export function seatStatus(summary: Pick<Summary, 'usedSeats' | 'allocatedSeats'>) {
  const { usedSeats: used, allocatedSeats: allocated } = summary
  const ratio = allocated > 0 ? used / allocated : null
  let level: AlertLevel = 'ok'
  if (allocated > 0 && used >= allocated) level = 'critical'
  else if (ratio !== null && ratio >= SEAT_WARNING_RATIO) level = 'warning'
  return { used, allocated, percent: ratio === null ? null : Math.round(ratio * 100), level }
}

export function subscriptionStatus(
  summary: Pick<Summary, 'subscriptionStatus' | 'current' | 'scheduled'>,
  now: Date = new Date(),
) {
  const endsAt = summary.current ? new Date(summary.current.endsAt) : null
  const daysRemaining = endsAt && !Number.isNaN(endsAt.getTime())
    ? Math.ceil((endsAt.getTime() - now.getTime()) / DAY_MS)
    : null
  let level: AlertLevel = 'ok'
  if (summary.subscriptionStatus !== 'ACTIVE' || daysRemaining === null || daysRemaining <= 0) level = 'critical'
  else if (daysRemaining <= EXPIRY_WARNING_DAYS && !summary.scheduled) level = 'warning'
  return { planName: summary.current?.terms.name ?? null, endsAt: summary.current?.endsAt ?? null, daysRemaining, level }
}

export function actionItems(members: Member[], invitations: PendingActivation[]) {
  const pending = invitations.filter(invitation => invitation.state === 'PENDING')
  return {
    pendingInvitations: pending.length,
    expiredInvitations: invitations.filter(invitation => invitation.state === 'EXPIRED').length,
    failedDeliveries: pending.filter(invitation => invitation.deliveryStatus === 'FAILED').length,
    employeesMissingAssignment: members.filter(member =>
      isActiveMember(member) && member.roles.includes('EMPLOYEE') &&
      (!member.departmentId || !member.jobPositionReferenceId || !member.targetRoleId)).length,
  }
}

export function membersByDepartment(members: Member[]) {
  const counts = new Map<string | null, number>()
  for (const member of members.filter(isActiveMember)) {
    const key = member.departmentName?.trim() || null
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => (a.name === null ? 1 : b.name === null ? -1 : b.count - a.count || a.name.localeCompare(b.name)))
}

export type DashboardRole = (typeof DASHBOARD_ROLES)[number]

/** One role per active member (highest privilege first) so stacked rows add up to department headcount. */
export function primaryRole(member: Member): DashboardRole | null {
  return DASHBOARD_ROLES.find(role => member.roles.includes(role)) ?? null
}

export function departmentRoleMatrix(members: Member[]) {
  const rows = new Map<string | null, Record<DashboardRole, number>>()
  for (const member of members.filter(isActiveMember)) {
    const role = primaryRole(member)
    if (!role) continue
    const key = member.departmentName?.trim() || null
    const counts = rows.get(key) ?? Object.fromEntries(DASHBOARD_ROLES.map(item => [item, 0])) as Record<DashboardRole, number>
    counts[role] += 1
    rows.set(key, counts)
  }
  return [...rows.entries()]
    .map(([name, counts]) => ({ name, counts, total: DASHBOARD_ROLES.reduce((sum, role) => sum + counts[role], 0) }))
    .sort((a, b) => (a.name === null ? 1 : b.name === null ? -1 : b.total - a.total || a.name.localeCompare(b.name)))
}

export function accountStatusMix(members: Member[], invitations: PendingActivation[]) {
  const pending = invitations.filter(invitation => invitation.state === 'PENDING')
  const failed = pending.filter(invitation => invitation.deliveryStatus === 'FAILED').length
  const active = members.filter(isActiveMember).length
  return {
    active,
    inactive: members.length - active,
    pending: pending.length - failed,
    deliveryFailed: failed,
    expired: invitations.filter(invitation => invitation.state === 'EXPIRED').length,
  }
}

/** Invitations created per 7-day window, oldest first, the last window ending at `now`. */
export function invitationsPerWeek(invitations: PendingActivation[], weeks = 8, now: Date = new Date()) {
  const end = now.getTime()
  const buckets = Array.from({ length: weeks }, (_, index) => ({ start: new Date(end - (weeks - index) * 7 * DAY_MS), count: 0 }))
  for (const invitation of invitations) {
    const created = new Date(invitation.createdAt).getTime()
    if (Number.isNaN(created) || created > end) continue
    const index = weeks - 1 - Math.floor((end - created) / (7 * DAY_MS))
    if (index >= 0) buckets[index].count += 1
  }
  return buckets
}

export function assignmentCompleteness(members: Member[]) {
  const employees = members.filter(member => isActiveMember(member) && member.roles.includes('EMPLOYEE'))
  return {
    employees: employees.length,
    department: employees.filter(member => member.departmentId).length,
    jobPosition: employees.filter(member => member.jobPositionReferenceId).length,
    targetRole: employees.filter(member => member.targetRoleId).length,
  }
}

export function statusCounts(statuses: string[]) {
  const counts = new Map<string, number>()
  for (const status of statuses) counts.set(status || 'UNKNOWN', (counts.get(status || 'UNKNOWN') ?? 0) + 1)
  return [...counts.entries()].map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count || a.status.localeCompare(b.status))
}

export function labelCounts<T extends string>(nodes: { label: T }[], labels: readonly T[]) {
  return labels.map(label => ({ label, count: nodes.filter(node => node.label === label).length }))
}

export function subscriptionTimeline(summary: Pick<Summary, 'current' | 'scheduled'>, now: Date = new Date()) {
  if (!summary.current) return null
  const start = new Date(summary.current.startsAt).getTime(), end = new Date(summary.current.endsAt).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null
  const elapsed = Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)))
  return { startsAt: summary.current.startsAt, endsAt: summary.current.endsAt, elapsedPercent: Math.round(elapsed * 100),
    renewal: summary.scheduled ? { startsAt: summary.scheduled.startsAt, planName: summary.scheduled.terms.name } : null }
}

const PAID_STATUSES = new Set(['PAID'])

export function paymentSummary(orders: Order[], recent = 6) {
  const paid = orders.filter(order => PAID_STATUSES.has(order.paymentStatus))
  return {
    paidCount: paid.length,
    totalPaidVnd: paid.reduce((sum, order) => sum + (order.observedPaidAmount ?? order.terms.priceVnd + (order.addonAmountVnd ?? 0)), 0),
    recent: [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, recent),
  }
}