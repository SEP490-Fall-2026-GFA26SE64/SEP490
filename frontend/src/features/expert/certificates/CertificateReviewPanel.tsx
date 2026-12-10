import { useToast } from '../../../shared/hooks/useToast'
import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, CheckCircle2, ExternalLink, Eye, RefreshCw, XCircle } from 'lucide-react'
import { CertificateEvidencePreview } from '../../../shared/components/CertificateEvidencePreview'
import { prepareCertificateDecision, readCertificateReview, readCertificateReviewQueue, sendCertificateSubmission } from '../../../shared/api/certificates'
import { PathwayError, type PendingPathwayCommand } from '../../../shared/api/initialPathway'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { InitialPathwayFeedback } from '../../../shared/components/InitialPathwayFeedback'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/components/ui/Card'
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { ManagementDialog as Dialog, ManagementSection, ManagementTable, CursorPagination } from '../../../shared/components/ui/ManagementUi'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { FormField } from '../../../shared/components/ui/FormField'
import { EmptyState } from '../../../shared/components/ui/EmptyState'
import { LoadingCard } from '../../../shared/components/ui/LoadingCard'

export function CertificateReviewPanel({ scope }: { scope: string }) {
  const { t, language } = useTranslation(), vi = language === 'vi', tr = (key: string) => t('certificates.' + key)
  const [offset, setOffset] = useState(0), [selected, setSelected] = useState<string | null>(null)
  const [status, setStatus] = useState<'PENDING' | 'REVIEWED'>('PENDING')
  const queue = useQuery({ queryKey: ['certificates', scope, 'reviewQueue', status, offset], queryFn: ({ signal }) => readCertificateReviewQueue(offset, signal, status), retry: false, gcTime: 0 })
  return <Card className="overflow-hidden"><CardHeader>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1"><CardTitle className="flex items-center gap-2"><Award className="size-4 text-primary" />{tr('reviewQueue')}</CardTitle><CardDescription>{tr('reviewHelp')}</CardDescription></div>
      <div className="flex items-center gap-2"><div className="w-48"><Combobox size="sm" value={status} clearable={false} aria-label={vi ? 'Trạng thái duyệt' : 'Review status'} options={[{ value: 'PENDING', label: vi ? 'Chờ duyệt' : 'Pending review' }, { value: 'REVIEWED', label: vi ? 'Lịch sử duyệt' : 'Review history' }]} onChange={value => { setStatus(value as 'PENDING' | 'REVIEWED'); setOffset(0) }} /></div><Button variant="outline" size="icon" className="size-8" title={t('initialPathway.refresh')} aria-label={t('initialPathway.refresh')} disabled={queue.isFetching} onClick={() => void queue.refetch()}><RefreshCw size={14} /></Button></div>
    </div>
  </CardHeader><CardContent className="space-y-4 p-0">
      {queue.isPending && <LoadingCard label={t('initialPathway.loading')} />}{queue.error && <div className="px-4"><InitialPathwayFeedback error={queue.error} onRetry={() => void queue.refetch()} /></div>}
      {queue.data && <>
        <ManagementTable className="min-w-180"><thead><tr>{[t('initialPathway.reviewUi.employee'), tr('skill'), tr('level'), vi ? 'Trạng thái' : 'Status', status === 'REVIEWED' ? (vi ? 'Ngày xử lý' : 'Reviewed') : (vi ? 'Ngày nộp' : 'Submitted'), t('initialPathway.reviewUi.actions')].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{queue.data.map(item => <tr key={item.id}>
            <th scope="row"><div className="flex items-center gap-2"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs text-primary">{(item.learnerName?.trim() || 'E').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span>{item.learnerName || (vi ? 'Nhân viên' : 'Employee')}</div></th>
            <td><div className="font-medium">{item.requirement.skillName}</div><div className="mt-1 text-xs text-muted-foreground">{item.certificate.name}</div></td>
            <td>{t('knowledgeLevel.' + item.requirement.knowledgeLevel)}</td><td><Badge variant={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'destructive' : 'warning'}>{tr(item.status.toLowerCase())}</Badge></td>
            <td className="text-xs text-muted-foreground">{new Date(item.decision?.decidedAt ?? item.submittedAt).toLocaleString(language)}</td>
            <td><Button size="icon" variant="outline" className="size-8 text-primary" title={t('initialPathway.reviewUi.review')} aria-label={t('initialPathway.reviewUi.review')} onClick={() => setSelected(item.id)}><Eye size={14} /></Button></td>
          </tr>)}</tbody>
        </ManagementTable>
        {queue.data.length === 0 && <EmptyState title={status === 'PENDING' ? tr('noPending') : (vi ? 'Chưa có lịch sử duyệt.' : 'No reviewed submissions yet.')} />}
        <CursorPagination page={offset / 20} count={queue.data.length} busy={queue.isFetching} locale={language} onPage={page => setOffset(page * 20)} />
      </>}
      {selected && <ReviewEvidence key={scope + ':' + selected} id={selected} scope={scope} onClose={() => setSelected(null)} />}
    </CardContent></Card>
}
function ReviewEvidence({ id, scope, onClose }: { id: string; scope: string; onClose: () => void }) {
  const { t, language } = useTranslation(), tr = (key: string) => t('certificates.' + key), client = useQueryClient(), vi = language === 'vi'
  const { toast } = useToast()
  const detail = useQuery({ queryKey: ['certificates', scope, 'review', id], queryFn: ({ signal }) => readCertificateReview(id, signal), retry: false, gcTime: 0 })
  const [reason, setReason] = useState(''), [pending, setPending] = useState<PendingPathwayCommand | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<PathwayError | null>(null), lock = useRef(false)
  const [confirmation, setConfirmation] = useState<'APPROVED' | 'REJECTED' | null>(null)
  async function decide(command: PendingPathwayCommand) {
    if (lock.current) return
    lock.current = true; setPending(command); setBusy(true); setError(null); setConfirmation(null)
    try {
      const accepted = await sendCertificateSubmission(command)
      client.setQueryData(['certificates', scope, 'review', id], accepted); setPending(null); toast({ variant: 'success', duration: 3000, description: accepted.status === 'APPROVED' ? (vi ? 'Đã duyệt minh chứng.' : 'Evidence approved.') : (vi ? 'Đã từ chối minh chứng.' : 'Evidence rejected.') })
      await client.invalidateQueries({ queryKey: ['certificates', scope, 'reviewQueue'] }); await client.invalidateQueries({ queryKey: ['initialPathway', scope] })
    } catch (cause) { const failure = cause instanceof PathwayError ? cause : new PathwayError('NETWORK_ERROR'); setError(failure); if (!failure.ambiguous) { setPending(null); void detail.refetch() } }
    finally { lock.current = false; setBusy(false) }
  }
  const d = detail.data, blocked = busy || Boolean(pending)
  const quickReasons = vi
    ? ['Hình ảnh mờ hoặc khó đọc.', 'Không khớp chứng chỉ yêu cầu.', 'Chứng chỉ đã hết hạn hoặc thiếu thông tin xác thực.']
    : ['Image is blurry or unreadable.', 'Does not match the required certificate.', 'Certificate is expired or missing verification details.']

  return <>
    <Dialog open size="wide" className={d && !d.link ? 'max-w-6xl p-5 sm:p-6' : 'max-w-3xl p-5 sm:p-6'} onOpenChange={open => { if (!open && !blocked) onClose() }} ariaLabel={tr('reviewer')}>
      <DialogHeader className="mb-3 space-y-1"><DialogTitle><Award size={18} className="text-primary" />{tr('reviewer')}</DialogTitle><DialogDescription>{tr('reviewHelp')}</DialogDescription></DialogHeader>
      <DialogBody className="space-y-3 pr-1">
        {detail.isPending && <LoadingCard label={t('initialPathway.loading')} />}
        {(error || detail.error) && <InitialPathwayFeedback error={error ?? detail.error} busy={busy} onRetry={() => { if (pending) void decide(pending); else void detail.refetch() }} />}
        {d && <div className={d.link ? 'grid gap-3.5' : 'grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start'}>
          <section className="min-w-0 space-y-2 lg:sticky lg:top-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Minh chứng đã nộp' : 'Submitted evidence'}</span>
              <Text variant="caption">{vi ? 'Ngày nộp' : 'Submitted'}: {new Date(d.submittedAt).toLocaleString(language)}</Text>
            </div>
            <CertificateEvidencePreview evidence={d} expert scope={scope} height={d.link ? undefined : 'h-[52vh] lg:h-[64vh]'} />
          </section>

          <div className="min-w-0 space-y-3">
            <section className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
                <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Thông tin yêu cầu' : 'Submission details'}</h3>
                <Badge variant={d.status === 'APPROVED' ? 'success' : d.status === 'REJECTED' ? 'destructive' : 'warning'}>{tr(d.status.toLowerCase())}</Badge>
              </div>
              <div className="space-y-3 p-3.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <Text variant="caption">{t('initialPathway.reviewUi.employee')}</Text>
                    <Text variant="body-sm" className="font-semibold text-foreground">{d.learnerName || (vi ? 'Nhân viên' : 'Employee')}</Text>
                  </div>
                  <div>
                    <Text variant="caption">{tr('skill')} · {tr('level')}</Text>
                    <Text variant="body-sm" className="font-semibold text-foreground">{d.requirement.skillName} · {t('knowledgeLevel.' + d.requirement.knowledgeLevel)}</Text>
                  </div>
                </div>
                <div className="space-y-1.5 border-t border-border pt-2.5">
                  <Text variant="caption">{vi ? 'Chứng chỉ yêu cầu' : 'Required certificate'}</Text>
                  <p className="text-body-sm font-semibold leading-snug text-foreground">{d.certificate.name}</p>
                  {d.certificate.description && <details>
                    <summary className="cursor-pointer text-caption font-medium text-primary">{tr('competencyDescription')}</summary>
                    <Text variant="body-sm" className="mt-1 whitespace-pre-wrap break-words">{d.certificate.description}</Text>
                  </details>}
                  <a className="inline-flex items-center gap-1.5 text-caption font-medium text-primary underline underline-offset-4" href={d.certificate.referenceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={13} />{t('rulePathway.certificateReference')}
                  </a>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
                <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{d.decision ? (vi ? 'Kết quả duyệt' : 'Review decision') : (vi ? 'Nhận xét duyệt' : 'Review notes')}</h3>
              </div>
              <div className="space-y-2.5 p-3.5">
                {d.decision ? <>
                  <Text variant="body-sm" className="whitespace-pre-wrap break-words text-foreground">{d.decision.reason || (vi ? 'Không có nhận xét thêm.' : 'No additional notes.')}</Text>
                  <Text variant="caption">{new Date(d.decision.decidedAt).toLocaleString(language)}</Text>
                </> : <>
                  <FormField label={vi ? 'Nhận xét / Lý do (bắt buộc khi từ chối)' : 'Notes / Reason (required to reject)'}>
                    <textarea
                      rows={3}
                      value={reason}
                      maxLength={4000}
                      disabled={blocked}
                      placeholder={vi ? 'Nhập nhận xét hoặc lý do từ chối cho nhân viên...' : 'Add review notes or a rejection reason for the employee...'}
                      onChange={event => setReason(event.target.value)}
                      className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-body-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-1.5">
                    {quickReasons.map(preset => <button key={preset} type="button" disabled={blocked} onClick={() => setReason(preset)}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-caption text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/50 hover:text-foreground disabled:opacity-50 cursor-pointer">
                      + {preset}
                    </button>)}
                  </div>
                </>}
              </div>
            </section>
          </div>
        </div>}
        {pending && <Text role="status">{t('initialPathway.uncertain')}</Text>}
      </DialogBody>
      <DialogFooter className="mt-3 flex-wrap items-center pt-3">
        <Button variant="outline" className="mr-auto" disabled={blocked} onClick={onClose}>{vi ? 'Đóng' : 'Close'}</Button>
        {d?.status === 'PENDING' && <>
          {!reason.trim() && <Text variant="caption" className="text-muted-foreground">{vi ? 'Nhập lý do để bật nút Từ chối.' : 'Enter a reason to reject.'}</Text>}
          <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive" leftIcon={<XCircle size={14} />} disabled={blocked || !reason.trim()} onClick={() => setConfirmation('REJECTED')}>{tr('reject')}</Button>
          <Button leftIcon={<CheckCircle2 size={14} />} disabled={blocked} onClick={() => setConfirmation('APPROVED')}>{tr('approve')}</Button>
        </>}
      </DialogFooter>
    </Dialog>
    <Dialog open={confirmation !== null} onOpenChange={open => { if (!open && !busy) setConfirmation(null) }} ariaLabel={vi ? 'Xác nhận duyệt minh chứng' : 'Confirm evidence decision'}>
      <DialogHeader><DialogTitle><Award size={18} className="text-primary" />{confirmation === 'APPROVED' ? (vi ? 'Duyệt minh chứng?' : 'Approve evidence?') : (vi ? 'Từ chối minh chứng?' : 'Reject evidence?')}</DialogTitle><DialogDescription>{d?.learnerName} · {d?.requirement.skillName}</DialogDescription></DialogHeader>
      <DialogBody><ManagementSection title={tr('reason')}><Text variant="body-sm" className="whitespace-pre-wrap break-words">{reason || (vi ? 'Không có nhận xét thêm.' : 'No additional notes.')}</Text></ManagementSection></DialogBody>
      <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmation(null)}>{t('initialPathway.cancel')}</Button><Button variant={confirmation === 'REJECTED' ? 'destructive' : 'primary'} disabled={busy || !d || !confirmation || confirmation === 'REJECTED' && !reason.trim()} onClick={() => { if (d && confirmation) void decide(prepareCertificateDecision(d, confirmation, reason.trim())) }}>{vi ? 'Xác nhận' : 'Confirm'}</Button></DialogFooter>
    </Dialog>
  </>
}
