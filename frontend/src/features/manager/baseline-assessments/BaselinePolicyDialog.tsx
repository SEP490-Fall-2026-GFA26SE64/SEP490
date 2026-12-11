import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { Text } from '../../../shared/components/typography/Text'
import { Button } from '../../../shared/components/ui/Button'
import { Badge } from '../../../shared/components/ui/Badge'
import { DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from '../../../shared/components/ui/Dialog'
import { ManagementDialog as Dialog } from '../../../shared/components/ui/ManagementUi'
import { AdaptiveBaselineApiError } from './adaptiveBaselineApi'
import { BaselinePolicyForm, type BaselineFormHandle, type BaselineFormStatus } from './BaselinePolicyForm'
import { BaselinePolicyHistory } from './BaselinePolicyHistory'
import { ConfigSteps } from './ConfigReview'
import { getPolicyWorkspace, runScopedCommand, type BaselineEditorState, type PolicyWorkspace, type ScopedCommand } from './scopedAssessmentPolicyApi'

export function BaselinePolicyDialog({ scopeKey, initialAction, onClose, onActivated, renderError }: { scopeKey: string; initialAction: 'configure' | 'edit' | 'view'; onClose: (saved: boolean) => void; onActivated?: (workspace: PolicyWorkspace) => void; renderError: (error: unknown) => ReactNode }) {
  const { t, language } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  const [workspace, setWorkspace] = useState<PolicyWorkspace | null>(null), [reload, setReload] = useState(0), [editing, setEditing] = useState(initialAction !== 'view')
  const [error, setError] = useState<unknown>(null), [busy, setBusy] = useState(false), [pending, setPending] = useState<{ command: ScopedCommand; dismiss: boolean; activateAfterSave: boolean } | null>(null)
  const [dirty, setDirty] = useState(false), [closing, setClosing] = useState(false), [abandoning, setAbandoning] = useState(false), [formStatus, setFormStatus] = useState<BaselineFormStatus>({ canActivate: false })
  const [notice, setNotice] = useState(''), [historyPage, setHistoryPage] = useState(0), [reviewing, setReviewing] = useState(false)
  const form = useRef<BaselineFormHandle>(null), flight = useRef(false), changed = useRef(false)
  // Review applies only to a valid configuration being edited; otherwise the editor is shown.
  const showReview = reviewing && editing && formStatus.canActivate
  const draft = workspace?.draft, legacy = Boolean(workspace && workspace.scope.levelId !== 'ALL_ROLE_LEVELS'), locked = busy || pending !== null
  // Show progress on the button the manager pressed, not always on Save & Activate.
  const activating = Boolean(pending?.activateAfterSave || pending?.command.kind === 'activate'), saving = pending?.command.kind === 'save' || pending?.command.kind === 'progress'
  useEffect(() => {
    const controller = new AbortController()
    void getPolicyWorkspace('BASELINE', scopeKey, historyPage, controller.signal).then(value => {
      if (!controller.signal.aborted) { setWorkspace(value); setError(null) }
    }).catch(failure => { if (!controller.signal.aborted) setError(failure) })
    return () => controller.abort()
  }, [scopeKey, reload, historyPage])
  useEffect(() => {
    if (!dirty && !pending) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pending])
  async function execute(command: ScopedCommand, dismiss = false, activateAfterSave = false) {
    if (flight.current) return
    let savedForActivation = false
    flight.current = true; setBusy(true); setError(null); setPending({ command, dismiss, activateAfterSave }); setNotice('')
    try {
      let result = await runScopedCommand(command)
      changed.current = true; setWorkspace(result)
      if (command.kind === 'progress' && activateAfterSave) {
        savedForActivation = true
        if (!result.draft?.configuration) throw new Error('Saved configuration is incomplete')
        const activation: ScopedCommand = { purpose: 'BASELINE', scopeKey, kind: 'activate', commandKey: crypto.randomUUID(), draftId: result.draft.id, expectedRevision: result.draft.revision, expectedActivationRevision: result.activationRevision, expectedCatalogHash: result.scope.catalogHash }
        setPending({ command: activation, dismiss: false, activateAfterSave: false })
        result = await runScopedCommand(activation)
      }
      const activated = command.kind === 'activate' || activateAfterSave
      setWorkspace(result); setPending(null); setDirty(false); setClosing(false); setAbandoning(false)
      setNotice(activated ? t('scopedPolicy.activated') : command.kind === 'abandon' ? t('baselineUX.abandoned') : t('scopedPolicy.saved'))
      if (activated && onActivated) { onActivated(result); return }
      if (command.kind !== 'progress' || activated) setEditing(false)
      if (dismiss) onClose(true)
    } catch (failure) {
      setError(failure)
      if (savedForActivation) setNotice(t('scopedPolicy.savedActivationFailed'))
      // Retry only the uncertain stage: activation retries never repeat the already saved draft command.
      if (failure instanceof AdaptiveBaselineApiError && failure.status >= 400 && failure.status < 500) setPending(null)
    } finally { flight.current = false; setBusy(false) }
  }
  function close() { if (locked) return; if (dirty) setClosing(true); else onClose(changed.current) }
  function save(editorState: BaselineEditorState, dismiss: boolean, activateAfterSave = false) {
    if (!workspace || locked || legacy) return
    void execute({ purpose: 'BASELINE', scopeKey, kind: 'progress', commandKey: crypto.randomUUID(), draftId: draft?.id ?? null,
      expectedRevision: draft?.revision ?? 0, expectedActivationRevision: workspace.activationRevision, expectedCatalogHash: workspace.scope.catalogHash, editorState }, dismiss, activateAfterSave)
  }
  return <><Dialog open onOpenChange={open => { if (!open) close() }} size="wide" className="max-w-6xl p-5 sm:p-6" ariaLabel={t('scopedPolicy.baselineTitle')}>
    <DialogHeader className="mb-3 space-y-1"><DialogTitle><SlidersHorizontal className="size-5 text-primary" />{workspace?.scope.ownerName ?? t('scopedPolicy.baselineTitle')}</DialogTitle><DialogDescription>{legacy ? t('baselineConfig.history.legacy') : t('baselineConfig.roleNote')}</DialogDescription>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5"><div className="flex flex-wrap gap-2">{workspace?.active && <Badge variant="success">{t('scopedPolicy.ACTIVE')} · v{workspace.active.version}</Badge>}{draft && <Badge variant="secondary">{t('scopedPolicy.DRAFT')}</Badge>}{dirty && <Badge variant="warning">{t('baselineConfig.unsaved')}</Badge>}</div>{workspace && editing && !legacy && <ConfigSteps reviewing={showReview} canReview={workspace.scope.ready && formStatus.canActivate} onStepChange={setReviewing} />}</div>
    </DialogHeader>
    {error != null && <div className="mb-3">{renderError(error)}</div>}
    {notice && <Text role="status" variant="body-sm" tone="success" className="mb-3">{notice}</Text>}
    {pending && !busy && <div className="mb-3 space-y-2"><Text role="status" variant="body-sm">{t('scopedPolicy.pending')}</Text><Button variant="outline" onClick={() => void execute(pending.command, pending.dismiss, pending.activateAfterSave)}>{t('scopedPolicy.retry')}</Button></div>}
    {!workspace ? <DialogBody><Text role="status">{error ? copy('Configuration could not be loaded.', 'Chưa tải được cấu hình.') : t('scopedPolicy.loading')}</Text>{error != null && <Button variant="outline" onClick={() => setReload(value => value + 1)}>{t('scopedPolicy.retry')}</Button>}</DialogBody>
      : editing && !legacy ? <BaselinePolicyForm key={`${draft?.id ?? 'local'}:${draft?.revision ?? 0}:${reload}`} ref={form} workspace={workspace} locked={locked} reviewing={showReview} onSave={save} onDirtyChange={setDirty} onStatusChange={setFormStatus} />
      : <DialogBody className="space-y-4">
        {legacy && <Text variant="body-sm">{copy('Retained for history. New baseline assessments require an explicitly activated shared Role policy.', 'Giữ lại để tra cứu lịch sử. Lượt baseline mới cần chính sách chung theo vị trí được kích hoạt tường minh.')}</Text>}
        {!workspace.scope.ready && <Text variant="body-sm">{t('scopedPolicy.notReady')}</Text>}
        {workspace.scope.readinessIssues.map(issue => <Text key={issue} variant="caption">{t(`scopedPolicy.errors.${issue}`, issue)}</Text>)}
        <BaselinePolicyHistory key={historyPage} workspace={workspace} page={historyPage} disabled={locked} onPage={setHistoryPage} />
      </DialogBody>}
    <DialogFooter className="mt-3 flex-wrap pt-3">
      {showReview ? <>
        <Button variant="outline" className="mr-auto" leftIcon={<ArrowLeft size={14} />} disabled={locked} onClick={() => setReviewing(false)}>{t('baselineConfig.review.back')}</Button>
        <Button variant="secondary" disabled={locked} isLoading={busy && !activating && saving} onClick={() => form.current?.save(false)}>{t('baselineConfig.saveDraft')}</Button>
        <Button disabled={locked || !workspace?.scope.ready || !formStatus.canActivate} isLoading={busy && activating} onClick={() => form.current?.saveAndActivate()}>{t('baselineConfig.saveActivate')}</Button>
      </> : <>
        {draft && !legacy && <Button variant="ghost" size="sm" className="mr-auto text-destructive" leftIcon={<Trash2 size={14} />} disabled={locked} onClick={() => setAbandoning(true)}>{t('baselineUX.abandon')}</Button>}
        <Button variant="outline" disabled={locked} onClick={close}>{copy('Close', 'Đóng')}</Button>
        {workspace && !legacy && (editing ? <>
          <Button variant="secondary" disabled={locked} isLoading={busy && !activating && saving} onClick={() => form.current?.save(false)}>{t('baselineConfig.saveDraft')}</Button>
          <Button disabled={locked || !workspace.scope.ready || !formStatus.canActivate} onClick={() => setReviewing(true)}>{t('baselineConfig.review.open')}</Button>
        </> : <Button disabled={locked} onClick={() => { setReviewing(false); setEditing(true) }}>{t('baselineConfig.configure')}</Button>)}
        {editing && !legacy && workspace && <Text variant="caption" role="status" tone={formStatus.canActivate && workspace.scope.ready ? undefined : 'destructive'} className="w-full sm:text-right">{t(!(formStatus.canActivate && workspace.scope.ready) ? 'baselineConfig.blockedReason' : 'baselineConfig.review.reason')}</Text>}
      </>}
    </DialogFooter>
  </Dialog>
  <Dialog open={closing} onOpenChange={open => { if (!locked) setClosing(open) }} ariaLabel={copy('Unsaved changes', 'Thay đổi chưa lưu')}><DialogHeader><DialogTitle>{copy('Save changes before closing?', 'Lưu thay đổi trước khi đóng?')}</DialogTitle><DialogDescription>{copy('Discarding leaves the previously saved draft and active policy unchanged.', 'Bỏ thay đổi vẫn giữ nguyên bản nháp đã lưu và chính sách đang hoạt động.')}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={locked} onClick={() => setClosing(false)}>{copy('Continue editing', 'Tiếp tục chỉnh sửa')}</Button><Button variant="outline" disabled={locked} onClick={() => onClose(changed.current)}>{copy('Discard changes', 'Bỏ thay đổi')}</Button><Button disabled={locked} onClick={() => form.current?.save(true)}>{copy('Save draft', 'Lưu bản nháp')}</Button></DialogFooter></Dialog>
  <Dialog open={abandoning} onOpenChange={open => { if (!locked) setAbandoning(open) }} ariaLabel={t('baselineUX.abandonTitle')}><DialogHeader><DialogTitle>{t('baselineUX.abandonTitle')}</DialogTitle><DialogDescription>{t('baselineUX.abandonHelp')}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={locked} onClick={() => setAbandoning(false)}>{t('baselineUX.keepDraft')}</Button><Button variant="destructive" disabled={locked} onClick={() => { if (draft) void execute({ purpose: 'BASELINE', scopeKey, kind: 'abandon', commandKey: crypto.randomUUID(), draftId: draft.id, expectedRevision: draft.revision }) }}>{t('baselineUX.confirmAbandon')}</Button></DialogFooter></Dialog>
  </>
}
