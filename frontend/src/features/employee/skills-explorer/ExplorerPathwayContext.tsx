import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { RulePathway, RuleStep } from '../../../shared/api/requirementPathway'
import { Badge } from '../../../shared/components/ui/Badge'
import { buttonVariants } from '../../../shared/components/ui/Button'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { CertificateAssessmentEntry } from '../baseline-assessment/CertificateAssessmentEntry'
import { RequirementLockNotice } from '../components/RequirementLockNotice'
import { certificateReviewLabel } from '../components/certificateLearningStatus'
import { overviewRequirementPath } from '../overview/overviewNavigation'

export function ExplorerPathwayContext({ pathway, step, disabled, onLockChange, achieved = false }: {
  pathway: RulePathway; step: RuleStep; disabled: boolean; achieved?: boolean; onLockChange: (value: boolean) => void
}) {
  const { language, t } = useTranslation(), vi = language === 'vi'
  const label = certificateReviewLabel(step, language)
  const prerequisites = pathway.dependencies.filter(edge => edge.dependentStepId === step.id)
    .flatMap(edge => pathway.steps.filter(item => item.id === edge.prerequisiteStepId && !['FULFILLED', 'ASSESSED_SATISFIED', 'BYPASSED'].includes(item.state)))
  return <section className="space-y-3 rounded-lg border border-primary/20 bg-secondary/30 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><Heading level={3} size="card">{vi ? 'Có trong lộ trình hiện tại' : 'In your current pathway'}</Heading>
      <Link to={overviewRequirementPath(step)} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={event => { if (disabled) event.preventDefault() }}
        className={buttonVariants({ variant: 'outline', size: 'sm', className: disabled ? 'pointer-events-none opacity-50' : '' })}>{vi ? 'Xem trong Pathway' : 'View in Pathway'}<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>
    {achieved ? (step.learningLocked || step.assessmentLocked) && <div role="status" className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
      <Text variant="body-sm" className="font-semibold text-foreground">{vi ? 'Điều kiện cho lượt đánh giá mới' : 'Conditions for a new assessment'}</Text>
      <Text variant="body-sm">{vi ? 'Thành tựu đã đạt vẫn được giữ. Điều kiện dưới đây chỉ áp dụng khi mở lượt đánh giá mới; nội dung đã học và kết quả cũ vẫn xem được.' : 'Your recorded achievement is retained. These conditions apply to a new assessment; completed content and past results remain available.'}</Text>
      {prerequisites.length > 0 && <ul className="list-disc space-y-1 pl-5 text-body-sm">{prerequisites.map(item => <li key={item.id}>{item.requirement.skillName} · {t('knowledgeLevel.' + item.requirement.knowledgeLevel)}</li>)}</ul>}
    </div> : <RequirementLockNotice pathway={pathway} step={step} />}
    {step.certificate && <div className="space-y-3">
      <Heading level={4} size="card">{step.certificate.name}</Heading>
      {label && <Badge variant={step.certificateProgress?.status === 'APPROVED' ? 'success' : step.certificateProgress?.status === 'REJECTED' ? 'destructive' : 'warning'}>{label}</Badge>}
      <Text variant="body-sm">{achieved ? (vi ? 'Kết quả đạt đã được ghi nhận; có thể xem lại lịch sử đánh giá từ chứng chỉ này.' : 'Achievement is already recorded; assessment history for this certificate remains available.') : vi ? 'Duyệt chứng chỉ chưa đồng nghĩa đã đạt kỹ năng. Tiếp tục với Skill Assessment theo đúng yêu cầu của lộ trình.' : 'Certificate approval alone does not award achievement. Continue with the Skill Assessment for this exact pathway requirement.'}</Text>
      {step.certificateProgress?.status === 'APPROVED' && <CertificateAssessmentEntry pathway={pathway} step={step} submissionId={step.certificateProgress.submissionId} disabled={disabled} onLockChange={onLockChange} />}
    </div>}
  </section>
}
