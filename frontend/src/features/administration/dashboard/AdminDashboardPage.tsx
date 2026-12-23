import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Gauge as GaugeIcon,
  LayoutDashboard,
  MailWarning,
  Network,
  PieChart,
  Receipt,
  Settings,
  Target,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { AdminPageLayout } from '../AdminPageLayout'
import { Badge } from '../../../shared/components/ui/Badge'
import { buttonVariants } from '../../../shared/components/ui/Button'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { BarList, ChartLegend, ColumnChart, DonutChart, Gauge, InlineLegend, ProgressRing, StackedBar, StackedRows, type ChartSegment } from '../../../shared/components/charts/Charts'
import { percentOf } from '../../../shared/components/charts/chartMath'
import { fetchDepartments } from '../../../shared/api/departmentApi'
import { fetchJobPositions } from '../../../shared/api/jobPositionApi'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'
import { cn } from '../../../shared/lib/utils'
import { DashboardSection, SectionPicker } from '../../../shared/components/ui/DashboardSections'
import { useDashboardSection } from '../../../shared/components/ui/useDashboardSection'
import { KNOWLEDGE_GRAPH_LABELS } from '../../guest/platformCatalogApi'
import { fetchOrganizationKnowledgeGraph } from '../knowledge-graph/organizationKnowledgeGraphApi'
import { getIdentity, getMembers, getPendingActivations, getSummary, type Identity } from '../../subscription/subscriptionApi'
import { Failure, Loading, StateLabel } from '../../subscription/SubscriptionFeedback'
import { useCopy } from '../../subscription/SubscriptionFeedback.helpers'
import {
  DASHBOARD_ROLES,
  accountStatusMix,
  actionItems,
  assignmentCompleteness,
  departmentRoleMatrix,
  invitationsPerWeek,
  labelCounts,
  memberStats,
  paymentSummary,
  publishedTargetRoleCount,
  seatStatus,
  statusCounts,
  subscriptionStatus,
  subscriptionTimeline,
  type AlertLevel,
} from './adminDashboardMetrics'
import './adminDashboard.css'

type Copy = ReturnType<typeof useCopy>

const ROLE_LABELS: Record<string, [string, string]> = {
  ORGANIZATION_ADMINISTRATOR: ['Administrators', 'Quản trị viên'],
  LD_MANAGER: ['L&D Managers', 'Quản lý L&D'],
  DOMAIN_EXPERT: ['Experts', 'Chuyên gia'],
  EMPLOYEE: ['Employees', 'Nhân viên'],
}
const ROLE_TONES: Record<string, string> = { ORGANIZATION_ADMINISTRATOR: '--secondary-foreground', LD_MANAGER: '--primary', DOMAIN_EXPERT: '--warning', EMPLOYEE: '--success' }
const LABEL_NAMES: Record<string, [string, string]> = {
  JobPosition: ['Job positions', 'Vị trí công việc'], TargetRole: ['Target roles', 'Vị trí mục tiêu'], Level: ['Levels', 'Cấp độ'],
  Competency: ['Competencies', 'Năng lực'], MicroSkill: ['Skills', 'Kỹ năng'], LearningModule: ['Learning modules', 'Học phần'], Certificate: ['Certificates', 'Chứng chỉ'],
}
const LEVEL_TEXT: Record<AlertLevel, string> = { ok: 'text-foreground', warning: 'text-warning', critical: 'text-destructive' }
const LEVEL_TONE: Record<AlertLevel, string> = { ok: '--primary', warning: '--warning', critical: '--destructive' }
const PUBLISHED = new Set(['ACTIVE', 'PUBLISHED'])
const ADMIN_SECTIONS = ['subscription', 'people', 'structure'] as const

async function fetchTargetRoleStatuses(organization: string): Promise<string[]> {
  const response = await workspaceFetch(`/api/v1/organizations/${encodeURIComponent(organization)}/target-roles`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`Failed to fetch target roles: ${response.status}`)
  const data: unknown = await response.json()
  if (!Array.isArray(data)) throw new Error('Invalid target role response.')
  return data.map(role => String((role as { status?: unknown })?.status ?? '').toUpperCase())
}

export function AdminDashboardPage() {
  const c = useCopy()
  const identity = useQuery({ queryKey: ['workspace-identity'], queryFn: getIdentity, staleTime: 0 })
  if (identity.isPending) return <Loading fullscreen />
  if (identity.isError) return <Failure error={identity.error} />
  if (!identity.data?.accountId || !identity.data.organizationId || identity.data.stage !== 'COMPLETE' ||
    !identity.data.roles.includes('ORGANIZATION_ADMINISTRATOR')) {
    return <Failure error={new Error(c('System Administrator authentication is required.', 'Cần xác thực Quản trị hệ thống.'))} />
  }
  return <Dashboard identity={identity.data} organization={identity.data.organizationId} principal={identity.data.accountId} />
}

function Dashboard({ identity, organization, principal }: { identity: Identity; organization: string; principal: string }) {
  const c = useCopy()
  const summary = useQuery({ queryKey: ['subscription-summary', principal, organization], queryFn: () => getSummary(organization), refetchInterval: 30000 })
  const members = useQuery({ queryKey: ['subscription-members', principal, organization], queryFn: () => getMembers(organization) })
  const invitations = useQuery({ queryKey: ['member-activations', principal, organization], queryFn: () => getPendingActivations(organization) })
  const departments = useQuery({ queryKey: ['admin-dashboard-departments', organization], queryFn: () => fetchDepartments(organization) })
  const jobPositions = useQuery({ queryKey: ['admin-dashboard-job-positions', organization], queryFn: () => fetchJobPositions(organization) })
  const targetRoles = useQuery({ queryKey: ['admin-dashboard-target-roles', organization], queryFn: () => fetchTargetRoleStatuses(organization) })
  const graph = useQuery({ queryKey: ['admin-dashboard-knowledge-graph', organization], queryFn: ({ signal }) => fetchOrganizationKnowledgeGraph(organization, signal) })

  const stats = members.data ? memberStats(members.data) : null
  const seats = summary.data ? seatStatus(summary.data) : null
  const plan = summary.data ? subscriptionStatus(summary.data) : null
  const timeline = summary.data ? subscriptionTimeline(summary.data) : null
  const items = members.data && invitations.data ? actionItems(members.data, invitations.data) : null
  const publishedRoles = targetRoles.data ? publishedTargetRoleCount(targetRoles.data) : 0
  const [section, setSection] = useDashboardSection(ADMIN_SECTIONS)

  return (
    <AdminPageLayout
      icon={<LayoutDashboard size={26} aria-hidden="true" />}
      identity={identity}
      organizationName={summary.data?.organizationName}
      title={c('Dashboard', 'Bảng điều khiển')}
      description={c('Health of your organization workspace: members, seats, subscription and pending work.',
        'Tình trạng không gian tổ chức: thành viên, số chỗ, gói đăng ký và việc cần xử lý.')}
      actions={
        <Link to="/admin/users" className={buttonVariants({ size: 'sm' })}>
          <UserPlus className="mr-1.5 h-4 w-4" aria-hidden />
          {c('Invite users', 'Mời người dùng')}
        </Link>
      }
    >
      <div className="admin-dash">
        <SubscriptionAlerts c={c} seatsLevel={seats?.level} planLevel={plan?.level} daysRemaining={plan?.daysRemaining ?? null}
          subscriptionState={summary.data?.subscriptionStatus} />

        <section aria-label={c('Key metrics', 'Chỉ số chính')} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            <QueryStat key="members" query={members} c={c} testId="kpi-members" icon={<Users className="h-4 w-4" />} title={c('Active members', 'Thành viên hoạt động')}
              value={stats ? String(stats.active) : ''}
              description={stats ? c(`${stats.inactive} inactive · ${stats.total} total`, `${stats.inactive} vô hiệu hóa · tổng ${stats.total}`) : ''} />,
            <QueryStat key="seats" query={summary} c={c} testId="kpi-seats" icon={<GaugeIcon className="h-4 w-4" />} title={c('Employee seats', 'Chỗ nhân viên')}
              value={seats ? `${seats.used} / ${seats.allocated}` : ''} valueClassName={seats ? LEVEL_TEXT[seats.level] : undefined}
              description={seats?.percent != null ? c(`${seats.percent}% of purchased seats in use`, `Đã dùng ${seats.percent}% số chỗ đã mua`)
                : c('No seats purchased', 'Chưa mua chỗ nào')} />,
            <QueryStat key="subscription" query={summary} c={c} testId="kpi-subscription" icon={<CreditCard className="h-4 w-4" />} title={c('Subscription', 'Gói đăng ký')}
              value={plan?.planName ?? c('None', 'Không có')} valueClassName={plan ? LEVEL_TEXT[plan.level] : undefined}
              description={plan?.daysRemaining != null
                ? plan.daysRemaining > 0
                  ? c(`${plan.daysRemaining} days remaining · ends ${formatDate(plan.endsAt)}`, `Còn ${plan.daysRemaining} ngày · kết thúc ${formatDate(plan.endsAt)}`)
                  : c(`Ended ${formatDate(plan.endsAt)}`, `Đã kết thúc ${formatDate(plan.endsAt)}`)
                : summary.data ? <StateLabel value={summary.data.subscriptionStatus} /> : ''} />,
            <QueryStat key="roles" query={targetRoles} c={c} testId="kpi-target-roles" icon={<Target className="h-4 w-4" />} title={c('Published target roles', 'Target role đã publish')}
              value={String(publishedRoles)}
              description={c(`${targetRoles.data?.length ?? 0} target roles in total`, `Tổng ${targetRoles.data?.length ?? 0} target role`)} />,
          ].map((card, index) => <div key={index} className="ld-rise" style={{ '--i': index } as CSSProperties}>{card}</div>)}
        </section>

        <SectionPicker label={c('Show section', 'Hiển thị phần')} allLabel={c('All sections', 'Tất cả các phần')} value={section} onChange={setSection}
          options={[{ value: 'subscription', label: c('Subscription & seats', 'Gói đăng ký & số chỗ') }, { value: 'people', label: c('People & access', 'Con người & truy cập') },
            { value: 'structure', label: c('Organization & catalog', 'Tổ chức & danh mục') }]} />

        <DashboardSection id="subscription" active={section} icon={<CreditCard size={18} />} title={c('Subscription & seats', 'Gói đăng ký & số chỗ')}
          description={c('Seat usage, the paid period and payments', 'Mức dùng chỗ, kỳ đã thanh toán và thanh toán')}>
          <div className="ld-panel-grid">
            <Block index={4} className="ld-span-7" testId="dashboard-subscription" icon={<CalendarClock size={18} />} title={c('Seats & subscription period', 'Số chỗ & kỳ đăng ký')}
              subtitle={c('Employee seat usage and where today sits in the paid period', 'Mức dùng chỗ nhân viên và vị trí hôm nay trong kỳ đã thanh toán')}>
              <QueryBody queries={[summary]} c={c}>
                {seats && summary.data && <div className="admin-seat-layout">
                  <Gauge value={seats.used} max={Math.max(seats.allocated, 1)} tone={LEVEL_TONE[seats.level]} label={`${seats.used}/${seats.allocated}`}
                    caption={c('seats used', 'chỗ đã dùng')} ariaLabel={c(`${seats.used} of ${seats.allocated} employee seats used`, `Đã dùng ${seats.used}/${seats.allocated} chỗ nhân viên`)} />
                  <div className="admin-seat-facts">
                    <Fact label={c('Free seats', 'Chỗ còn trống')} value={Math.max(0, seats.allocated - seats.used)} />
                    <Fact label={c('Admission limit', 'Giới hạn tiếp nhận')} value={summary.data.admissionLimit} />
                    {summary.data.scheduledShortfall > 0 && <Fact label={c('Shortfall at renewal', 'Thiếu chỗ khi gia hạn')} value={summary.data.scheduledShortfall} tone="text-destructive" />}
                  </div>
                </div>}
                {timeline ? <Timeline c={c} timeline={timeline} level={plan?.level ?? 'ok'} />
                  : summary.data && <Text variant="caption">{c('No current subscription period.', 'Chưa có kỳ đăng ký hiện tại.')}</Text>}
              </QueryBody>
            </Block>
            <Block index={11} className="ld-span-5" testId="dashboard-payments" icon={<Receipt size={18} />} title={c('Payments', 'Thanh toán')}
              subtitle={c('Confirmed payments and the latest orders', 'Thanh toán đã xác nhận và các đơn gần nhất')}>
              <QueryBody queries={[summary]} c={c}>
                {summary.data && (() => {
                  const payments = paymentSummary(summary.data.paymentHistory)
                  return <>
                    <div className="admin-paid"><strong>{formatVnd(payments.totalPaidVnd)}</strong><span>{c(`${payments.paidCount} paid orders`, `${payments.paidCount} đơn đã thanh toán`)}</span></div>
                    {payments.recent.length ? <ul className="admin-orders">{payments.recent.map(order => <li key={order.orderId}>
                      <span className="admin-order-main"><strong>{order.terms.name}{order.addonSeats ? ` + ${order.addonSeats} ${c('seats', 'chỗ')}` : ''}</strong>
                        <small>{formatDate(order.confirmedAt ?? order.createdAt)}</small></span>
                      <span className="admin-order-amount">{formatVnd(order.observedPaidAmount ?? order.terms.priceVnd + (order.addonAmountVnd ?? 0))}</span>
                      <Badge variant={order.paymentStatus === 'PAID' ? 'success' : ['EXCEPTION', 'FAILED'].includes(order.paymentStatus) ? 'destructive' : order.paymentStatus === 'PENDING' || order.paymentStatus === 'PARTIAL' ? 'warning' : 'outline'}>
                        <StateLabel value={order.paymentStatus} /></Badge>
                    </li>)}</ul> : <EmptyText>{c('No orders yet.', 'Chưa có đơn hàng.')}</EmptyText>}
                  </>
                })()}
              </QueryBody>
            </Block>
          </div>
        </DashboardSection>
        <DashboardSection id="people" active={section} icon={<Users size={18} />} title={c('People & access', 'Con người & truy cập')}
          description={c('Members, roles, accounts and invitations', 'Thành viên, vai trò, tài khoản và lời mời')}>
          <div className="ld-panel-grid">
            <Block index={5} className="ld-span-4" testId="dashboard-attention" icon={<AlertTriangle size={18} />} title={c('Needs attention', 'Cần xử lý')}
              subtitle={c('Invitations and employee assignments to follow up.', 'Lời mời và phân công nhân viên cần theo dõi.')}>
              <QueryBody queries={[members, invitations]} c={c}>
                {items && <ul className="admin-attention">
                  <AttentionRow to="/admin/users" icon={<MailWarning className="h-4 w-4" />} count={items.pendingInvitations}
                    label={c('Invitations awaiting activation', 'Lời mời chờ kích hoạt')} />
                  <AttentionRow to="/admin/users" icon={<AlertTriangle className="h-4 w-4" />} count={items.failedDeliveries} alert
                    label={c('Invitation emails failed', 'Gửi email mời thất bại')} />
                  <AttentionRow to="/admin/users" icon={<CalendarClock className="h-4 w-4" />} count={items.expiredInvitations} alert
                    label={c('Expired invitations to resend', 'Lời mời hết hạn cần gửi lại')} />
                  <AttentionRow to="/admin/users" icon={<Briefcase className="h-4 w-4" />} count={items.employeesMissingAssignment} alert
                    label={c('Employees missing department, job position or target role', 'Nhân viên thiếu phòng ban, vị trí hoặc target role')} />
                </ul>}
                {items && Object.values(items).every(value => value === 0) && <p className="admin-all-clear"><CheckCircle2 size={16} aria-hidden="true" />{c('Nothing needs attention right now.', 'Hiện không có việc cần xử lý.')}</p>}
              </QueryBody>
            </Block>
            <Block index={6} className="ld-span-3" testId="dashboard-roles" icon={<PieChart size={18} />} title={c('Members by role', 'Thành viên theo vai trò')}
              subtitle={c('Active memberships only.', 'Chỉ tính thành viên đang hoạt động.')}>
              <QueryBody queries={[members]} c={c}>
                {stats && (stats.active === 0 ? <EmptyText>{c('No active members yet.', 'Chưa có thành viên hoạt động.')}</EmptyText> : (() => {
                  const segments: ChartSegment[] = DASHBOARD_ROLES.map(role => ({ key: role, label: c(...ROLE_LABELS[role]), value: stats.byRole[role], tone: ROLE_TONES[role] }))
                  return <div className="admin-donut">
                    <DonutChart size={132} segments={segments} centerValue={stats.active} centerLabel={c('active', 'hoạt động')} ariaLabel={c('Members by role', 'Thành viên theo vai trò')} />
                    <ChartLegend segments={segments} total={stats.active} />
                  </div>
                })())}
              </QueryBody>
            </Block>
            <Block index={8} className="ld-span-5" testId="dashboard-accounts" icon={<UserCheck size={18} />} title={c('Accounts & invitations', 'Tài khoản & lời mời')}
              subtitle={c('Account states and invitations sent in the last 8 weeks', 'Trạng thái tài khoản và lời mời trong 8 tuần qua')}>
              <QueryBody queries={[members, invitations]} c={c}>
                {members.data && invitations.data && (() => {
                  const mix = accountStatusMix(members.data, invitations.data)
                  const segments: ChartSegment[] = [
                    { key: 'active', label: c('Active', 'Hoạt động'), value: mix.active, tone: '--success' },
                    { key: 'inactive', label: c('Deactivated', 'Vô hiệu hóa'), value: mix.inactive, tone: '--muted-foreground' },
                    { key: 'pending', label: c('Invitation pending', 'Lời mời đang chờ'), value: mix.pending, tone: '--warning' },
                    { key: 'failed', label: c('Delivery failed', 'Gửi thất bại'), value: mix.deliveryFailed, tone: '--destructive' },
                    { key: 'expired', label: c('Invitation expired', 'Lời mời hết hạn'), value: mix.expired, tone: '--secondary-foreground' },
                  ]
                  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
                  const weeks = invitationsPerWeek(invitations.data)
                  return <>
                    <StackedBar height={12} segments={segments} ariaLabel={c('Account and invitation states', 'Trạng thái tài khoản và lời mời')} />
                    <ul className="admin-mix">{segments.map(segment => <li key={segment.key}><i style={{ background: `hsl(var(${segment.tone}))` }} />
                      <span>{segment.label}</span><strong>{segment.value}</strong><em>{percentOf(segment.value, total)}%</em></li>)}</ul>
                    <div>
                      <Text variant="caption" className="mb-1 block">{c('Invitations created per week', 'Lời mời tạo mỗi tuần')}</Text>
                      <ColumnChart height={96} ariaLabel={c('Invitations created per week', 'Lời mời tạo mỗi tuần')}
                        data={weeks.map(week => ({ key: week.start.toISOString(), label: week.start.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }), value: week.count, tone: '--primary' }))} />
                    </div>
                  </>
                })()}
              </QueryBody>
            </Block>
          </div>
        </DashboardSection>
        <DashboardSection id="structure" active={section} icon={<Building2 size={18} />} title={c('Organization & catalog', 'Tổ chức & danh mục')}
          description={c('Departments, employee setup and target roles', 'Phòng ban, hồ sơ nhân viên và target role')}>
          <div className="ld-panel-grid">
            <Block index={7} className="ld-span-5" testId="dashboard-structure" icon={<Building2 size={18} />} title={c('Organization structure', 'Cơ cấu tổ chức')}
              subtitle={c('Active members per department, stacked by role', 'Thành viên hoạt động mỗi phòng ban, xếp chồng theo vai trò')}>
              <div className="grid grid-cols-2 gap-3">
                <MiniMetric testId="structure-departments" query={departments} c={c} label={c('Departments', 'Phòng ban')} value={departments.data?.length} />
                <MiniMetric testId="structure-job-positions" query={jobPositions} c={c} label={c('Job positions', 'Vị trí công việc')} value={jobPositions.data?.length} />
              </div>
              <QueryBody queries={[members]} c={c}>
                {members.data && <>
                  <InlineLegend items={DASHBOARD_ROLES.map(role => ({ key: role, label: c(...ROLE_LABELS[role]), tone: ROLE_TONES[role] }))} />
                  <div className="admin-scroll">
                    <StackedRows ariaLabel={c('Members by department and role', 'Thành viên theo phòng ban và vai trò')} emptyLabel={c('No active members yet.', 'Chưa có thành viên hoạt động.')}
                      rows={departmentRoleMatrix(members.data).map(row => ({ key: row.name ?? '__none', label: row.name ?? c('No department', 'Chưa có phòng ban'), total: row.total,
                        segments: DASHBOARD_ROLES.map(role => ({ key: role, label: c(...ROLE_LABELS[role]), value: row.counts[role], tone: ROLE_TONES[role] })) }))} />
                  </div>
                </>}
              </QueryBody>
            </Block>
            <Block index={9} className="ld-span-3" testId="dashboard-completeness" icon={<Briefcase size={18} />} title={c('Employee setup completeness', 'Mức hoàn thiện hồ sơ nhân viên')}
              subtitle={c('Active employees with the assignments learning needs', 'Nhân viên hoạt động đã có đủ phân công cho việc học')}>
              <QueryBody queries={[members]} c={c}>
                {members.data && (() => {
                  const done = assignmentCompleteness(members.data)
                  if (!done.employees) return <EmptyText>{c('No active employees yet.', 'Chưa có nhân viên hoạt động.')}</EmptyText>
                  const rings: [string, number][] = [[c('Department', 'Phòng ban'), done.department], [c('Job position', 'Vị trí công việc'), done.jobPosition], [c('Target role', 'Target role'), done.targetRole]]
                  return <ul className="admin-rings">{rings.map(([label, value]) => {
                    const percent = percentOf(value, done.employees)
                    return <li key={label}><ProgressRing size={68} value={percent} tone={percent === 100 ? '--success' : percent >= 70 ? '--primary' : '--warning'} label={`${label}: ${percent}%`} />
                      <strong>{label}</strong><span>{value}/{done.employees}</span></li>
                  })}</ul>
                })()}
              </QueryBody>
            </Block>
            <Block index={10} className="ld-span-4" testId="dashboard-catalog" icon={<Network size={18} />} title={c('Roles & knowledge graph', 'Vị trí & đồ thị tri thức')}
              subtitle={c('Target-role lifecycle and catalog content available to learners', 'Vòng đời target role và nội dung danh mục cho người học')}>
              <QueryBody queries={[targetRoles]} c={c}>
                {targetRoles.data && (targetRoles.data.length ? (() => {
                  const segments: ChartSegment[] = statusCounts(targetRoles.data).map(item => ({ key: item.status, label: item.status.charAt(0) + item.status.slice(1).toLowerCase(), value: item.count,
                    tone: PUBLISHED.has(item.status) ? '--success' : item.status === 'DRAFT' ? '--muted-foreground' : item.status === 'ARCHIVED' ? '--secondary-foreground' : '--warning' }))
                  return <><StackedBar height={10} segments={segments} ariaLabel={c('Target roles by status', 'Target role theo trạng thái')} /><InlineLegend items={segments.map(segment => ({ ...segment, label: `${segment.label} ${segment.value}` }))} /></>
                })() : <EmptyText>{c('No target roles yet.', 'Chưa có target role.')}</EmptyText>)}
              </QueryBody>
              <QueryBody queries={[graph]} c={c}>
                {graph.data && (() => {
                  const counts = labelCounts(graph.data.nodes, KNOWLEDGE_GRAPH_LABELS)
                  if (counts.every(item => item.count === 0)) return <EmptyText>{c('The knowledge graph is empty.', 'Đồ thị tri thức đang trống.')}</EmptyText>
                  return <BarList max={Math.max(1, ...counts.map(item => item.count))} emptyLabel={c('The knowledge graph is empty.', 'Đồ thị tri thức đang trống.')}
                    data={counts.map(item => ({ key: item.label, label: c(...(LABEL_NAMES[item.label] ?? [item.label, item.label])), value: item.count, display: item.count, tone: '--primary' }))} />
                })()}
              </QueryBody>
            </Block>
          </div>
        </DashboardSection>
        <div className="ld-panel-grid">
          <Block index={12} className="ld-span-12" testId="dashboard-links" icon={<LayoutDashboard size={18} />} title={c('Quick links', 'Lối tắt')} subtitle={c('Jump to workspace administration', 'Đi tới các trang quản trị')}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <QuickLink to="/admin/users" icon={<Users className="h-4 w-4" />} label={c('User accounts', 'Tài khoản người dùng')} />
              <QuickLink to="/admin/departments" icon={<Building2 className="h-4 w-4" />} label={c('Departments', 'Phòng ban')} />
              <QuickLink to="/admin/subscription" icon={<CreditCard className="h-4 w-4" />} label={c('Subscription', 'Gói đăng ký')} />
              <QuickLink to="/admin/organization-settings" icon={<Settings className="h-4 w-4" />} label={c('Organization settings', 'Cài đặt tổ chức')} />
            </div>
          </Block>
        </div>
      </div>
    </AdminPageLayout>
  )
}

function Block({ index, className, testId, icon, title, subtitle, children }: {
  index: number; className: string; testId: string; icon: ReactNode; title: string; subtitle: string; children: ReactNode
}) {
  return <article data-testid={testId} className={cn('ld-panel ld-rise', className)} style={{ '--i': index } as CSSProperties}>
    <div className="ld-panel-head"><div><Heading level={2} size="card">{icon}{title}</Heading><Text variant="caption">{subtitle}</Text></div></div>
    {children}
  </article>
}

function Timeline({ c, timeline, level }: { c: Copy; timeline: NonNullable<ReturnType<typeof subscriptionTimeline>>; level: AlertLevel }) {
  return <div className="admin-timeline" data-level={level}>
    <div className="admin-timeline-track" role="img" aria-label={c(`${timeline.elapsedPercent}% of the current period has elapsed`, `Đã qua ${timeline.elapsedPercent}% kỳ hiện tại`)}>
      <span className="admin-timeline-fill" style={{ width: `${timeline.elapsedPercent}%` }} />
      <span className="admin-timeline-today" style={{ left: `${timeline.elapsedPercent}%` }}><b>{c('Today', 'Hôm nay')}</b></span>
    </div>
    <div className="admin-timeline-ends"><span>{formatDate(timeline.startsAt)}</span><span>{formatDate(timeline.endsAt)}</span></div>
    <p className="admin-timeline-renewal" data-scheduled={Boolean(timeline.renewal)}>
      {timeline.renewal
        ? <><CheckCircle2 size={14} aria-hidden="true" />{c(`Renewal scheduled: ${timeline.renewal.planName} from ${formatDate(timeline.renewal.startsAt)}`, `Đã lên lịch gia hạn: ${timeline.renewal.planName} từ ${formatDate(timeline.renewal.startsAt)}`)}</>
        : <><CalendarClock size={14} aria-hidden="true" />{c('No renewal scheduled yet', 'Chưa lên lịch gia hạn')}</>}
    </p>
  </div>
}

function Fact({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return <div className="admin-fact"><span>{label}</span><strong className={tone}>{value}</strong></div>
}

function SubscriptionAlerts({ c, seatsLevel, planLevel, daysRemaining, subscriptionState }: {
  c: Copy; seatsLevel?: AlertLevel; planLevel?: AlertLevel; daysRemaining: number | null; subscriptionState?: string
}) {
  const alerts: { level: AlertLevel; text: string }[] = []
  if (planLevel === 'critical') {
    alerts.push({ level: 'critical', text: subscriptionState === 'ACTIVE' && daysRemaining !== null
      ? c('The subscription period has ended. Renew to keep the workspace available.', 'Kỳ đăng ký đã kết thúc. Hãy gia hạn để tiếp tục sử dụng.')
      : c('The organization has no active subscription.', 'Tổ chức chưa có gói đăng ký đang hoạt động.') })
  } else if (planLevel === 'warning') {
    alerts.push({ level: 'warning', text: c(`The subscription ends in ${daysRemaining} days and no renewal is scheduled.`,
      `Gói đăng ký kết thúc sau ${daysRemaining} ngày và chưa có kỳ gia hạn.`) })
  }
  if (seatsLevel === 'critical') alerts.push({ level: 'critical', text: c('All employee seats are in use. New employees cannot be admitted.', 'Đã dùng hết chỗ nhân viên. Không thể thêm nhân viên mới.') })
  else if (seatsLevel === 'warning') alerts.push({ level: 'warning', text: c('Employee seats are at least 90% used.', 'Đã dùng từ 90% số chỗ nhân viên.') })
  if (alerts.length === 0) return null
  return (
    <div className="space-y-2" data-testid="dashboard-alerts">
      {alerts.map(alert => (
        <div key={alert.text} role="status" className={cn('ld-rise flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-[length:var(--text-body-sm)]',
          alert.level === 'critical' ? 'border-destructive/40' : 'border-warning/50')}>
          <span className="flex items-center gap-2">
            <AlertTriangle className={cn('h-4 w-4 shrink-0', alert.level === 'critical' ? 'text-destructive' : 'text-warning')} aria-hidden />
            {alert.text}
          </span>
          <Link to="/admin/subscription" className={buttonVariants({ variant: 'outline', size: 'sm' })}>{c('Manage subscription', 'Quản lý gói')}</Link>
        </div>
      ))}
    </div>
  )
}

function QueryStat({ query, c, testId, ...props }: {
  query: UseQueryResult<unknown>; c: Copy; testId: string; icon: ReactNode; title: string; value: ReactNode; description: ReactNode; valueClassName?: string
}) {
  if (query.isPending) return <StatCard data-testid={testId} variant="gradient" icon={props.icon} title={props.title} value={<span className="text-muted-foreground">…</span>} />
  if (query.isError) {
    return <StatCard data-testid={testId} variant="gradient" icon={props.icon} title={props.title} value={<span className="text-destructive">—</span>}
      description={<button type="button" className="text-primary underline" onClick={() => void query.refetch()}>{c('Failed to load. Retry', 'Không tải được. Thử lại')}</button>} />
  }
  return <StatCard data-testid={testId} variant="gradient" {...props} />
}

function QueryBody({ queries, c, children }: { queries: UseQueryResult<unknown>[]; c: Copy; children: ReactNode }) {
  const failed = queries.find(query => query.isError)
  if (failed) return <Failure error={failed.error} retry={() => queries.forEach(query => void query.refetch())} />
  if (queries.some(query => query.isPending)) return <Loading label={c('Loading…', 'Đang tải…')} />
  return <>{children}</>
}

function MiniMetric({ query, c, label, value, testId }: { query: UseQueryResult<unknown>; c: Copy; label: string; value?: number; testId: string }) {
  return (
    <div data-testid={testId} className="rounded-lg border border-border bg-muted/40 px-3 py-2">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className="text-[length:var(--text-subsection)] font-semibold text-foreground">
        {query.isPending ? '…' : query.isError
          ? <button type="button" className="text-[length:var(--text-body-sm)] text-destructive underline" onClick={() => void query.refetch()}>{c('Retry', 'Thử lại')}</button>
          : value ?? 0}
      </p>
    </div>
  )
}

function AttentionRow({ to, icon, label, count, alert = false }: { to: string; icon: ReactNode; label: string; count: number; alert?: boolean }) {
  return (
    <li>
      <Link to={to} className="admin-attention-row" data-alert={alert && count > 0}>
        <span className="admin-attention-icon">{icon}</span>
        <span className="min-w-0 flex-1">{label}</span>
        <Badge variant={count === 0 ? 'outline' : alert ? 'warning' : 'secondary'}>{count}</Badge>
      </Link>
    </li>
  )
}

function QuickLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link to={to} className="admin-quick-link">
      <span className="text-primary">{icon}</span>
      {label}
    </Link>
  )
}

function EmptyText({ children }: { children: ReactNode }) {
  return <p className="ld-chart-empty">{children}</p>
}

function formatDate(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

function formatVnd(value: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value)
}
