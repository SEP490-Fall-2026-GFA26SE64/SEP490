import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, Banknote, Building, CircleCheck, Clock, CreditCard, RefreshCw, ShieldAlert, ShieldCheck, XCircle,
} from 'lucide-react'
import { Badge } from '../../shared/components/ui/Badge'
import { Button } from '../../shared/components/ui/Button'
import { Card, CardContent, CardHeader } from '../../shared/components/ui/Card'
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

interface Bar { key: string; label: ReactNode; value: number; display?: ReactNode; tone?: 'primary' | 'success' | 'warning' | 'destructive' | 'muted' }

const TONES: Record<NonNullable<Bar['tone']>, string> = {
  primary: 'bg-primary', success: 'bg-success', warning: 'bg-warning', destructive: 'bg-destructive', muted: 'bg-muted-foreground/40',
}

function Distribution({ items, label }: { items: Bar[]; label: string }) {
  const max = Math.max(1, ...items.map(item => item.value))
  return <ul aria-label={label} className="space-y-3">
    {items.map(item => <li key={item.key} className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-body-sm">
        <span className="min-w-0 truncate text-foreground">{item.label}</span>
        <span className="shrink-0 font-semibold text-foreground">{item.display ?? item.value}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className={`h-full rounded-full ${TONES[item.tone ?? 'primary']}`} style={{ width: `${(item.value / max) * 100}%` }} />
      </div>
    </li>)}
  </ul>
}

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <Card className="min-w-0 border-border bg-card shadow-xs">
    <CardHeader className="border-b border-border pb-3">
      <Heading level={2} size="card">{title}</Heading>
      {description && <Text variant="caption" tone="muted">{description}</Text>}
    </CardHeader>
    <CardContent className="pt-4">{children}</CardContent>
  </Card>
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-body-sm text-muted-foreground">{children}</p>
}

function OrganizationsOverview({ rows }: { rows: Workspace[] }) {
  const c = useCopy()
  const countBy = (predicate: (row: Workspace) => boolean) => rows.filter(predicate).length
  const day = (value: string) => new Intl.DateTimeFormat(c('en-GB', 'vi-VN'), { dateStyle: 'medium', timeZone: ZONE }).format(new Date(value))
  const plans = new Map<string, number>()
  rows.forEach(row => {
    if (row.subscription.status === 'ACTIVE' && row.subscription.current) {
      plans.set(row.subscription.current.name, (plans.get(row.subscription.current.name) ?? 0) + 1)
    }
  })
  const newest = [...rows].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 5)
  if (rows.length === 0) {
    return <Card className="border-border bg-card shadow-xs"><CardContent>
      <Empty>{c('No organizations have been provisioned yet.', 'Chưa có tổ chức nào được cấp không gian.')}</Empty>
    </CardContent></Card>
  }
  return <div className="space-y-6">
    <div role="region" aria-label={c('Organization KPIs', 'Chỉ số tổ chức')} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title={c('Total organizations', 'Tổng số tổ chức')} value={rows.length} icon={<Building size={18} aria-hidden="true" />} />
      <StatCard title={c('Active workspace access', 'Không gian đang mở truy cập')} value={countBy(row => row.status === 'ACTIVE')}
        icon={<ShieldCheck size={18} aria-hidden="true" />} />
      <StatCard title={c('Suspended workspace access', 'Không gian bị tạm ngưng')} value={countBy(row => row.status === 'SUSPENDED')}
        icon={<ShieldAlert size={18} aria-hidden="true" />} />
      <StatCard title={c('Active subscriptions', 'Gói đăng ký đang hiệu lực')} value={countBy(row => row.subscription.status === 'ACTIVE')}
        icon={<CreditCard size={18} aria-hidden="true" />} />
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Panel title={c('Workspace setup', 'Thiết lập không gian')}>
        <Distribution label={c('Workspace setup', 'Thiết lập không gian')} items={[
          { key: 'READY', label: <StateLabel value="READY" />, value: countBy(row => row.setupState === 'READY'), tone: 'success' },
          { key: 'PROVISIONING', label: <StateLabel value="PROVISIONING" />, value: countBy(row => row.setupState === 'PROVISIONING'), tone: 'warning' },
          { key: 'FAILED', label: <StateLabel value="FAILED" />, value: countBy(row => row.setupState === 'FAILED'), tone: 'destructive' },
        ]} />
      </Panel>
      <Panel title={c('Subscription coverage', 'Hiệu lực gói đăng ký')}>
        <Distribution label={c('Subscription coverage', 'Hiệu lực gói đăng ký')} items={[
          { key: 'ACTIVE', label: <StateLabel value="ACTIVE" />, value: countBy(row => row.subscription.status === 'ACTIVE'), tone: 'success' },
          { key: 'SCHEDULED', label: <StateLabel value="SCHEDULED" />, value: countBy(row => row.subscription.status === 'SCHEDULED'), tone: 'primary' },
          { key: 'EXPIRED', label: <StateLabel value="EXPIRED" />, value: countBy(row => row.subscription.status === 'EXPIRED'), tone: 'warning' },
          { key: 'NONE', label: <StateLabel value="NONE" />, value: countBy(row => row.subscription.status === 'NONE'), tone: 'muted' },
        ]} />
      </Panel>
      <Panel title={c('Current plans', 'Gói hiện tại')} description={c('Organizations with active coverage', 'Tổ chức có gói đang hiệu lực')}>
        {plans.size === 0 ? <Empty>{c('No active subscriptions.', 'Chưa có gói nào đang hiệu lực.')}</Empty> :
          <Distribution label={c('Current plans', 'Gói hiện tại')}
            items={[...plans.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ key: name, label: name, value }))} />}
      </Panel>
    </div>
    <Panel title={c('Newest organizations', 'Tổ chức mới nhất')}>
      <ul className="divide-y divide-border" aria-label={c('Newest organizations', 'Tổ chức mới nhất')}>
        {newest.map(row => <li key={row.organizationId} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-body-sm font-semibold text-foreground">{row.name}</p>
            <p className="text-caption text-muted-foreground">
              {row.createdAt ? day(row.createdAt) : c('Not provided', 'Chưa cung cấp')}
              {row.subscription.current ? ` · ${row.subscription.current.name}` : ''}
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
}

function FinanceOverview({ summary }: { summary: FinanceSummary }) {
  const c = useCopy()
  const locale = c('en-GB', 'vi-VN')
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: summary.currency, maximumFractionDigits: 0 }).format(value)
  const monthLabel = (month: string) => new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' })
    .format(new Date(`${month}-01T00:00:00Z`))
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: ZONE }).format(new Date(value))
  const kindLabel = (kind: string) => kind === 'PURCHASE' ? c('New purchase', 'Mua mới') : kind === 'RENEWAL' ? c('Renewal', 'Gia hạn')
    : kind === 'SEAT_ADDON' ? c('Seat add-on', 'Thêm chỗ') : kind
  const statusTone = (status: string): 'success' | 'warning' | 'destructive' | 'outline' => status === 'PAID' ? 'success'
    : ['CREATING', 'PENDING', 'UNKNOWN', 'PARTIAL'].includes(status) ? 'warning'
      : ['UNPAID_TERMINAL', 'EXCEPTION'].includes(status) ? 'destructive' : 'outline'
  const maxMonth = Math.max(1, ...summary.monthlyRevenue.map(month => month.revenueVnd))
  return <div className="space-y-6">
    <div role="region" aria-label={c('Finance KPIs', 'Chỉ số tài chính')} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title={c('Paid revenue', 'Doanh thu đã thanh toán')} value={money(summary.paidRevenueVnd)}
        icon={<Banknote size={18} aria-hidden="true" />} description={c('Confirmed payOS payments only', 'Chỉ tính thanh toán payOS đã xác nhận')} />
      <StatCard title={c('Paid orders', 'Đơn đã thanh toán')} value={summary.paidOrders} icon={<CircleCheck size={18} aria-hidden="true" />} />
      <StatCard title={c('Pending orders', 'Đơn đang chờ')} value={summary.pendingOrders} icon={<Clock size={18} aria-hidden="true" />} />
      <StatCard title={c('Failed orders', 'Đơn thất bại')} value={summary.failedOrders} icon={<XCircle size={18} aria-hidden="true" />} />
    </div>
    {summary.partialOrders > 0 && <div role="status" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-body-sm text-foreground">
      <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
      <span>{c(`${summary.partialOrders} partially paid order(s) need reconciliation (${money(summary.partialReceivedVnd)} received, not counted as revenue).`,
        `${summary.partialOrders} đơn thanh toán thiếu cần đối soát (đã nhận ${money(summary.partialReceivedVnd)}, không tính vào doanh thu).`)}</span>
    </div>}
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Panel title={c('Monthly revenue', 'Doanh thu theo tháng')} description={c('Last 12 months, by payment date (Vietnam time)', '12 tháng gần nhất, theo ngày thanh toán (giờ Việt Nam)')}>
          <ol aria-label={c('Monthly revenue', 'Doanh thu theo tháng')} className="flex h-48 items-end gap-1.5 sm:gap-2">
            {summary.monthlyRevenue.map(month => <li key={month.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              title={`${monthLabel(month.month)}: ${money(month.revenueVnd)} · ${month.paidOrders}`}>
              <span className="sr-only">{`${monthLabel(month.month)}: ${money(month.revenueVnd)}`}</span>
              <div aria-hidden="true" className={`w-full rounded-t-md ${month.revenueVnd > 0 ? 'bg-primary' : 'bg-muted'}`}
                style={{ height: `${Math.max(2, (month.revenueVnd / maxMonth) * 100)}%` }} />
              <span aria-hidden="true" className="w-full truncate text-center text-[11px] text-muted-foreground">{monthLabel(month.month)}</span>
            </li>)}
          </ol>
        </Panel>
      </div>
      <Panel title={c('Revenue by type', 'Doanh thu theo loại')}>
        <Distribution label={c('Revenue by type', 'Doanh thu theo loại')} items={summary.revenueByKind.map(kind => ({
          key: kind.kind, label: `${kindLabel(kind.kind)} (${kind.paidOrders})`, value: kind.revenueVnd, display: money(kind.revenueVnd),
        }))} />
      </Panel>
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Panel title={c('Orders by payment status', 'Đơn theo trạng thái thanh toán')}>
        <Distribution label={c('Orders by payment status', 'Đơn theo trạng thái thanh toán')} items={summary.statusBreakdown.map(status => {
          const tone = statusTone(status.status)
          return { key: status.status, label: <StateLabel value={status.status} />, value: status.orders,
            tone: tone === 'outline' ? 'muted' as const : tone }
        })} />
      </Panel>
      <div className="min-w-0 lg:col-span-2">
        <Panel title={c('Recent transactions', 'Giao dịch gần đây')}>
          {summary.recentTransactions.length === 0 ? <Empty>{c('No payment orders yet.', 'Chưa có đơn thanh toán nào.')}</Empty> :
            <div className="-mx-6 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead className="border-b border-border bg-muted/40 text-caption uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-6 py-2 font-semibold">{c('Organization', 'Tổ chức')}</th>
                    <th scope="col" className="px-3 py-2 font-semibold">{c('Type', 'Loại')}</th>
                    <th scope="col" className="px-3 py-2 font-semibold text-right">{c('Amount', 'Số tiền')}</th>
                    <th scope="col" className="px-3 py-2 font-semibold">{c('Status', 'Trạng thái')}</th>
                    <th scope="col" className="px-6 py-2 font-semibold">{c('Created', 'Tạo lúc')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {summary.recentTransactions.map(order => <tr key={order.orderId}>
                    <td className="px-6 py-2.5">
                      <p className="font-semibold text-foreground">{order.organizationName ?? c('Not provided', 'Chưa cung cấp')}</p>
                      <p className="text-caption text-muted-foreground">{order.planName}</p>
                    </td>
                    <td className="px-3 py-2.5 text-foreground">{kindLabel(order.kind)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-foreground">{money(order.amountVnd)}</td>
                    <td className="px-3 py-2.5"><Badge variant={statusTone(order.paymentStatus)}><StateLabel value={order.paymentStatus} /></Badge></td>
                    <td className="px-6 py-2.5 whitespace-nowrap text-muted-foreground">{date(order.createdAt)}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>}
        </Panel>
      </div>
    </div>
  </div>
}
