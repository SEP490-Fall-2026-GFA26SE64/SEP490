import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../shared/components/ui/Tabs'
import { TeamCompetency } from './TeamCompetency'
import { Activity, AlertTriangle, Award, BarChart3, Building2, BriefcaseBusiness, CheckCircle2, ClipboardCheck, Clock3, Filter, Gauge, Layers, RefreshCw, Target, Users } from 'lucide-react'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { EmptyState } from '../../../shared/components/ui/EmptyState'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Progress } from '../../../shared/components/ui/Progress'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { BarList, ChartLegend, ColumnChart, DonutChart, Funnel, InlineLegend, StackedRows, type ChartSegment, type FunnelStage } from '../../../shared/components/charts/Charts'
import { percentOf } from '../../../shared/components/charts/chartMath'
import { DevelopmentFilterBar } from './components/DevelopmentFilterBar'
import { DEVELOPMENT_STATUSES, developmentFunnel, filterEmployees, groupBy, NONE, progressHistogram, statusLabels, statusTone, STEP_STATES, stepComposition, stepLabels, stepTone, summarize, targetRoleBreakdown, timingBreakdown, weightedStepProgress, type DevelopmentFilters, type DevelopmentStatus, type StepState } from './developmentMetrics'
import { useDevelopmentFilters, useDevelopmentReport, useTeamCompetency } from './useDevelopment'
import { developmentErrorMessage } from './developmentMessages'
import './development.css'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { DashboardSection, SectionPicker } from '../../../shared/components/ui/DashboardSections'
import { useDashboardSection } from '../../../shared/components/ui/useDashboardSection'

const LD_SECTIONS = ['pipeline', 'departments', 'pathways', 'roles'] as const

export function DevelopmentDashboardPage() {
  return <WorkspaceLayout><DevelopmentDashboard /></WorkspaceLayout>
}

function DevelopmentDashboard() {
  const { language } = useTranslation(), vi = language === 'vi'
  const copy = (en: string, vn: string) => vi ? vn : en
  const navigate = useNavigate()
  const report = useDevelopmentReport()
  const { filters, update, reset, active } = useDevelopmentFilters()
  const [tab, setTab] = useState('overview')
  const [section, setSection] = useDashboardSection(LD_SECTIONS)
  const sectionLabels: Record<typeof LD_SECTIONS[number], string> = {
    pipeline: copy('Pipeline & status', 'Tiến trình & trạng thái'), departments: copy('Departments', 'Phòng ban'),
    pathways: copy('Pathways & assessments', 'Lộ trình & đánh giá'), roles: copy('Roles & activity', 'Vị trí & hoạt động'),
  }
  const competency = useTeamCompetency(filters.department, filters.jobPosition, tab === 'skills')
  const scoped = filterEmployees(report.data?.employees ?? [], { ...filters, search: '', status: '' })
  const summary = summarize(scoped)
  const unassigned = copy('Unassigned', 'Chưa gán')
  const drill = (patch: Partial<DevelopmentFilters>) => {
    const params = new URLSearchParams()
    Object.entries({ department: filters.department, jobPosition: filters.jobPosition, ...patch }).forEach(([key, value]) => { if (value) params.set(key, value) })
    navigate('/ld-manager/employees' + (params.size ? '?' + params : ''))
  }
  const percent = (value: number | null) => value === null ? '—' : value + '%'
  const updated = report.data ? new Date(report.data.generatedAt).toLocaleTimeString(vi ? 'vi-VN' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : null

  const header = <PageHeader title={copy('Development dashboard', 'Bảng điều khiển phát triển')} icon={<BarChart3 size={26} />}
    description={copy('Learning progress and recognized skills across your teams.', 'Theo dõi tiến độ học tập và năng lực được công nhận của đội ngũ.')}
    actions={<>
      {updated && <Text variant="caption" className="flex items-center gap-1.5"><Clock3 className="size-3.5" />{copy('Updated', 'Cập nhật')} {updated}</Text>}
      <Button variant="outline" size="sm" leftIcon={<RefreshCw className="size-3.5" />} disabled={report.isFetching || competency.isFetching} onClick={() => { void report.refetch(); if (tab === 'skills') void competency.refetch() }}>{copy('Refresh', 'Làm mới')}</Button>
      <Link to="/ld-manager/employees" className={buttonVariants({ variant: 'primary', size: 'sm' })}><Users className="mr-1.5 size-3.5" />{copy('View employees', 'Xem nhân viên')}</Link>
    </>} />

  if (report.isPending) return <div className="ld-dev-page">{header}<DashboardSkeleton /></div>
  if (report.isError) return <div className="ld-dev-page">{header}<EmptyState icon={<AlertTriangle />} title={copy('Development data could not be loaded', 'Chưa tải được dữ liệu phát triển')}
    description={developmentErrorMessage(report.error, copy)} action={<Button variant="outline" onClick={() => void report.refetch()}>{copy('Retry', 'Thử lại')}</Button>} /></div>
  if (!report.data.employees.length) return <div className="ld-dev-page">{header}<EmptyState icon={<Users />} title={copy('No employees yet', 'Chưa có nhân viên')}
    description={copy('Employees appear here once the organization administrator adds members with the Employee role.', 'Nhân viên sẽ xuất hiện khi quản trị viên thêm thành viên có vai trò Employee.')} /></div>

  const statusSegments: ChartSegment[] = DEVELOPMENT_STATUSES.map(status => ({ key: status, label: statusLabels[status][vi ? 1 : 0], value: summary.statuses[status], tone: statusTone[status], onSelect: () => drill({ status }) }))
  const departments = groupBy(scoped, 'department', unassigned)
  const positions = groupBy(scoped, 'jobPosition', unassigned)
  const timing = timingBreakdown(scoped)
  const timingLabels: Record<string, [string, string, string]> = {
    IN_PROGRESS: ['In progress', 'Đang thực hiện', '--primary'], OVERDUE: ['Overdue', 'Quá hạn', '--destructive'], COMPLETED: ['Completed', 'Hoàn tất', '--success'],
    NOT_STARTED: ['Awaiting approval', 'Chờ phê duyệt', '--warning'], LEGACY_UNTIMED: ['No deadline', 'Không thời hạn', '--muted-foreground'],
  }
  const roles = targetRoleBreakdown(scoped).slice(0, 5)
  const assessmentSegments: ChartSegment[] = [
    { key: 'passed', label: copy('Passed skill groups', 'Nhóm kỹ năng đạt'), value: summary.passedGroups, tone: '--success' },
    { key: 'failed', label: copy('Not passed', 'Chưa đạt'), value: summary.failedGroups, tone: '--destructive' },
  ]

  const steps = weightedStepProgress(scoped)
  const composition = stepComposition(scoped)
  const histogram = progressHistogram(scoped)
  const funnel = developmentFunnel(scoped)
  const membersOf = (key: string) => scoped.filter(employee => (employee.departmentId ?? NONE) === key)
  const stepSegments = (counts: Record<StepState, number>): ChartSegment[] => STEP_STATES.map(state => ({ key: state, label: stepLabels[state][vi ? 1 : 0], value: counts[state], tone: stepTone[state] }))
  const statusSegmentsOf = (statuses: Record<DevelopmentStatus, number>): ChartSegment[] => DEVELOPMENT_STATUSES.map(status => ({ key: status, label: statusLabels[status][vi ? 1 : 0], value: statuses[status], tone: statusTone[status] }))
  const stepTotal = STEP_STATES.reduce((sum, state) => sum + composition[state], 0)
  const funnelStages: FunnelStage[] = [
    { key: 'employees', label: copy('Employees in scope', 'Nhân viên trong phạm vi'), value: funnel.employees, tone: '--muted-foreground' },
    { key: 'target', label: copy('Selected a target role', 'Đã chọn vị trí mục tiêu'), value: funnel.target, tone: '--secondary-foreground' },
    { key: 'pathway', label: copy('Pathway generated', 'Đã có lộ trình'), value: funnel.pathway, tone: '--warning' },
    { key: 'approved', label: copy('Pathway approved', 'Lộ trình đã duyệt'), value: funnel.approved, tone: '--primary' },
    { key: 'completed', label: copy('Development completed', 'Hoàn thành phát triển'), value: funnel.completed, tone: '--success', onSelect: () => drill({ status: 'completed' }) },
  ]
  const kpis = [
    <StatCard key="headcount" title={copy('Employees', 'Nhân viên')} icon={<Users size={16} />} value={summary.headcount} description={`${scoped.filter(e => e.active).length} ${copy('active accounts', 'tài khoản hoạt động')}`} />,
    <StatCard key="target" title={copy('With target role', 'Đã chọn mục tiêu')} icon={<Target size={16} />} value={`${summary.withTarget} / ${summary.headcount}`}
      description={`${summary.withPathway} ${copy('with a learning pathway', 'có lộ trình học')}`}><Progress value={summary.withTarget} max={Math.max(summary.headcount, 1)} variant="primary" /></StatCard>,
    <StatCard key="steps" title={copy('Required steps fulfilled', 'Bước bắt buộc đã đạt')} icon={<Gauge size={16} />} value={percent(steps.percent)} valueClassName="text-primary"
      description={steps.required ? `${steps.fulfilled} / ${steps.required} ${copy('steps', 'bước')} · ${steps.pathways} ${copy('active pathways', 'lộ trình đang chạy')}` : copy('No active pathways', 'Chưa có lộ trình đang chạy')}>
      {steps.percent !== null && <Progress value={steps.percent} variant="success" />}</StatCard>,
    <StatCard key="pass" title={copy('Assessment pass rate', 'Tỉ lệ đạt đánh giá')} icon={<ClipboardCheck size={16} />} value={percent(summary.passRate)}
      description={`${summary.passedGroups} / ${summary.passedGroups + summary.failedGroups} ${copy('skill groups', 'nhóm kỹ năng')} · ${summary.attempts} ${copy('attempts', 'lượt')}`} />,
    <StatCard key="achieved" title={copy('Official levels achieved', 'Cấp độ đạt chính thức')} icon={<Award size={16} />} value={summary.achievedLevels} valueClassName="text-success"
      description={`${summary.completedModules} ${copy('learning modules completed', 'học phần đã hoàn tất')}`} />,
    <StatCard key="risk" title={copy('Needs attention', 'Cần chú ý')} icon={<AlertTriangle size={16} />} value={summary.statuses.at_risk} valueClassName={summary.statuses.at_risk ? 'text-destructive' : undefined}
      description={copy('Overdue, blocked, expert action or review needed', 'Quá hạn, bị chặn, cần chuyên gia hoặc cần ôn lại')} className="cursor-pointer" onClick={() => drill({ status: 'at_risk' })} />,
  ]
  return <div className="ld-dev-page ld-dashboard">
    {header}
    <DevelopmentFilterBar employees={report.data.employees} filters={filters} onChange={update} onReset={reset} active={active} copy={copy} search={false}>
      <span className="ld-toolbar-meta"><Users className="size-3.5" />{scoped.length} / {report.data.employees.length} {copy('employees in scope', 'nhân viên trong phạm vi')}</span>
    </DevelopmentFilterBar>

    <Tabs value={tab} onValueChange={setTab} className="grid gap-3"><TabsList className="w-auto justify-self-start" aria-label={copy('Dashboard views', 'Chế độ xem dashboard')}>
      <TabsTrigger value="overview">{copy('Overview', 'Tổng quan')}</TabsTrigger><TabsTrigger value="skills">{copy('Competency & skills', 'Năng lực & kỹ năng')}</TabsTrigger>
    </TabsList>
    <TabsContent value="overview" className="grid gap-3">
    <section className="ld-kpi-grid ld-kpi-6" aria-label={copy('Key development indicators', 'Chỉ số phát triển chính')}>
      {kpis.map((card, index) => <div key={index} className="ld-rise" style={{ '--i': index } as React.CSSProperties}>{card}</div>)}
    </section>

    <SectionPicker label={copy('Show section', 'Hiển thị phần')} allLabel={copy('All sections', 'Tất cả các phần')} value={section} onChange={setSection}
      options={LD_SECTIONS.map(key => ({ value: key, label: sectionLabels[key] }))} />

    <DashboardSection id="pipeline" active={section} icon={<Filter size={18} />} title={copy('Pipeline & status', 'Tiến trình & trạng thái')} description={copy('From target selection to completion', 'Từ chọn mục tiêu đến hoàn thành')}>
    <div className="ld-panel-grid">
      <Panel index={1} className="ld-span-7" icon={<Filter size={18} />} title={copy('Development funnel', 'Phễu phát triển')} subtitle={copy('How far employees have moved from target selection to completion', 'Nhân viên đã đi được tới đâu: từ chọn mục tiêu đến hoàn thành')}>
        <Funnel stages={funnelStages} ariaLabel={copy('Development funnel', 'Phễu phát triển')} />
      </Panel>
      <Panel index={2} className="ld-span-5" icon={<Activity size={18} />} title={copy('Development status', 'Trạng thái phát triển')} subtitle={copy('Where every employee currently stands', 'Vị trí hiện tại của từng nhân viên')}>
        <div className="ld-donut-layout"><DonutChart size={150} segments={statusSegments} centerValue={summary.headcount} centerLabel={copy('employees', 'nhân viên')} ariaLabel={copy('Development status distribution', 'Phân bố trạng thái phát triển')} />
          <ChartLegend segments={statusSegments} total={summary.headcount} /></div>
      </Panel>
    </div>
    </DashboardSection>
    <DashboardSection id="departments" active={section} icon={<Building2 size={18} />} title={copy('Departments', 'Phòng ban')} description={copy('Status and pathway steps by department', 'Trạng thái và bước lộ trình theo phòng ban')}>
    <div className="ld-panel-grid">
      <Panel index={3} className="ld-span-6" icon={<Building2 size={18} />} title={copy('Status by department', 'Trạng thái theo phòng ban')} subtitle={copy('Employees per department, stacked by development status', 'Số nhân viên mỗi phòng ban, xếp chồng theo trạng thái phát triển')}>
        <InlineLegend items={statusSegments} />
        <StackedRows ariaLabel={copy('Status by department', 'Trạng thái theo phòng ban')} emptyLabel={copy('No departments in scope', 'Không có phòng ban')}
          rows={departments.map(group => ({ key: group.key, label: group.label, segments: statusSegmentsOf(group.statuses), onSelect: () => drill({ department: group.key, jobPosition: '' }) }))} />
      </Panel>
      <Panel index={4} className="ld-span-6" icon={<Layers size={18} />} title={copy('Pathway steps by department', 'Bước lộ trình theo phòng ban')} subtitle={copy('Required steps of active pathways, stacked by state', 'Bước bắt buộc của lộ trình đang chạy, xếp chồng theo trạng thái')}>
        <InlineLegend items={stepSegments(composition)} />
        <StackedRows relative ariaLabel={copy('Pathway steps by department', 'Bước lộ trình theo phòng ban')} emptyLabel={copy('No active pathways', 'Chưa có lộ trình đang chạy')}
          rows={departments.map(group => { const counts = stepComposition(membersOf(group.key)), total = STEP_STATES.reduce((sum, state) => sum + counts[state], 0)
            return { key: group.key, label: group.label, segments: stepSegments(counts), total: total ? `${percentOf(counts.fulfilled, total - counts.waived)}%` : '—', onSelect: () => drill({ department: group.key, jobPosition: '' }) } })
            .filter(row => row.total !== '—')} />
        {stepTotal > 0 && <div className="ld-panel-foot">{STEP_STATES.map(state => <span key={state}>{stepLabels[state][vi ? 1 : 0]} <strong>{composition[state]}</strong></span>)}</div>}
      </Panel>
    </div>
    </DashboardSection>
    <DashboardSection id="pathways" active={section} icon={<Clock3 size={18} />} title={copy('Pathways & assessments', 'Lộ trình & đánh giá')} description={copy('Progress, deadlines and assessment outcomes', 'Tiến độ, thời hạn và kết quả đánh giá')}>
    <div className="ld-panel-grid">
      <Panel index={5} className="ld-span-4" icon={<BarChart3 size={18} />} title={copy('Progress distribution', 'Phân bố tiến độ')} subtitle={copy('Employees by individual pathway progress', 'Số nhân viên theo tiến độ lộ trình cá nhân')}>
        {histogram.some(bucket => bucket.count) ? <ColumnChart height={120} ariaLabel={copy('Progress distribution', 'Phân bố tiến độ')}
          data={histogram.map((bucket, index) => ({ key: bucket.key, label: bucket.key === '100' ? '100%' : `${bucket.min}–${bucket.max}%`, value: bucket.count,
            tone: index === 4 ? '--success' : index === 0 ? '--destructive' : index === 1 ? '--warning' : '--primary' }))} />
          : <p className="ld-chart-empty">{copy('No pathways yet', 'Chưa có lộ trình')}</p>}
      </Panel>
      <Panel index={6} className="ld-span-4" icon={<Clock3 size={18} />} title={copy('Pathway timeline', 'Thời hạn lộ trình')} subtitle={copy('Current pathway deadline state', 'Trạng thái thời hạn lộ trình hiện tại')}>
        <BarList max={Math.max(1, ...timing.map(item => item.count))} emptyLabel={copy('No pathways yet', 'Chưa có lộ trình')}
          data={summary.withPathway ? timing.filter(item => item.count > 0 || item.state !== 'LEGACY_UNTIMED').map(item => ({ key: item.state, label: timingLabels[item.state][vi ? 1 : 0], value: item.count, tone: timingLabels[item.state][2],
            onSelect: item.state === 'OVERDUE' ? () => drill({ status: 'at_risk' }) : item.state === 'COMPLETED' ? () => drill({ status: 'completed' }) : undefined })) : []} />
      </Panel>
      <Panel index={7} className="ld-span-4" icon={<ClipboardCheck size={18} />} title={copy('Assessment outcomes', 'Kết quả đánh giá')} subtitle={copy('Skill groups across finalized attempts', 'Nhóm kỹ năng trong các lượt đã chấm')}>
        {summary.passedGroups + summary.failedGroups > 0 ? <div className="ld-donut-layout"><DonutChart size={130} segments={assessmentSegments} centerValue={percent(summary.passRate)} centerLabel={copy('passed', 'đạt')} ariaLabel={copy('Assessment outcomes', 'Kết quả đánh giá')} />
          <ChartLegend segments={assessmentSegments} total={summary.passedGroups + summary.failedGroups} /></div> : <p className="ld-chart-empty">{copy('No finalized assessments yet', 'Chưa có lượt đánh giá đã chấm')}</p>}
      </Panel>
    </div>
    </DashboardSection>
    <DashboardSection id="roles" active={section} icon={<BriefcaseBusiness size={18} />} title={copy('Roles & activity', 'Vị trí & hoạt động')} description={copy('Readiness by job position, target roles and learning evidence', 'Mức sẵn sàng theo vị trí, vị trí mục tiêu và minh chứng học tập')}>
    <div className="ld-panel-grid">
      <Panel index={8} className="ld-span-6" icon={<BriefcaseBusiness size={18} />} title={copy('Readiness by job position', 'Mức sẵn sàng theo vị trí công việc')} subtitle={copy('Average pathway progress per current job position', 'Tiến độ trung bình theo vị trí hiện tại')}>
        <BarList emptyLabel={copy('No job positions in scope', 'Không có vị trí')} data={positions.map(group => ({ key: group.key, label: group.label, value: group.averageProgress, display: percent(group.averageProgress), tone: '--primary',
          hint: `${group.headcount} ${copy('employees', 'nhân viên')} · ${group.statuses.completed} ${copy('completed', 'hoàn thành')} · ${group.statuses.at_risk} ${copy('need attention', 'cần chú ý')}`,
          onSelect: () => drill({ jobPosition: group.key }) }))} />
      </Panel>
      <Panel index={9} className="ld-span-3" icon={<Target size={18} />} title={copy('Popular target roles', 'Vị trí mục tiêu phổ biến')} subtitle={copy('Employees per selected target role', 'Số nhân viên theo vị trí mục tiêu')}>
        <BarList max={Math.max(1, ...roles.map(role => role.count))} emptyLabel={copy('No target roles selected yet', 'Chưa có vị trí mục tiêu nào được chọn')}
          data={roles.map(role => ({ key: role.label, label: role.label, value: role.count, tone: '--primary', onSelect: () => navigate('/ld-manager/employees?search=' + encodeURIComponent(role.label)) }))} />
      </Panel>
      <Panel index={10} className="ld-span-3" icon={<CheckCircle2 size={18} />} title={copy('Learning activity', 'Hoạt động học tập')} subtitle={copy('Evidence recorded in scope', 'Minh chứng ghi nhận trong phạm vi')}>
        <BarList max={Math.max(1, summary.achievedLevels, summary.completedModules, summary.attempts, summary.needReview)} emptyLabel="—" data={[
          { key: 'levels', label: copy('Official levels achieved', 'Cấp độ đạt chính thức'), value: summary.achievedLevels, tone: '--success' },
          { key: 'modules', label: copy('Modules completed', 'Học phần hoàn tất'), value: summary.completedModules, tone: '--primary' },
          { key: 'attempts', label: copy('Finalized attempts', 'Lượt đã chấm'), value: summary.attempts, tone: '--secondary-foreground' },
          { key: 'review', label: copy('Levels needing review', 'Cấp độ cần ôn lại'), value: summary.needReview, tone: '--warning' },
        ]} />
      </Panel>
    </div>
    </DashboardSection>
    </TabsContent>
    <TabsContent value="skills">{competency.isPending ? <PageLoader /> : competency.isError ? <EmptyState title={copy('Cannot load competency data', 'Chưa tải được dữ liệu năng lực')} description={developmentErrorMessage(competency.error, copy)} action={<Button onClick={() => void competency.refetch()}>{copy('Retry', 'Thử lại')}</Button>} /> :
      <TeamCompetency key={`${filters.department}:${filters.jobPosition}`} data={competency.data} employees={report.data.employees} copy={copy}
        scopeLabel={filters.department ? departments.find(group => group.key === filters.department)?.label : filters.jobPosition ? positions.find(group => group.key === filters.jobPosition)?.label : undefined} />}</TabsContent></Tabs>
  </div>
}

function Panel({ index, className, icon, title, subtitle, children }: { index: number; className: string; icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return <article className={'ld-panel ld-rise ' + className} style={{ '--i': index + 5 } as React.CSSProperties}>
    <div className="ld-panel-head"><div><Heading level={2} size="card">{icon}{title}</Heading><Text variant="caption">{subtitle}</Text></div></div>
    {children}
  </article>
}

function DashboardSkeleton() {
  return <PageLoader />
}
