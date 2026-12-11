import { AlertCircle, Award, ExternalLink, Eye, FileText, Trash2, UploadCloud } from 'lucide-react'
import { useToast } from '../../../shared/hooks/useToast'
import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { prepareCertificateSubmission, readCertificateHistory, sendCertificateSubmission, uploadCertificate, type CertificateSubmission, type PendingCertificateUpload } from '../../../shared/api/certificates'
import { PathwayError, type PendingPathwayCommand } from '../../../shared/api/initialPathway'
import type { RulePathway, RuleStep } from '../../../shared/api/requirementPathway'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { cn } from '../../../shared/lib/utils'
import { InitialPathwayFeedback } from '../../../shared/components/InitialPathwayFeedback'
import { CertificateEvidencePreview, formatEvidenceSize, LocalFileEvidencePreview } from '../../../shared/components/CertificateEvidencePreview'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { Input } from '../../../shared/components/ui/Input'
import { FormField } from '../../../shared/components/ui/FormField'
import { LoadingCard } from '../../../shared/components/ui/LoadingCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../shared/components/ui/Tabs'

export function CertificateSubmissionDialog({ scope, pathway, step, onClose }: { scope: string; pathway: RulePathway; step: RuleStep; onClose: () => void }) {
  const { toast } = useToast()
  const { t, language } = useTranslation(), vi = language === 'vi', tr = (key: string) => t('certificates.' + key), client = useQueryClient()
  const [snapshot, setSnapshot] = useState({ pathway, step }), expected = { revision: snapshot.pathway.revision ?? 0, contentHash: snapshot.pathway.contentHash ?? '', stepId: snapshot.step.id }
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null)
  const [offset, setOffset] = useState(0), [mode, setMode] = useState('file'), [link, setLink] = useState(''), [file, setFile] = useState<File | null>(null), [assetId, setAssetId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [pendingUpload, setPendingUpload] = useState<PendingCertificateUpload | null>(null), [pendingSubmit, setPendingSubmit] = useState<PendingPathwayCommand | null>(null)
  const [busy, setBusy] = useState(false), [error, setError] = useState<PathwayError | null>(null), [invalid, setInvalid] = useState<string | null>(null), [submitted, setSubmitted] = useState(false), lock = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const history = useQuery({
    queryKey: ['certificates', scope, 'own', pathway.requestId, step.id, offset],
    queryFn: ({ signal }) => readCertificateHistory(pathway.requestId, step.id, offset, signal),
    retry: false,
    gcTime: 0,
    refetchInterval: query => offset === 0 && query.state.data?.[0]?.status === 'PENDING' && !query.state.error ? 5000 : false,
  })
  const latest = offset === 0 ? history.data?.[0] : null
  const blocked = busy || Boolean(pendingUpload || pendingSubmit)
  const canSubmit = offset === 0 && history.isSuccess && !history.isFetching && latest?.status !== 'PENDING' && latest?.status !== 'APPROVED' && !pathway.archived && !step.learningLocked && step.state !== 'FULFILLED' && !submitted
  const latestSubmissionId = latest?.id, latestSubmissionStatus = latest?.status
  useEffect(() => {
    if (offset === 0 && latestSubmissionId && latestSubmissionStatus) {
      void client.invalidateQueries({ queryKey: ['initialPathway', scope] })
    }
  }, [client, scope, offset, latestSubmissionId, latestSubmissionStatus])

  function pickFile(picked: File | null) {
    setInvalid(null)
    if (!picked) { setFile(null); setAssetId(null); return }
    if (picked.size < 1 || picked.size > 10485760 || !/\.(pdf|png|jpe?g)$/i.test(picked.name)) {
      setInvalid('invalidFile')
      setFile(null)
      setAssetId(null)
      return
    }
    setFile(picked)
    setAssetId(null)
    setSelectedPreviewId(null)
  }

  async function submit() {
    if (lock.current || !canSubmit && !pendingUpload && !pendingSubmit) return
    lock.current = true; setBusy(true); setError(null); setInvalid(null)
    try {
      let command = pendingSubmit
      if (!command) {
        let uploaded = assetId, normalizedLink: string | null = null
        if (mode === 'link') {
          try { const url = new URL(link); if (url.protocol !== 'https:' || url.username || url.password || /\s/.test(link) || link.length > 2048) throw Error(); normalizedLink = url.href }
          catch { setInvalid('invalid'); return }
        } else if (!uploaded) {
          if (!file || file.size < 1 || file.size > 10485760 || !/\.(pdf|png|jpe?g)$/i.test(file.name)) { setInvalid('invalidFile'); return }
          let upload = pendingUpload
          if (!upload) {
            const bytes = await file.arrayBuffer(), digest = await crypto.subtle.digest('SHA-256', bytes), sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
            upload = { requestId: pathway.requestId, expected, file, sha256, key: crypto.randomUUID() }; setPendingUpload(upload)
          }
          const accepted = await uploadCertificate(upload); uploaded = accepted.assetId; setAssetId(uploaded); setPendingUpload(null)
        }
        command = prepareCertificateSubmission(pathway.requestId, expected, normalizedLink, mode === 'file' ? uploaded : null, latest?.status === 'REJECTED' ? latest.id : null)
        setPendingSubmit(command)
      }
      const accepted = await sendCertificateSubmission(command)
      setPendingSubmit(null); setSubmitted(true); setFile(null); toast({ variant: 'success', description: tr('submitted'), duration: 2500 })
      client.setQueryData(['certificates', scope, 'own', pathway.requestId, step.id, 0], [accepted, ...(history.data ?? []).filter(item => item.id !== accepted.id)].slice(0, 20))
      await client.invalidateQueries({ queryKey: ['initialPathway', scope] })
    } catch (cause) {
      const failure = cause instanceof PathwayError ? cause : new PathwayError('NETWORK_ERROR'); setError(failure)
      if (!failure.ambiguous) { setPendingUpload(null); setPendingSubmit(null); void history.refetch() }
    } finally { lock.current = false; setBusy(false) }
  }

  // Decide what to show in the left inline preview pane:
  // 1) Locally selected file before submitting, OR
  // 2) Explicitly selected history item, OR
  // 3) Automatically show the latest submitted file when awaiting review or approved.
  const explicitHistoryPreview: CertificateSubmission | null = selectedPreviewId ? (history.data?.find(item => item.id === selectedPreviewId) ?? null) : null
  const autoLatestPreview: CertificateSubmission | null = !canSubmit && latest && !latest.link ? latest : null
  const activeHistoryPreview = explicitHistoryPreview ?? autoLatestPreview
  const showLocalPreview = Boolean(canSubmit && mode === 'file' && file)
  const hasPreviewPane = showLocalPreview || Boolean(activeHistoryPreview)

  return <Dialog open size={hasPreviewPane ? 'wide' : 'default'} className={hasPreviewPane ? 'max-w-6xl p-5 sm:p-6' : 'max-w-2xl p-5 sm:p-6'} onOpenChange={open => { if (!open && !blocked) onClose() }} ariaLabel={tr('submit')}>
    <DialogHeader className="mb-3 space-y-1">
      <DialogTitle><Award className="size-5 shrink-0 text-primary" />{vi ? 'Nộp chứng chỉ' : 'Certificate submission'}</DialogTitle>
      <DialogDescription>{vi ? 'Nộp minh chứng, xem trước trực tiếp và theo dõi kết quả duyệt.' : 'Submit evidence, preview it right here, and track review status.'}</DialogDescription>
    </DialogHeader>

    <DialogBody className={hasPreviewPane ? 'grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start' : 'space-y-4'}>
      {hasPreviewPane && <section className="min-w-0 space-y-2 lg:sticky lg:top-0">
        {showLocalPreview && file ? <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Xem trước tệp đã chọn' : 'Selected file preview'}</span>
            <Badge variant="secondary">{vi ? 'Chưa nộp' : 'Not submitted yet'}</Badge>
          </div>
          <LocalFileEvidencePreview file={file} height="h-[52vh] lg:h-[60vh]" />
        </> : activeHistoryPreview ? <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Minh chứng đã nộp' : 'Submitted evidence'}</span>
            <Badge variant={activeHistoryPreview.status === 'APPROVED' ? 'success' : activeHistoryPreview.status === 'REJECTED' ? 'destructive' : 'warning'}>{tr(activeHistoryPreview.status.toLowerCase())}</Badge>
          </div>
          <CertificateEvidencePreview evidence={activeHistoryPreview} expert={false} scope={scope} height="h-[52vh] lg:h-[60vh]" />
          <Text variant="caption">{vi ? 'Ngày nộp' : 'Submitted'}: {new Date(activeHistoryPreview.submittedAt).toLocaleString(language)}</Text>
        </> : null}
      </section>}

      <div className="min-w-0 space-y-3.5">
        <section className="overflow-hidden rounded-lg border border-primary/20 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
            <span className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Chứng chỉ yêu cầu' : 'Required certificate'}</span>
            {latest && <Badge variant={latest.status === 'APPROVED' ? 'success' : latest.status === 'REJECTED' ? 'destructive' : 'warning'}>{tr(latest.status.toLowerCase())}</Badge>}
          </div>
          <div className="space-y-2 p-3.5">
            <p className="text-base font-semibold leading-snug text-foreground">{snapshot.step.certificate?.name}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Text as="span" variant="caption" className="font-medium text-foreground">{snapshot.step.requirement.skillName}</Text>
              <Badge variant="outline">{t('knowledgeLevel.' + snapshot.step.requirement.knowledgeLevel)}</Badge>
            </div>
            {snapshot.step.certificate?.description && <details className="pt-1">
              <summary className="cursor-pointer text-caption font-medium text-primary">{tr('competencyDescription')}</summary>
              <Text variant="body-sm" className="mt-1.5 whitespace-pre-wrap break-words">{snapshot.step.certificate.description}</Text>
            </details>}
            {snapshot.step.certificate && <a href={snapshot.step.certificate.referenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-caption font-medium text-primary underline underline-offset-4"><ExternalLink className="size-3.5" />{t('rulePathway.certificateReference')}</a>}
          </div>
        </section>

        {latest?.status === 'PENDING' && <div role="status" className="rounded-lg border border-warning/35 bg-warning/10 p-3">
          <p className="text-body-sm font-semibold text-foreground">{vi ? 'Đang chờ Expert duyệt' : 'Awaiting Expert review'}</p>
          <Text variant="caption">{vi ? 'Đã nhận minh chứng. Bạn không cần nộp lại trong khi chờ duyệt.' : 'Your evidence has been received. No resubmission is needed while review is pending.'}</Text>
        </div>}

        {canSubmit && latest?.status === 'REJECTED' && latest.decision && <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="space-y-0.5">
            <p className="text-body-sm font-semibold text-destructive">{vi ? 'Lần nộp trước đã bị từ chối' : 'Previous submission was rejected'}</p>
            <Text variant="body-sm" className="whitespace-pre-wrap break-words text-foreground">{latest.decision.reason}</Text>
          </div>
        </div>}

        {history.isPending && <LoadingCard label={t('initialPathway.loading')} />}
        {(error || history.error) && <InitialPathwayFeedback error={error ?? history.error} busy={busy} onRetry={() => { if (pendingUpload || pendingSubmit) void submit(); else void history.refetch() }} />}
        {error && ['STALE_PATHWAY_REVISION', 'CERTIFICATE_PROVISION_CHANGED'].includes(error.code) && !blocked && <Button variant="outline" onClick={() => { setSnapshot({ pathway, step }); setError(null); setInvalid(null) }}>{t('initialPathway.refresh')}</Button>}

        {canSubmit && <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
            <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{vi ? 'Minh chứng của bạn' : 'Your evidence'}</h3>
          </div>
          <div className="space-y-3 p-3.5">
            <Tabs value={mode} onValueChange={value => { if (!blocked) { setMode(value); setLink(''); setFile(null); setAssetId(null); setInvalid(null) } }}>
              <TabsList className="w-full"><TabsTrigger className="flex-1" value="file" disabled={blocked}>{tr('file')}</TabsTrigger><TabsTrigger className="flex-1" value="link" disabled={blocked}>{tr('link')}</TabsTrigger></TabsList>
              <TabsContent value="file" className="space-y-2.5 pt-1">
                <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={blocked} className="sr-only" aria-label={tr('file')} onChange={event => { pickFile(event.target.files?.[0] ?? null); event.target.value = '' }} />
                {!file ? <div
                  onDragOver={e => { e.preventDefault(); if (!blocked) setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => { e.preventDefault(); setDragging(false); if (!blocked) pickFile(e.dataTransfer.files?.[0] ?? null) }}
                  onClick={() => { if (!blocked) fileInputRef.current?.click() }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !blocked) { e.preventDefault(); fileInputRef.current?.click() } }}
                  className={cn('flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed p-5 text-center transition-colors', dragging ? 'border-primary bg-secondary/60' : 'border-primary/30 bg-secondary/20 hover:border-primary/60 hover:bg-secondary/40')}
                >
                  <UploadCloud className="size-6 text-primary" />
                  <Text variant="body-sm" tone="foreground" className="font-semibold">{vi ? 'Chọn hoặc kéo thả tệp chứng chỉ vào đây' : 'Click to choose or drag & drop certificate file'}</Text>
                  <Text variant="caption">{vi ? 'Hỗ trợ PDF, PNG, JPEG (tối đa 10 MB). Xem trước ngay sau khi chọn.' : 'Supports PDF, PNG, JPEG (up to 10 MB). Previewed immediately.'}</Text>
                </div>
                  : <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-secondary/35 p-3">
                    <div className="min-w-0">
                      <Text variant="body-sm" tone="foreground" className="truncate font-semibold">{file.name}</Text>
                      <Text variant="caption">{formatEvidenceSize(file.size, language)}</Text>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button type="button" variant="outline" size="sm" disabled={blocked} onClick={() => fileInputRef.current?.click()}>{vi ? 'Đổi tệp' : 'Replace'}</Button>
                      <Button type="button" variant="ghost" size="icon" className="size-8 text-destructive" disabled={blocked} aria-label={vi ? 'Xóa tệp' : 'Remove file'} onClick={() => pickFile(null)}><Trash2 size={14} /></Button>
                    </div>
                  </div>}
              </TabsContent>
              <TabsContent value="link" className="space-y-2 pt-1">
                <FormField label={tr('evidenceLink')}>
                  <Input aria-invalid={invalid === 'invalid'} type="url" maxLength={2048} placeholder="https://..." value={link} disabled={blocked} onChange={event => setLink(event.target.value)} />
                </FormField>
                <Text variant="caption">{vi ? 'Nhập liên kết HTTPS công khai tới trang xác thực chứng chỉ (VD: Credly, Coursera, AWS).' : 'Enter a public HTTPS link to your credential verification page.'}</Text>
              </TabsContent>
            </Tabs>
            {invalid && <Text role="alert" className="text-destructive">{tr(invalid)}</Text>}
            {(pendingUpload || pendingSubmit) && <Text role="status">{t('initialPathway.uncertain')}</Text>}
          </div>
        </section>}

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
            <FileText className="size-3.5 text-primary" />
            <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('history')}</h3>
          </div>
          <div className="space-y-2 p-3">
            {history.data?.length === 0 && <Text variant="body-sm">{tr('noHistory')}</Text>}
            {history.data?.map(item => {
              const isViewing = !showLocalPreview && activeHistoryPreview?.id === item.id
              return <div key={item.id} className={cn('space-y-2 rounded-lg border p-2.5 transition-colors', isViewing ? 'border-primary bg-secondary/40' : 'border-border bg-background/60')}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={item.status === 'APPROVED' ? 'success' : item.status === 'REJECTED' ? 'destructive' : 'warning'}>{tr(item.status.toLowerCase())}</Badge>
                  <Text variant="caption">{new Date(item.submittedAt).toLocaleString(language)}</Text>
                </div>
                {item.link
                  ? <a className="block break-all text-body-sm text-primary underline" href={item.link} target="_blank" rel="noopener noreferrer">{item.link}</a>
                  : <div className="flex items-center justify-between gap-2">
                    <Text variant="caption" className="truncate font-medium text-foreground" title={item.filename ?? undefined}>{item.filename}</Text>
                    <Button type="button" variant={isViewing ? 'secondary' : 'outline'} size="sm" className="h-7 shrink-0 gap-1 px-2 text-caption" onClick={() => setSelectedPreviewId(current => current === item.id ? null : item.id)}>
                      <Eye size={13} />{isViewing ? (vi ? 'Đang xem' : 'Viewing') : (vi ? 'Xem' : 'Preview')}
                    </Button>
                  </div>}
                {item.decision && <div className="border-t border-border pt-1.5">
                  <Text variant="caption" className="block whitespace-pre-wrap break-words text-foreground">{item.decision.reason}</Text>
                  <Text variant="caption">{new Date(item.decision.decidedAt).toLocaleString(language)}</Text>
                </div>}
              </div>
            })}
            {history.data && (offset > 0 || history.data.length >= 20) && <div className="flex justify-between gap-3 pt-1">
              <Button variant="outline" size="sm" disabled={!offset || blocked || history.isFetching} onClick={() => setOffset(value => Math.max(0, value - 20))}>{t('initialPathway.previous')}</Button>
              <Button variant="outline" size="sm" disabled={history.data.length < 20 || blocked || history.isFetching} onClick={() => setOffset(value => value + 20)}>{t('initialPathway.next')}</Button>
            </div>}
          </div>
        </section>
      </div>
    </DialogBody>

    <DialogFooter className="mt-3 pt-3">
      <Button variant="outline" disabled={blocked} onClick={onClose}>{canSubmit ? t('initialPathway.cancel') : vi ? 'Đóng' : 'Close'}</Button>
      {(canSubmit || pendingUpload || pendingSubmit) && <Button isLoading={busy} disabled={busy || Boolean((pendingUpload || pendingSubmit) && !error) || !pendingUpload && !pendingSubmit && (mode === 'link' ? !link.trim() : !file)} onClick={() => void submit()}>{t(pendingUpload || pendingSubmit ? 'initialPathway.retryExact' : 'certificates.submit')}</Button>}
    </DialogFooter>
  </Dialog>
}
