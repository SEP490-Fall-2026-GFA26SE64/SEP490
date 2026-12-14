import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react'
import { useCallback, useState } from 'react'
import type { RulePathway } from '../../../shared/api/requirementPathway'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { buttonVariants } from '../../../shared/components/ui/Button'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { CertificateAssessmentEntry } from '../baseline-assessment/CertificateAssessmentEntry'
import { AssessmentStatus, SkillAssessmentEntry } from '../baseline-assessment/SkillAssessmentEntry'
import { usePathwayAssessmentStates } from '../baseline-assessment/usePathwayAssessmentStates'
import { certificateReviewLabel, requirementResolved } from '../components/certificateLearningStatus'
import { orderByDependencies } from '../components/requirementOrder'
import { employeePathwayPath, overviewRequirementPath } from './overviewNavigation'
import { OverviewLessonProgress } from './OverviewLessonProgress'
import { useOverviewLessonProgress } from './useOverviewLessonProgress'

/** Compose existing learning/assessment entries without introducing another attempt lifecycle. */
export function OverviewNextAction({ pathway: latestPathway }: { pathway: RulePathway }) {
  const { language, t } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  const [held, setHeld] = useState<{ pathway: RulePathway; stepId: string; moduleId?: string; moduleRevision?: number } | null>(null)
  const pathway = held?.pathway ?? latestPathway
  const assessmentState = usePathwayAssessmentStates(pathway, pathway.reviewStatus !== 'APPROVED')
  const remaining = orderByDependencies(pathway.steps.filter(step => !requirementResolved(step)), pathway.dependencies)
  const ready = remaining.filter(step => !step.learningLocked && step.state !== 'NEEDS_EXPERT_ACTION')
  const assessable = ready.filter(step => !(step.assessmentLocked ?? step.learningLocked))
  const step = (held ? pathway.steps.find(item => item.id === held.stepId) : undefined)
    ?? assessable.find(item => assessmentState(item) === 'inProgress')
    ?? ready.find(item => item.options.some(option => option.startedAt && !option.completedAt))
    ?? assessable.find(item => item.options.some(option => option.completedAt) || item.certificateProgress?.status === 'APPROVED')
    ?? ready.find(item => (item.requirement.provision === 'MODULE_ONLY' && item.options.length > 0) || (item.requirement.provision === 'CERTIFICATE_ONLY' && item.certificate && item.certificateProgress?.status !== 'PENDING'))
    ?? remaining[0]
  const option = (held ? step?.options.find(item => item.moduleId === held.moduleId && item.moduleRevision === held.moduleRevision) : undefined)
    ?? step?.options.find(item => assessmentState(step, item) === 'inProgress')
    ?? step?.options.find(item => item.startedAt && !item.completedAt)
    ?? step?.options.find(item => item.completedAt) ?? step?.options[0]
  const active = pathway.reviewStatus === 'APPROVED' && !pathway.archived && pathway.timing?.state !== 'COMPLETED'
  const lessonProgress = useOverviewLessonProgress(active && step?.requirement.provision === 'MODULE_ONLY' ? option : undefined)
  const learningStarted = !lessonProgress.isError && lessonProgress.data ? lessonProgress.data.started : Boolean(option?.startedAt)
  const state = step ? assessmentState(step, option) : null
  const certificateLabel = step ? certificateReviewLabel(step, language) : null
  const locked = Boolean(step?.learningLocked || step?.state === 'NEEDS_EXPERT_ACTION')
  const status = pathway.reviewStatus === 'APPROVED' ? pathway.generationStatus : pathway.reviewStatus === 'REJECTED' ? 'REJECTED'
    : pathway.reviewStatus === 'AWAITING_EXPERT_REVIEW' ? 'AWAITING_EXPERT_REVIEW' : pathway.generationStatus
  const holdAction = useCallback((locked: boolean) => {
    setHeld(previous => locked && step ? previous ?? { pathway, stepId: step.id, moduleId: option?.moduleId, moduleRevision: option?.moduleRevision } : null)
  }, [pathway, step, option, setHeld])
  return <section className="overview-v4-next" aria-labelledby="overview-next-title">
    <Text variant="eyebrow">{copy('Your next step', 'Việc nên làm tiếp')}</Text>
    {pathway.timing?.state === 'COMPLETED' ? <>
      <div className="flex size-12 items-center justify-center rounded-2xl border border-success/20 bg-success/10 text-success"><CheckCircle2 size={26} aria-hidden="true" /></div>
      <Heading level={2} size="section" id="overview-next-title">{copy('Pathway completed', 'Đã hoàn thành lộ trình')}</Heading>
      <Text variant="body-sm">{copy('You have completed this learning journey. Keep growing with a new role or discover a skill beyond your current plan.', 'Bạn đã hoàn thành hành trình này. Tiếp tục phát triển với vị trí mục tiêu mới hoặc khám phá kỹ năng ngoài kế hoạch hiện tại.')}</Text>
      <div className="w-full space-y-2 rounded-xl border border-primary/20 bg-secondary/40 p-4">
        <Heading level={3} size="card" className="flex items-center gap-2"><Compass size={18} className="text-primary" aria-hidden="true" />{copy('Find your next step', 'Khám phá bước tiếp theo')}</Heading>
        <Text variant="body-sm">{copy('Explore Roles to choose your next goal, or browse Skills to focus on something new.', 'Khám phá Vị trí để chọn mục tiêu tiếp theo, hoặc tìm Kỹ năng mới mà bạn muốn phát triển.')}</Text>
        <div className="flex flex-wrap gap-2 pt-1"><Link className={buttonVariants({ variant: 'primary', size: 'sm' })} to="/employee/upskilling?tab=roles">{copy('Explore roles', 'Khám phá vị trí')}</Link><Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/employee/upskilling?tab=skills">{copy('Explore skills', 'Khám phá kỹ năng')}</Link></div>
      </div>
      <Link className={buttonVariants({ variant: 'link', size: 'sm' })} to={employeePathwayPath}>{copy('Review completed pathway', 'Xem lại lộ trình đã hoàn thành')}</Link>
    </> : !active || !step ? <>
      <Heading level={2} size="section" id="overview-next-title">{pathway.timing?.state === 'COMPLETED' ? copy('Pathway completed', 'Đã hoàn thành lộ trình') : !active ? t('initialPathway.state.' + status, copy('Review your pathway status', 'Xem trạng thái lộ trình')) : copy('Review your pathway progress', 'Xem tiến độ lộ trình')}</Heading>
      <Text variant="body-sm">{active ? copy('Review the recorded outcomes and any remaining pathway updates.', 'Xem kết quả đã ghi nhận và các cập nhật còn lại của lộ trình.') : copy('Open your pathway to see its current status and available actions.', 'Mở lộ trình để xem trạng thái và hành động hiện có.')}</Text>
      <Link className={buttonVariants({ variant: 'primary' })} to={employeePathwayPath}>{copy('View pathway', 'Xem lộ trình')}<ArrowRight size={16} aria-hidden="true" /></Link>
    </> : <>
      <Heading level={2} size="section" id="overview-next-title" className="break-words">{option?.title ?? step.certificate?.name ?? step.requirement.skillName}</Heading>
      <Text variant="body-sm">{step.requirement.skillName} · {t('knowledgeLevel.' + step.requirement.knowledgeLevel)}</Text>
      {(certificateLabel || state && state !== 'loading') && <div className="flex flex-wrap gap-2">{certificateLabel && <Badge variant={step.certificateProgress?.status === 'APPROVED' ? 'success' : step.certificateProgress?.status === 'REJECTED' ? 'destructive' : 'warning'}>{certificateLabel}</Badge>}{state && state !== 'loading' && <AssessmentStatus state={state} />}</div>}
      {step.requirement.provision === 'MODULE_ONLY' && option && <OverviewLessonProgress progress={lessonProgress} />}
      {locked ? <Text role="status" variant="body-sm">{copy('This requirement is waiting for prerequisites or Expert action. Check the pathway for details.', 'Yêu cầu đang chờ tiên quyết hoặc chuyên gia xử lý. Xem chi tiết tại lộ trình.')}</Text>
        : state === 'loading' ? <PageLoader size="sm" label={copy('Loading assessment status…', 'Đang tải trạng thái đánh giá…')} />
        : step.requirement.provision === 'CERTIFICATE_ONLY' && step.certificateProgress?.status === 'APPROVED' ? <CertificateAssessmentEntry key={pathway.requestId + ':' + step.id + ':' + step.certificateProgress.submissionId} pathway={pathway} step={step} submissionId={step.certificateProgress.submissionId} onLockChange={holdAction} />
        : step.requirement.provision === 'MODULE_ONLY' && option?.completedAt ? <SkillAssessmentEntry key={pathway.requestId + ':' + step.id + ':' + option.moduleId + ':' + option.moduleRevision} pathway={pathway} step={step} option={option} onLockChange={holdAction} />
        : step.requirement.provision === 'MODULE_ONLY' && option ? <Link className={buttonVariants({ variant: 'primary' })} to={'/employee/modules/' + encodeURIComponent(option.moduleId)}>{learningStarted ? copy('Continue', 'Tiếp tục') : copy('Start', 'Bắt đầu')}<ArrowRight size={16} aria-hidden="true" /></Link>
        : <Text role="status" variant="body-sm">{step.certificateProgress?.status === 'PENDING' ? copy('Your certificate is awaiting Expert review.', 'Chứng chỉ đang chờ chuyên gia duyệt.') : copy('Open your pathway to review the learning requirement and available actions.', 'Mở lộ trình để xem yêu cầu học tập và các hành động hiện có.')}</Text>}
      <Link aria-disabled={held ? true : undefined} tabIndex={held ? -1 : undefined} onClick={event => { if (held) event.preventDefault() }} className={buttonVariants({ variant: locked || !option && step.certificateProgress?.status !== 'APPROVED' ? 'primary' : 'link', className: 'self-start whitespace-normal' + (held ? ' pointer-events-none opacity-50' : '') })} to={overviewRequirementPath(step, option)}>{copy('View in pathway', 'Xem trong lộ trình')}<ArrowRight size={16} aria-hidden="true" /></Link>
    </>}
  </section>
}
