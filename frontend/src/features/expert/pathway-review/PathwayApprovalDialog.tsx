import { Award, BookOpen, CheckCircle2, Clock3, Compass, Layers3, Target, User } from 'lucide-react'
import type { RuleReviewDetail } from '../../../shared/api/requirementPathway'
import { EmployeeRequirementGraph } from '../../employee/components/EmployeeRequirementGraph'
import { orderByDependencies } from '../../employee/components/requirementOrder'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card } from '../../../shared/components/ui/Card'
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import './PathwayApprovalDialog.css'

export function PathwayApprovalDialog({ detail, blocked, busy, onClose, onApprove }: {
  detail: RuleReviewDetail; blocked: boolean; busy: boolean; onClose: () => void; onApprove: () => void
}) {
  const { t, language } = useTranslation(), vi = language === 'vi'
  const required = orderByDependencies(detail.plan.steps.filter(step => step.kind === 'REQUIRED' && step.state !== 'BYPASSED'), detail.plan.dependencies)
  const parallel = detail.plan.steps.filter(step => step.kind === 'PARALLEL_SUPPLEMENT' && step.state !== 'BYPASSED')
  const steps = [...required, ...parallel]
  const moduleCount = new Set(steps.flatMap(step => step.options.map(option => JSON.stringify([option.moduleId, option.moduleRevision])))).size
  const certificateCount = new Set(steps.flatMap(step => step.certificate ? [JSON.stringify([step.certificate.id, step.certificate.version])] : [])).size
  const title = vi ? 'Duyệt lộ trình' : 'Approve pathway'
  const duration = detail.duration
  const months = duration && ['ESTIMATED', 'STARTED'].includes(duration.state) && duration.durationMonths && duration.durationMonths > 0 ? duration.durationMonths : null
  const durationLabel = months ? months + ' ' + (vi ? 'tháng' : months === 1 ? 'month' : 'months')
    : duration?.state === 'LEGACY_UNTIMED' ? vi ? 'Không có thời hạn' : 'No deadline'
    : vi ? 'Chưa có thời lượng' : 'Duration unavailable'
  const durationNote = months ? duration?.state === 'STARTED' ? vi ? 'Giữ thời lượng đã chốt khi duyệt lần đầu.' : 'Keeps the original approved duration.'
    : vi ? 'Bắt đầu khi được duyệt.' : 'Starts on approval.'
    : duration?.state === 'LEGACY_UNTIMED' ? vi ? 'Lộ trình cũ chưa có thời hạn được ghi nhận.' : 'No deadline was recorded for this earlier approval.'
    : vi ? 'Chưa xác định được thời lượng từ cấu hình vị trí và cấp độ hiện tại.' : 'Duration could not be resolved from the current Role and level configuration.'

  return <Dialog open size="wide" className="pathway-approval-dialog bg-background" onOpenChange={open => { if (!open && !blocked) onClose() }} ariaLabel={title} closeLabel={vi ? 'Đóng hộp thoại' : 'Close dialog'}>
    <DialogHeader className="mb-4 border-b border-border pb-4">
      <DialogTitle className="gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><Compass className="size-5" aria-hidden="true" /></span>
        {title}
      </DialogTitle>
      <DialogDescription className="text-[length:var(--text-body-sm)] sm:pl-13">{vi ? 'Xem lại lộ trình và thông tin bên dưới trước khi xác nhận.' : 'Review the pathway and approval details before confirming.'}</DialogDescription>
    </DialogHeader>

    <DialogBody className="pathway-approval-body">
      <div className="pathway-approval-grid">
        <aside className="pathway-approval-summary min-w-0" aria-label={vi ? 'Thông tin duyệt' : 'Approval details'}>
          <Card className="pathway-approval-summary-card overflow-hidden border-primary/25 shadow-sm">
            <div className="flex items-center gap-2 border-b border-primary/20 bg-secondary px-4 py-3"><Compass className="size-4 shrink-0 text-primary" aria-hidden="true" /><Heading level={3} size="card">{vi ? 'Thông tin duyệt' : 'Approval details'}</Heading></div>
            <div className="pathway-approval-summary-content">
              <div className="flex items-start gap-3"><User className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0"><Text variant="caption">{t('initialPathway.reviewUi.employee')}</Text><Text className="break-words font-semibold">{detail.status.learnerName}</Text></div></div>
              <div className="pathway-approval-target flex items-start gap-3 border-t border-border pt-3"><Target className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0"><Text variant="caption">{t('initialPathway.targetRole')}</Text><Heading level={4} size="card" className="mt-1 break-words">{detail.status.roleName}</Heading><Badge variant="secondary" className="mt-1.5 max-w-full whitespace-normal">{detail.status.levelName}</Badge></div></div>
              <dl className="pathway-approval-counts grid grid-cols-3 gap-2 border-t border-border pt-3">
                {[
                  { label: vi ? 'Bước' : 'Steps', count: steps.length, icon: Layers3 },
                  { label: vi ? 'Module' : 'Modules', count: moduleCount, icon: BookOpen },
                  { label: vi ? 'Chứng chỉ' : 'Certificates', count: certificateCount, icon: Award },
                ].map(({ label, count, icon: Icon }) => <div key={label} className="min-w-0 rounded-lg bg-background px-2 py-2.5">
                  <dt className="whitespace-nowrap text-[length:var(--text-eyebrow)] text-muted-foreground">{label}</dt>
                  <dd className="mt-1 flex items-center gap-1.5 text-[length:var(--text-subsection)] font-semibold leading-tight tabular-nums text-primary"><Icon className="size-3.5 shrink-0" aria-hidden="true" />{count}</dd>
                </div>)}
              </dl>
              <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-secondary/50 p-3">
                <Clock3 className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0"><Text variant="caption">{vi ? 'Thời lượng học' : 'Learning duration'}</Text><Heading level={4} size="subsection" className="mt-0.5 break-words">{durationLabel}</Heading><Text variant="caption" className="mt-1">{durationNote}</Text></div>
              </div>
            </div>
          </Card>
        </aside>
        <section className="pathway-approval-pathway" aria-label={vi ? 'Xem trước lộ trình' : 'Pathway preview'}>
          {steps.length > 0 ? <EmployeeRequirementGraph mode="review" preview pathway={{ roleName: detail.status.roleName, levelName: detail.status.levelName, archived: detail.archived }} steps={steps} />
            : <Card className="border-dashed bg-background p-6"><Text variant="body-sm">{vi ? 'Không có nội dung học tập cần duyệt.' : 'No learning requirements to approve.'}</Text></Card>}
        </section>
      </div>
    </DialogBody>

    <DialogFooter>
      <Button variant="outline" disabled={blocked} onClick={onClose}>{t('initialPathway.cancel')}</Button>
      <Button disabled={blocked} isLoading={busy} leftIcon={<CheckCircle2 className="size-4" aria-hidden="true" />} onClick={onApprove}>{t('moduleReview.approve')}</Button>
    </DialogFooter>
  </Dialog>
}
