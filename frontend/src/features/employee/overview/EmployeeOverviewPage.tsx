import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Award, Briefcase, Calendar, LayoutDashboard, Sparkles, Target } from 'lucide-react'
import { useContext, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Badge } from '../../../shared/components/ui/Badge'
import { Card } from '../../../shared/components/ui/Card'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { Progress } from '../../../shared/components/ui/Progress'
import { Tabs, SlidingTabsList, TabsTrigger } from '../../../shared/components/ui/Tabs'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { attemptPath, employeeBaselineEnabled } from '../baseline-assessment/baselineApi'
import { readAssignedKnowledgeRole } from '../baseline-assessment/assignedKnowledgeRoleApi'
import { RiasecExperience } from '../riasec/RiasecExperience'
import { requirementResolved } from '../components/certificateLearningStatus'
import { OverviewNextAction } from './OverviewNextAction'
import { employeePathwayPath, overviewRequirementPath } from './overviewNavigation'
import { readRoleOverview, requirementMet, roleOverviewPollInterval } from './roleOverviewData'
import './EmployeeOverviewPage.css'
import './OverviewDashboard.css'

export function EmployeeOverviewPage() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const location = useLocation()
  // Keep existing profile bookmarks working after moving the section to Achievements.
  if (location.hash === '#competency-profile') return <Navigate replace to={{ pathname: '/employee/my-skills', search: location.search, hash: '' }} />
  return <WorkspaceLayout><OwnedEmployeeOverview key={JSON.stringify([identity?.organizationId, identity?.accountId, identity?.roles])} /></WorkspaceLayout>
}

function OwnedEmployeeOverview() {
  const { language, t } = useTranslation(), vi = language === 'vi'
  const copy = (en: string, vn: string) => vi ? vn : en
  const identity = useContext(WorkspaceSessionContext)?.identity
  const enabled = Boolean(employeeBaselineEnabled && identity?.organizationId && identity?.accountId && identity.roles?.includes('EMPLOYEE'))
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'riasec' ? 'riasec' : 'overview'
  const [riasecOpened, setRiasecOpened] = useState(tab === 'riasec')
  if (tab === 'riasec' && !riasecOpened) setRiasecOpened(true)
  const setTab = (value: 'overview' | 'riasec') => {
    if (value === 'riasec') setRiasecOpened(true)
    setParams(previous => { const next = new URLSearchParams(previous); next.set('tab', value); return next })
  }
  const overview = useQuery({
    queryKey: ['employee-role-overview', identity?.organizationId, identity?.accountId],
    queryFn: ({ signal }) => readRoleOverview(signal), enabled: enabled && tab === 'overview', retry: false,
    staleTime: 15_000, refetchOnWindowFocus: false,
    refetchInterval: query => query.state.error ? false : roleOverviewPollInterval(query.state.data),
  })
  const assignment = useQuery({
    queryKey: ['knowledge-profile-assigned-role', identity?.organizationId, identity?.accountId],
    queryFn: ({ signal }) => readAssignedKnowledgeRole(identity!.organizationId!, identity!.accountId!, signal),
    enabled: enabled && tab === 'overview', retry: false, staleTime: 15_000, refetchOnWindowFocus: true,
  })
  const denied = [overview.error, assignment.error].some(error => error && 'status' in error && [401, 403].includes(Number(error.status)))
  const real = enabled && !denied && !overview.isError ? overview.data : undefined
  const assigned = enabled && !denied && !assignment.isError ? assignment.data?.assigned : undefined
  const selected = real?.flow.selection
  const level = selected?.role.levels.find(item => item.id === selected.levelId)
  const pathway = real?.pathway
  const required = pathway?.steps.filter(step => step.kind === 'REQUIRED' && step.state !== 'BYPASSED') ?? []
  const met = required.filter(step => step.state === 'FULFILLED').length
  const remaining = (real?.allSkills ?? []).map(skill => ({
    ...skill, pairs: skill.pairs.filter(pair => !requirementMet(pair.status) && (!pair.step || !requirementResolved(pair.step))),
  })).filter(skill => skill.pairs.length)
  const timing = pathway?.timing
  const unknown = copy('Not available', 'Chưa có dữ liệu')
  const state = timing?.state === 'COMPLETED' ? 'COMPLETED' : pathway?.reviewStatus === 'APPROVED' ? 'APPROVED'
    : pathway?.reviewStatus === 'AWAITING_EXPERT_REVIEW' ? 'AWAITING_EXPERT_REVIEW'
    : pathway?.reviewStatus === 'REJECTED' ? 'REJECTED' : pathway?.generationStatus
  const dataReady = Boolean(real)
  const baselineResume = real?.flow.progress.state === 'RESUME' && real.flow.progress.attemptId
  return <div className="employee-overview-container overview-progress-page overview-v4">
    <PageHeader title={copy('Learning overview', 'Tổng quan học tập')} description={copy('Your next step and your progress, in one place.', 'Việc nên làm tiếp và tiến độ học tập của bạn.')} icon={<LayoutDashboard size={20} aria-hidden="true" />} actions={
    <Tabs value={tab} onValueChange={value => setTab(value as 'overview' | 'riasec')} className="flex justify-end">
      <SlidingTabsList role="tablist" aria-label={copy('Profile sections', 'Các mục hồ sơ')} className="w-auto">
        {(['overview', 'riasec'] as const).map(value => <TabsTrigger key={value} value={value} role="tab" aria-selected={tab === value} tabIndex={tab === value ? 0 : -1}
          className="gap-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const next = event.key === 'Home' ? 'overview' : event.key === 'End' ? 'riasec' : value === 'overview' ? 'riasec' : 'overview'
            setTab(next)
            event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[data-value="' + next + '"]')?.focus()
          }} data-value={value} id={'overview-' + value + '-tab'} aria-controls={'overview-' + value + '-panel'}>
          {value === 'overview' ? <LayoutDashboard size={15} aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
          {value === 'overview' ? copy('Overview', 'Tổng quan') : 'RIASEC'}
        </TabsTrigger>)}
      </SlidingTabsList>
    </Tabs>
    } />
    <div hidden={tab !== 'riasec'} role="tabpanel" id="overview-riasec-panel" aria-labelledby="overview-riasec-tab" className="min-w-0">
      {(riasecOpened || tab === 'riasec') && <RiasecExperience scope={identity?.organizationId + ':' + identity?.accountId} active={tab === 'riasec'} enabled={Boolean(identity?.organizationId && identity?.accountId && identity.roles?.includes('EMPLOYEE'))} />}
    </div>
    {tab === 'overview' && <div role="tabpanel" id="overview-overview-panel" aria-labelledby="overview-overview-tab" className="space-y-5">
      {enabled && overview.isPending ? <PageLoader label={copy('Loading learning overview…', 'Đang tải tổng quan học tập…')} /> : !dataReady && <Card role="status" className="space-y-3 p-5">
        <Text variant="body-sm">{!enabled ? copy('Learning data is unavailable in this workspace.', 'Dữ liệu học tập chưa khả dụng trong workspace này.')
          : denied ? copy('Access denied. Your learning overview cannot be displayed.', 'Không có quyền truy cập tổng quan học tập.')
          : copy('Learning data could not be loaded. Progress is unavailable.', 'Chưa tải được dữ liệu học tập. Chưa có số liệu tiến độ.')}</Text>
        {enabled && !denied && <Button variant="outline" size="sm" disabled={overview.isFetching} onClick={() => void overview.refetch()}>{copy('Retry', 'Thử lại')}</Button>}
      </Card>}
      {dataReady && <div className="overview-v4-hero">
        <Card className="overview-v4-action-card">
          {pathway ? <OverviewNextAction key={pathway.requestId} pathway={pathway} /> : <section className="overview-v4-next" aria-labelledby="overview-next-title">
            <Text variant="eyebrow">{copy('Your next step', 'Việc nên làm tiếp')}</Text>
            <Heading level={2} size="section" id="overview-next-title">{baselineResume ? t('roleFlow.resume') : selected ? copy('Prepare your learning pathway', 'Chuẩn bị lộ trình học tập') : copy('Choose your target role', 'Chọn vị trí mục tiêu')}</Heading>
            <Text variant="body-sm">{baselineResume ? t('roleFlow.states.RESUME') : selected ? t('roleFlow.states.' + real.flow.progress.state, copy('Continue in Upskilling to review your Baseline and pathway requirements.', 'Tiếp tục tại Upskilling để xem yêu cầu Baseline và lộ trình.')) : copy('Select a target in Upskilling to begin your learning plan.', 'Chọn mục tiêu tại Upskilling để bắt đầu kế hoạch học tập.')}</Text>
            <Link className={buttonVariants({ variant: 'primary' })} to={baselineResume ? attemptPath(baselineResume) : '/employee/upskilling?tab=roles'}>{baselineResume ? t('roleFlow.resume') : copy('Choose target role', 'Chọn vị trí mục tiêu')}</Link>
          </section>}
        </Card>
        <Card className="overview-v4-goal">
          <section className="space-y-2" aria-labelledby="overview-target-title">
            <Text variant="eyebrow">{copy('Your target role', 'Vị trí mục tiêu')}</Text>
            <Heading level={2} size="section" id="overview-target-title" className="break-words">{selected?.role.name ?? copy('No target selected', 'Chưa chọn mục tiêu')}</Heading>
            <div className="flex flex-wrap items-center gap-2"><Text variant="body-sm">{level?.name ?? (selected ? unknown : copy('Choose a role and level in Upskilling.', 'Chọn vị trí và cấp độ tại Upskilling.'))}</Text>{state && <Badge variant={state === 'APPROVED' || state === 'COMPLETED' ? 'success' : 'warning'}>{state === 'COMPLETED' ? copy('Completed', 'Đã hoàn thành') : t('initialPathway.state.' + state)}</Badge>}</div>
          </section>
          <section className="space-y-3" aria-label={copy('Pathway progress', 'Tiến độ lộ trình')}>
            {pathway && required.length > 0 ? <><div className="overview-v4-progress-count"><strong>{met}</strong><Text as="span" variant="body-sm">/ {required.length} {copy('required steps met', 'bước bắt buộc đã đạt')}</Text></div><Progress value={met} max={required.length} variant="success" role="progressbar" aria-label={copy('Required pathway steps met', 'Bước lộ trình bắt buộc đã đạt')} aria-valuenow={met} aria-valuemin={0} aria-valuemax={required.length} /></> : <Text variant="body-sm">{pathway ? copy('No mandatory learning steps recorded.', 'Chưa ghi nhận bước học bắt buộc.') : copy('No pathway yet', 'Chưa có lộ trình')}</Text>}
          </section>
          <section className="overview-v4-assignment" aria-labelledby="overview-current-role">
            <Text variant="caption" id="overview-current-role" className="flex items-center gap-2"><Briefcase size={15} aria-hidden="true" />{copy('Current role', 'Vị trí hiện tại')}</Text>
            {assignment.isFetching && !assignment.data ? <PageLoader size="sm" label={copy('Loading current role…', 'Đang tải vị trí hiện tại…')} /> : assignment.isError ? <><Text variant="body-sm">{copy('Your current role could not be loaded.', 'Chưa tải được vị trí hiện tại.')}</Text><Button variant="outline" size="sm" disabled={assignment.isFetching} onClick={() => void assignment.refetch()}>{copy('Retry', 'Thử lại')}</Button></> : <Text className="break-words font-semibold">{assigned ? [assigned.roleName, assigned.levelName].filter(Boolean).join(' · ') : copy('No role assigned', 'Chưa được giao vị trí')}</Text>}
            {timing?.deadlineAt && <Text variant="caption" className="flex flex-wrap items-center gap-2"><Calendar size={15} aria-hidden="true" />{copy('Deadline', 'Hạn hoàn thành')}: {new Date(timing.deadlineAt).toLocaleDateString(vi ? 'vi-VN' : 'en-GB', { timeZone: 'UTC' })}{timing.state === 'OVERDUE' && <Badge variant="warning">{copy('Overdue', 'Quá hạn')}</Badge>}</Text>}
          </section>
        </Card>
      </div>}
      {dataReady && <section className="space-y-3" aria-labelledby="overview-remaining-title">
        <div className="flex flex-wrap items-center justify-between gap-2"><Heading level={2} size="subsection" id="overview-remaining-title">{copy('Remaining in your pathway', 'Phần còn lại trong lộ trình')}</Heading><Link className={buttonVariants({ variant: 'link', size: 'sm' })} to={employeePathwayPath}>{copy('View full pathway', 'Xem toàn bộ lộ trình')}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <Card>{remaining.length ? <ul className="divide-y divide-border">{remaining.map(skill => {
          const first = skill.pairs.find(pair => pair.step && !pair.step.learningLocked) ?? skill.pairs[0]
          return <li key={skill.id}><Link className="overview-v4-skill-row" to={overviewRequirementPath(first.step)}><span className="flex min-w-0 items-center gap-3"><Target size={19} className="shrink-0 text-primary" aria-hidden="true" /><strong className="break-words">{skill.name}</strong></span><span className="text-body-sm text-muted-foreground">{skill.pairs.length} {copy('to complete', 'yêu cầu cần hoàn thành')}</span><span className="flex items-center gap-2 text-body-sm font-medium text-primary">{copy('View requirement', 'Xem yêu cầu')}<ArrowRight size={16} aria-hidden="true" /></span></Link></li>
        })}</ul> : <Text role="status" variant="body-sm" className="p-5">{!selected ? copy('Select a target role to see its requirements.', 'Chọn vị trí mục tiêu để xem yêu cầu.') : !pathway ? copy('Your pathway has not been created yet.', 'Lộ trình chưa được tạo.') : copy('No remaining learning requirements. Review the current pathway for its completion status.', 'Không còn yêu cầu học tập cần hoàn thành. Xem trạng thái hoàn tất tại lộ trình hiện tại.')}</Text>}</Card>
      </section>}
      <div className="overview-v4-links">
        <Card className="overview-v4-option"><div><Heading level={2} size="subsection" className="flex items-center gap-2"><Target size={20} className="text-primary" aria-hidden="true" />{t('nav.upskilling')}</Heading><Text variant="body-sm">{copy('Explore skills beyond your current plan.', 'Khám phá kỹ năng ngoài kế hoạch hiện tại.')}</Text></div><Link className={buttonVariants({ variant: 'outline' })} to="/employee/upskilling?tab=skills">{copy('Explore skills', 'Khám phá kỹ năng')}</Link></Card>
        <Card className="overview-v4-option"><div><Heading level={2} size="subsection" className="flex items-center gap-2"><Award className="text-primary" size={20} aria-hidden="true" />{t('nav.mySkills')}</Heading><Text variant="body-sm">{copy('Review your achieved skills and assessment evidence.', 'Xem kỹ năng đã đạt và minh chứng đánh giá.')}</Text></div><Link className={buttonVariants({ variant: 'outline' })} to="/employee/my-skills">{copy('View achievements', 'Xem thành tựu')}</Link></Card>
      </div>
    </div>}
  </div>
}

export const LearnerOverviewPage = EmployeeOverviewPage
