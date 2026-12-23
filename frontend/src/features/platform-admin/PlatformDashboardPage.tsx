import { useQuery } from '@tanstack/react-query'
import type { CSSProperties, ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, Armchair, Banknote, Building, CalendarClock, CircleCheck, Clock, CreditCard, Factory, Globe2, Layers, PieChart, Receipt, RefreshCw,
  Settings2, ShieldAlert, TrendingUp, Users,
} from 'lucide-react'
import { Badge } from '../../shared/components/ui/Badge'
import { Button } from '../../shared/components/ui/Button'
import { PageHeader } from '../../shared/components/ui/PageHeader'
import { StatCard } from '../../shared/components/ui/StatCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../shared/components/ui/Tabs'
import { Heading } from '../../shared/components/typography/Heading'
import { Text } from '../../shared/components/typography/Text'
import { PlatformAdministratorPage } from '../subscription/PlatformWorkspaceControls'
import { Failure, Loading, StateLabel } from '../subscription/SubscriptionFeedback'
import { useCopy } from '../subscription/SubscriptionFeedback.helpers'
import { getWorkspaces, type Workspace } from '../subscription/subscriptionApi'
import { getFinanceSummary, type FinanceSummary } from './platformDashboardApi'
import { AreaChart, BarList, ChartLegend, ColumnChart, DonutChart, Gauge, StackedBar, type ChartSegment } from '../../shared/components/charts/Charts'
import { countBy, financeRatios, organizationMetrics, organizationsPerMonth, paymentGroupOf, type PaymentGroup } from './platformDashboardMetrics'

type DashboardTab = 'organizations' | 'finance'
const ZONE = 'Asia/Ho_Chi_Minh'

export function PlatformDashboardPage() {
  return <PlatformAdministratorPage>{principal => <PlatformDashboard principal={principal} />}</PlatformAdministratorPage>
}

export function PlatformDashboard({ principal }: { principal: string }) {
  const c = useCopy()
  const [params, setParams] = useSearchParams()
  const tab: DashboardTab = params.get('tab') === 'finance' ? 'finance' : 'organizations'
  const workspaces = useQuery({ queryKey: ['platform-workspaces', principal], queryFn: getWorkspaces, staleTime: 0,
    enabled: tab === 'organizations' })
  const finance = useQuery({ queryKey: ['platform-finance', principal], queryFn: getFinanceSummary, staleTime: 0,
    enabled: tab === 'finance' })
  const active = tab === 'finance' ? finance : workspaces
  return <section className="min-w-0 space-y-6">
    <PageHeader forceShowTitle title={c('Dashboard', 'Bảng điều khiển')} icon={<Building size={22} aria-hidden="true" />}
      description={c('Platform-wide overview of organizations and subscription payments.',
        'Tổng quan toàn nền tảng về tổ chức và thanh toán gói đăng ký.')}
      actions={<Button variant="outline" size="sm" onClick={() => { void active.refetch() }} disabled={active.isFetching}
        className="flex items-center gap-1.5">
        <RefreshCw size={14} aria-hidden="true" className={active.isFetching ? 'animate-spin' : ''} />
        {c('Refresh', 'Làm mới')}
      </Button>} />
    <Tabs value={tab} onValueChange={value => setParams(value === 'finance' ? { tab: 'finance' } : { tab: 'organizations' }, { replace: true })}>
      <TabsList aria-label={c('Dashboard sections', 'Các mục bảng điều khiển')} className="w-full sm:w-auto">
        <TabsTrigger value="organizations" className="flex-1 sm:flex-none gap-1.5">
          <Building size={15} aria-hidden="true" />{c('Organizations', 'Tổ chức')}
        </TabsTrigger>
        <TabsTrigger value="finance" className="flex-1 sm:flex-none gap-1.5">
          <Banknote size={15} aria-hidden="true" />{c('Finance', 'Tài chính')}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="organizations" className="mt-5">
        {workspaces.isPending ? <Loading /> : workspaces.isError
          ? <Failure error={workspaces.error} retry={() => { void workspaces.refetch() }} />
          : <OrganizationsOverview rows={workspaces.data} />}
      </TabsContent>
      <TabsContent value="finance" className="mt-5">
        {finance.isPending ? <Loading /> : finance.isError
          ? <Failure error={finance.error} retry={() => { void finance.refetch() }} />
          : <FinanceOverview summary={finance.data} />}
      </TabsContent>
    </Tabs>
  </section>
}

function Panel({ title, description, icon, className, index = 0, testId, children }: {
  title: string; description?: string; icon?: ReactNode; className: string; index?: number; testId?: string; children: ReactNode
}) {
  return <article data-testid={testId} className={`ld-panel ld-rise ${className}`} style={{ '--i': index } as CSSProperties}>
    <div className="ld-panel-head"><div>
      <Heading level={2} size="card">{icon}{title}</Heading>
      {description && <Text variant="caption" tone="muted">{description}</Text>}
    </div></div>
    {children}
  </article>
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="ld-chart-empty">{children}</p>
}

function Kpis({ label, children }: { label: string; children: ReactNode[] }) {
  return <div role="region" aria-label={label} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
    {children.map((card, index) => <div key={index} className="ld-rise" style={{ '--i': index } as CSSProperties}>{card}</div>)}
  </div>
}

const DISTRIBUTION_TONES = ['--primary', '--success', '--warning', '--secondary-foreground', '--destructive', '--muted-foreground']

function TopList({ label, items, empty }: { label: string; items: { label: string; count: number }[]; empty: string }) {
  const top = items.slice(0, 6)
  return <div aria-label={label} role="group">
    <BarList max={Math.max(1, ...top.map(item => item.count))} emptyLabel={empty}
      data={top.map((item, index) => ({ key: item.label, label: item.label, value: item.count, tone: index === 0 ? '--primary' : '--secondary-foreground' }))} />
  </div>
}

function OrganizationsOverview({ rows }: { rows: Workspace[] }) {
  const c = useCopy()
  const locale = c('en-GB', 'vi-VN')
  const day = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: ZONE }).format(new Date(value))
  if (rows.length === 0) {
    return <div className="ld-panel"><Empty>{c('No organizations have been provisioned yet.', 'Chưa có tổ chức nào được cấp không gian.')}</Empty></div>
  }
  const metrics = organizationMetrics(rows)
  const countWhere = (predicate: (row: Workspace) => boolean) => rows.filter(predicate).length
  const plans = countBy(rows.filter(row => row.subscription.status === 'ACTIVE' && row.subscription.current), row => row.subscription.current?.name, '-')
  const regions = (() => { try { return new Intl.DisplayNames([locale], { type: 'region' }) } catch { return null } })()
  const countryName = (code: string | null) => code && /^[A-Z]{2}$/i.test(code) ? regions?.of(code.toUpperCase()) ?? code : code
  const notProvided = c('Not provided', 'Chưa cung cấp')
  const newest = [...rows].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 5)
  const monthLabel = (month: string) => new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
  const coverage: ChartSegment[] = [
    { key: 'ACTIVE', label: c('Active', 'Đang hiệu lực'), value: metrics.activeSubscriptions, tone: '--success' },
    { key: 'SCHEDULED', label: c('Scheduled', 'Đã lên lịch'), value: countWhere(row => row.subscription.status === 'SCHEDULED'), tone: '--primary' },
    { key: 'EXPIRED', label: c('Expired', 'Đã hết hạn'), value: countWhere(row => row.subscription.status === 'EXPIRED'), tone: '--warning' },
    { key: 'NONE', label: c('No subscription', 'Chưa có gói'), value: countWhere(row => row.subscription.status === 'NONE'), tone: '--muted-foreground' },
  ]
  const utilizationTone = metrics.utilization == null ? '--muted-foreground' : metrics.utilization >= 90 ? '--destructive' : metrics.utilization >= 75 ? '--warning' : '--primary'
  return <div className="space-y-5">
    <Kpis label={c('Organization KPIs', 'Chỉ số tổ chức')}>{[
      <StatCard key="total" title={c('Total organizations', 'Tổng số tổ chức')} value={metrics.total} icon={<Building size={16} aria-hidden="true" />}
        description={c(`+${metrics.newThisMonth} this month`, `+${metrics.newThisMonth} trong tháng này`)} />,
      <StatCard key="subs" title={c('Active subscriptions', 'Gói đăng ký đang hiệu lực')} value={metrics.activeSubscriptions} icon={<CreditCard size={16} aria-hidden="true" />}
        description={c(`${metrics.coverage}% of organizations covered`, `${metrics.coverage}% tổ chức có gói`)} />,
      <StatCard key="seats" title={c('Seat utilization', 'Mức dùng chỗ')} value={metrics.utilization == null ? '-' : `${metrics.utilization}%`} icon={<Armchair size={16} aria-hidden="true" />}
        description={c(`${metrics.usedSeats} / ${metrics.allocatedSeats} paid seats in use`, `Đã dùng ${metrics.usedSeats} / ${metrics.allocatedSeats} chỗ đã mua`)} />,
      <StatCard key="employees" title={c('Employees on the platform', 'Nhân viên trên nền tảng')} value={metrics.usedSeats} icon={<Users size={16} aria-hidden="true" />}
        description={c('Employees occupying a paid seat', 'Nhân viên đang chiếm chỗ đã mua')} />,
      <StatCard key="expiring" title={c('Expiring in 30 days', 'Hết hạn trong 30 ngày')} value={metrics.expiring.length} icon={<CalendarClock size={16} aria-hidden="true" />}
        valueClassName={metrics.expiring.length ? 'text-warning' : undefined} description={c('Active subscriptions ending soon', 'Gói đang hiệu lực sắp kết thúc')} />,
      <StatCard key="attention" title={c('Needs attention', 'Cần xử lý')} value={metrics.needsAttention} icon={<ShieldAlert size={16} aria-hidden="true" />}
        valueClassName={metrics.needsAttention ? 'text-destructive' : undefined} description={c('Suspended access or failed setup', 'Bị tạm ngưng hoặc thiết lập thất bại')} />,
    ]}</Kpis>

    <div className="ld-panel-grid">
      <Panel index={1} className="ld-span-4" icon={<Armchair size={18} />} title={c('Seat utilization', 'Mức dùng chỗ')} testId="platform-seats"
        description={c('Employees in current paid periods across all organizations', 'Nhân viên trong kỳ đã thanh toán của mọi tổ chức')}>
        {metrics.allocatedSeats ? <div className="flex flex-col items-center gap-3">
          <Gauge value={metrics.usedSeats} max={metrics.allocatedSeats} tone={utilizationTone} label={`${metrics.utilization}%`}
            caption={c(`${metrics.usedSeats} of ${metrics.allocatedSeats} seats`, `${metrics.usedSeats} / ${metrics.allocatedSeats} chỗ`)}
            ariaLabel={c(`${metrics.usedSeats} of ${metrics.allocatedSeats} paid seats in use`, `Đã dùng ${metrics.usedSeats}/${metrics.allocatedSeats} chỗ đã mua`)} />
          <Text variant="caption" tone="muted">{c(`${metrics.allocatedSeats - metrics.usedSeats} free seats`, `${metrics.allocatedSeats - metrics.usedSeats} chỗ còn trống`)}</Text>
        </div> : <Empty>{c('No paid seats yet.', 'Chưa có chỗ nào được mua.')}</Empty>}
      </Panel>
      <Panel index={2} className="ld-span-8" icon={<TrendingUp size={18} />} title={c('New organizations', 'Tổ chức mới')} testId="platform-growth"
        description={c('Organizations created per month, last 12 months', 'Số tổ chức tạo mỗi tháng, 12 tháng gần nhất')}>
        <ColumnChart height={150} ariaLabel={c('New organizations per month', 'Tổ chức mới mỗi tháng')}
          data={organizationsPerMonth(rows).map(item => ({ key: item.month, label: monthLabel(item.month), value: item.count, tone: '--primary' }))} />
      </Panel>

      <Panel index={3} className="ld-span-4" icon={<PieChart size={18} />} title={c('Subscription coverage', 'Hiệu lực gói đăng ký')}>
        <div className="ld-donut-layout">
          <DonutChart size={130} segments={coverage} centerValue={`${metrics.coverage}%`} centerLabel={c('covered', 'có gói')}
            ariaLabel={c('Subscription coverage', 'Hiệu lực gói đăng ký')} />
          <ChartLegend segments={coverage} total={metrics.total} />
        </div>
      </Panel>
      <Panel index={4} className="ld-span-4" icon={<Settings2 size={18} />} title={c('Workspace setup', 'Thiết lập không gian')}>
        <BarList max={Math.max(1, metrics.total)} emptyLabel="-" data={[
          { key: 'READY', label: <StateLabel value="READY" />, value: countWhere(row => row.setupState === 'READY'), tone: '--success' },
          { key: 'PROVISIONING', label: <StateLabel value="PROVISIONING" />, value: countWhere(row => row.setupState === 'PROVISIONING'), tone: '--warning' },
          { key: 'FAILED', label: <StateLabel value="FAILED" />, value: countWhere(row => row.setupState === 'FAILED'), tone: '--destructive' },
          { key: 'SUSPENDED', label: c('Access suspended', 'Bị tạm ngưng truy cập'), value: countWhere(row => row.status === 'SUSPENDED'), tone: '--muted-foreground' },
        ]} />
      </Panel>
      <Panel index={5} className="ld-span-4" icon={<Layers size={18} />} title={c('Current plans', 'Gói hiện tại')} description={c('Organizations with active coverage', 'Tổ chức có gói đang hiệu lực')}>
        {plans.length === 0 ? <Empty>{c('No active subscriptions.', 'Chưa có gói nào đang hiệu lực.')}</Empty> :
          <ul aria-label={c('Current plans', 'Gói hiện tại')} className="ld-bars">{plans.map((plan, index) => <li key={plan.label} className="ld-bar">
            <div className="ld-bar-head"><span className="ld-bar-label">{plan.label}</span><span className="ld-bar-value">{plan.count}</span></div>
            <div className="ld-bar-track"><div className="ld-bar-fill" style={{ width: `${plan.count / Math.max(1, plans[0].count) * 100}%`,
              backgroundColor: `hsl(var(${DISTRIBUTION_TONES[index % DISTRIBUTION_TONES.length]}))` }} /></div>
          </li>)}</ul>}
      </Panel>

      <Panel index={6} className="ld-span-4" icon={<Factory size={18} />} title={c('Industries', 'Ngành nghề')}>
        <TopList label={c('Industries', 'Ngành nghề')} items={countBy(rows, row => row.industry, notProvided)} empty="-" />
      </Panel>
      <Panel index={7} className="ld-span-4" icon={<Users size={18} />} title={c('Organization size', 'Quy mô tổ chức')}>
        <TopList label={c('Organization size', 'Quy mô tổ chức')} items={countBy(rows, row => row.headcount, notProvided)} empty="-" />
      </Panel>
      <Panel index={8} className="ld-span-4" icon={<Globe2 size={18} />} title={c('Countries', 'Quốc gia')}>
        <TopList label={c('Countries', 'Quốc gia')} items={countBy(rows, row => countryName(row.country), notProvided)} empty="-" />
      </Panel>

      <Panel index={9} className="ld-span-6" icon={<CalendarClock size={18} />} title={c('Expiring soon', 'Sắp hết hạn')} testId="platform-expiring"
        description={c('Active subscriptions ending within 30 days', 'Gói đang hiệu lực kết thúc trong 30 ngày')}>
        {metrics.expiring.length === 0 ? <Empty>{c('No subscriptions expire in the next 30 days.', 'Không có gói nào hết hạn trong 30 ngày tới.')}</Empty> :
          <ul className="divide-y divide-border" aria-label={c('Expiring soon', 'Sắp hết hạn')}>
            {metrics.expiring.slice(0, 6).map(({ row, days }) => <li key={row.organizationId} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-body-sm font-semibold text-foreground">{row.name}</p>
                <p className="text-caption text-muted-foreground">{row.subscription.current?.name} · {day(row.subscription.current!.endsAt)}</p>
              </div>
              <Badge variant={days <= 7 ? 'destructive' : 'warning'}>{c(`${days} days left`, `Còn ${days} ngày`)}</Badge>
            </li>)}
          </ul>}
      </Panel>
      <Panel index={10} className="ld-span-6" icon={<Building size={18} />} title={c('Newest organizations', 'Tổ chức mới nhất')}>
        <ul className="divide-y divide-border" aria-label={c('Newest organizations', 'Tổ chức mới nhất')}>
          {newest.map(row => <li key={row.organizationId} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-body-sm font-semibold text-foreground">{row.name}</p>
              <p className="text-caption text-muted-foreground">
                {row.createdAt ? day(row.createdAt) : notProvided}
                {row.subscription.current ? ` · ${row.subscription.current.name}` : ''}
                {row.allocatedSeats ? ` · ${row.usedSeats}/${row.allocatedSeats} ${c('seats', 'chỗ')}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={row.status === 'SUSPENDED' ? 'destructive' : 'success'}><StateLabel value={row.status} /></Badge>
              <Badge variant={row.subscription.status === 'ACTIVE' ? 'secondary' : 'outline'}><StateLabel value={row.subscription.status} /></Badge>
            </div>
          </li>)}
        </ul>
      </Panel>
    </div>
  </div>
}

function FinanceOverview({ summary }: { summary: FinanceSummary }) {
  const c = useCopy()
  const locale = c('en-GB', 'vi-VN')
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: summary.currency, maximumFractionDigits: 0 }).format(value)
  const compact = (value: number) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
  const monthLabel = (month: string) => new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' })
    .format(new Date(`${month}-01T00:00:00Z`))
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: ZONE }).format(new Date(value))
  const kindLabel = (kind: string) => kind === 'PURCHASE' ? c('New purchase', 'Mua mới') : kind === 'RENEWAL' ? c('Renewal', 'Gia hạn')
    : kind === 'SEAT_ADDON' ? c('Seat add-on', 'Thêm chỗ') : kind
  const groupLabel: Record<PaymentGroup, string> = {
    confirmed: c('Payment confirmed', 'Đã xác nhận thanh toán'), pending: c('Pending', 'Đang chờ'), unpaid: c('Unpaid', 'Chưa thanh toán'),
  }
  const groupTone: Record<PaymentGroup, 'success' | 'warning' | 'destructive'> = { confirmed: 'success', pending: 'warning', unpaid: 'destructive' }
  const ratios = financeRatios(summary)
  const groupSegments: ChartSegment[] = (['confirmed', 'pending', 'unpaid'] as const).map(group => ({
    key: group, label: groupLabel[group], value: ratios.groups[group], tone: `--${groupTone[group]}`,
  }))
  const groupTotal = groupSegments.reduce((sum, segment) => sum + segment.value, 0)
  const kindTones: Record<string, string> = { PURCHASE: '--primary', RENEWAL: '--success', SEAT_ADDON: '--warning' }
  const kinds: ChartSegment[] = summary.revenueByKind.map(kind => ({ key: kind.kind, label: `${kindLabel(kind.kind)} (${kind.paidOrders})`,
    value: kind.revenueVnd, tone: kindTones[kind.kind] ?? '--secondary-foreground' }))
  const growth = ratios.monthOverMonth
  return <div className="space-y-5">
    <Kpis label={c('Finance KPIs', 'Chỉ số tài chính')}>{[
      <StatCard key="revenue" title={c('Paid revenue', 'Doanh thu đã thanh toán')} value={money(summary.paidRevenueVnd)} icon={<Banknote size={16} aria-hidden="true" />}
        description={c(`${summary.paidOrders} paid orders · confirmed payOS payments`, `${summary.paidOrders} đơn đã thanh toán · payOS đã xác nhận`)} />,
      <StatCard key="month" title={c('Revenue this month', 'Doanh thu tháng này')} value={money(ratios.currentMonth)} icon={<TrendingUp size={16} aria-hidden="true" />}
        valueClassName={growth != null && growth < 0 ? 'text-destructive' : undefined}
        description={growth == null ? c('No revenue last month to compare', 'Tháng trước chưa có doanh thu để so sánh')
          : c(`${growth >= 0 ? '+' : ''}${growth}% vs last month`, `${growth >= 0 ? '+' : ''}${growth}% so với tháng trước`)} />,
      <StatCard key="arpa" title={c('Revenue per paying organization', 'Doanh thu mỗi tổ chức trả phí')} value={ratios.revenuePerOrganization == null ? '-' : money(ratios.revenuePerOrganization)}
        icon={<Building size={16} aria-hidden="true" />} description={c(`${summary.payingOrganizations} paying organizations`, `${summary.payingOrganizations} tổ chức đã trả phí`)} />,
      <StatCard key="aov" title={c('Average order value', 'Giá trị đơn trung bình')} value={ratios.averageOrder == null ? '-' : money(ratios.averageOrder)}
        icon={<Receipt size={16} aria-hidden="true" />} description={c('Paid revenue / paid orders', 'Doanh thu / số đơn đã thanh toán')} />,
      <StatCard key="success" title={c('Payment success rate', 'Tỉ lệ thanh toán thành công')} value={ratios.successRate == null ? '-' : `${ratios.successRate}%`}
        icon={<CircleCheck size={16} aria-hidden="true" />} description={c(`${ratios.groups.confirmed} of ${groupTotal} orders confirmed`, `${ratios.groups.confirmed} / ${groupTotal} đơn đã xác nhận`)} />,
      <StatCard key="open" title={c('Pending orders', 'Đơn đang chờ')} value={ratios.groups.pending} icon={<Clock size={16} aria-hidden="true" />}
        description={c(`${ratios.groups.unpaid} unpaid`, `${ratios.groups.unpaid} chưa thanh toán`)} />,
    ]}</Kpis>
    {summary.partialOrders > 0 && <div role="status" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-body-sm text-foreground">
      <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
      <span>{c(`${summary.partialOrders} partially paid order(s) need reconciliation (${money(summary.partialReceivedVnd)} received, not counted as revenue).`,
        `${summary.partialOrders} đơn thanh toán thiếu cần đối soát (đã nhận ${money(summary.partialReceivedVnd)}, không tính vào doanh thu).`)}</span>
    </div>}
    <div className="ld-panel-grid">
      <Panel index={1} className="ld-span-8" icon={<TrendingUp size={18} />} title={c('Monthly revenue', 'Doanh thu theo tháng')} testId="platform-monthly-revenue"
        description={c('Last 12 months, by payment date (Vietnam time)', '12 tháng gần nhất, theo ngày thanh toán (giờ Việt Nam)')}>
        <AreaChart height={190} ariaLabel={c('Monthly revenue', 'Doanh thu theo tháng')} formatTick={compact}
          points={summary.monthlyRevenue.map(month => ({ key: month.month, label: monthLabel(month.month), value: month.revenueVnd,
            hint: `${monthLabel(month.month)}: ${money(month.revenueVnd)} · ${month.paidOrders} ${c('orders', 'đơn')}` }))} />
      </Panel>
      <Panel index={2} className="ld-span-4" icon={<PieChart size={18} />} title={c('Revenue by type', 'Doanh thu theo loại')}>
        {summary.paidRevenueVnd > 0 ? <div className="ld-donut-layout">
          <DonutChart size={130} segments={kinds} centerValue={compact(summary.paidRevenueVnd)} centerLabel={summary.currency} ariaLabel={c('Revenue by type', 'Doanh thu theo loại')} />
          <ChartLegend segments={kinds} total={summary.paidRevenueVnd} />
        </div> : <Empty>{c('No paid revenue yet.', 'Chưa có doanh thu.')}</Empty>}
      </Panel>

      <Panel index={3} className="ld-span-4" icon={<CreditCard size={18} />} title={c('Orders by payment status', 'Đơn theo trạng thái thanh toán')} testId="platform-payment-status"
        description={c('Development bypasses are not payments and are excluded', 'Không tính các đơn bỏ qua thanh toán khi phát triển')}>
        {groupTotal ? <>
          <StackedBar height={12} segments={groupSegments} ariaLabel={c('Orders by payment status', 'Đơn theo trạng thái thanh toán')} />
          <div role="group" aria-label={c('Orders by payment status', 'Đơn theo trạng thái thanh toán')}><ChartLegend segments={groupSegments} total={groupTotal} /></div>
        </> : <Empty>{c('No payment orders yet.', 'Chưa có đơn thanh toán nào.')}</Empty>}
      </Panel>
      <Panel index={4} className="ld-span-4" icon={<Layers size={18} />} title={c('Revenue by plan', 'Doanh thu theo gói')}>
        <BarList max={Math.max(1, ...summary.revenueByPlan.map(plan => plan.revenueVnd))} emptyLabel={c('No paid revenue yet.', 'Chưa có doanh thu.')}
          data={summary.revenueByPlan.slice(0, 6).map(plan => ({ key: plan.plan, label: plan.plan, value: plan.revenueVnd, display: money(plan.revenueVnd),
            hint: c(`${plan.paidOrders} paid orders`, `${plan.paidOrders} đơn đã thanh toán`), tone: '--primary' }))} />
      </Panel>
      <Panel index={5} className="ld-span-4" icon={<Receipt size={18} />} title={c('Paid orders per month', 'Đơn đã thanh toán mỗi tháng')}>
        <ColumnChart height={130} ariaLabel={c('Paid orders per month', 'Đơn đã thanh toán mỗi tháng')}
          data={summary.monthlyRevenue.slice(-6).map(month => ({ key: month.month, label: monthLabel(month.month), value: month.paidOrders, tone: '--success' }))} />
      </Panel>

      <Panel index={6} className="ld-span-12" icon={<Receipt size={18} />} title={c('Recent transactions', 'Giao dịch gần đây')}>
        {summary.recentTransactions.length === 0 ? <Empty>{c('No payment orders yet.', 'Chưa có đơn thanh toán nào.')}</Empty> :
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-body-sm">
              <thead className="border-b border-border bg-muted/40 text-caption uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-2 font-semibold">{c('Organization', 'Tổ chức')}</th>
                  <th scope="col" className="px-3 py-2 font-semibold">{c('Type', 'Loại')}</th>
                  <th scope="col" className="px-3 py-2 font-semibold text-right">{c('Amount', 'Số tiền')}</th>
                  <th scope="col" className="px-3 py-2 font-semibold">{c('Status', 'Trạng thái')}</th>
                  <th scope="col" className="px-5 py-2 font-semibold">{c('Created', 'Tạo lúc')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summary.recentTransactions.map(order => {
                  const group = paymentGroupOf(order.paymentStatus)
                  return <tr key={order.orderId}>
                    <td className="px-5 py-2.5">
                      <p className="font-semibold text-foreground">{order.organizationName ?? c('Not provided', 'Chưa cung cấp')}</p>
                      <p className="text-caption text-muted-foreground">{order.planName}</p>
                    </td>
                    <td className="px-3 py-2.5 text-foreground">{kindLabel(order.kind)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-foreground">{money(order.amountVnd)}</td>
                    <td className="px-3 py-2.5"><Badge variant={group ? groupTone[group] : 'outline'}><StateLabel value={order.paymentStatus} /></Badge></td>
                    <td className="px-5 py-2.5 whitespace-nowrap text-muted-foreground">{date(order.createdAt)}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>}
      </Panel>
    </div>
  </div>
}
