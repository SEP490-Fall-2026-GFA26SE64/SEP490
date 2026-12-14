import { Combobox } from '../../../shared/components/ui/Combobox'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Award, BookOpen, CheckCircle2, Eye, GripVertical, ListChecks, Plus, RefreshCw, Search, X } from 'lucide-react'
import { checkModuleSelection, moduleSelectionCommand, ruleReviewCommand, type RuleCertificate, type RuleModuleOption, type RuleReviewDetail, type RuleStep, type RuleValidation } from '../../../shared/api/requirementPathway'
import { moduleRequest, type ModuleDocument } from '../../../shared/api/moduleAuthoringApi'
import type { PendingPathwayCommand } from '../../../shared/api/initialPathway'
import { InitialPathwayFeedback } from '../../../shared/components/InitialPathwayFeedback'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card } from '../../../shared/components/ui/Card'
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { Input } from '../../../shared/components/ui/Input'
import { LoadingCard } from '../../../shared/components/ui/LoadingCard'
import { LearningContentPreview } from '../../../shared/components/learning/LearningContentPreview'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { RequirementModuleGraph, type ModuleDragEvents } from './RequirementModuleGraph'
import { validationIssueText } from './validationIssueText'
import { useToast } from '../../../shared/hooks/useToast'

const optionKey = (module: RuleModuleOption) => `${module.moduleId}\n${module.moduleRevision}\n${module.contentVersion}`
const selectionKeys = (step: RuleStep) => step.requirement.provision === 'CERTIFICATE_ONLY' ? step.certificate ? ['@certificate'] : [] : step.options.map(optionKey).sort()
const editableStep = (step: RuleStep) => step.requirement.provision === 'MODULE_ONLY'
type DragModule = { stepId: string; key: string; from: 'graph' | 'catalog'; hash: string | null }
type PointerDrag = DragModule & { pointerId: number; startX: number; startY: number; moved: boolean; element: HTMLElement }

export function RequirementModuleEditor({ id, scope, detail, disabled, saveConflict = false, onCommand, onApprove, onReject, onDirtyChange }: {
  id: string; scope: string; detail: RuleReviewDetail; disabled: boolean; saveConflict?: boolean; onCommand: (command: PendingPathwayCommand) => void | Promise<boolean | void>;
  onApprove: () => void; onReject?: () => void; onBypass?: (step: RuleStep) => void; onDirtyChange: (dirty: boolean) => void;
}) {
  const { t, language } = useTranslation(), tr = (key: string) => t('moduleReview.' + key)
  const { toast } = useToast()
  const [selectedCertificate,setSelectedCertificate]=useState<RuleCertificate|null>(null)
  const [validationOpen, setValidationOpen] = useState(false)
  const reorderableIds = detail.reorderableStepIds ?? []
  const attemptedSave = useRef(''), [saveFailed, setSaveFailed] = useState(false), [retrySave, setRetrySave] = useState(0)
  const initial = Object.fromEntries(detail.plan.steps.map(step => [step.id, selectionKeys(step)]))
  const [stepOrder, setStepOrder] = useState(detail.plan.steps.map(step => step.id))
  const dragContext = useRef<PointerDrag | null>(null)
  const [chosen, setChosen] = useState<Record<string, string[]>>(initial), [focus, setFocus] = useState(''), [search, setSearch] = useState('')
  const [dragged, setDragged] = useState<DragModule | null>(null), [checking, setChecking] = useState(false), [checked, setChecked] = useState<RuleValidation | null>(null)
  const [error, setError] = useState<unknown>(null), [selected, setSelected] = useState<{ stepId: string | null; module: RuleModuleOption; exclusion?: string | null } | null>(null)
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)
  const checkFlight = useRef(false), changeRevision = useRef(0)
  const dirty = JSON.stringify(chosen) !== JSON.stringify(initial) || JSON.stringify(stepOrder) !== JSON.stringify(detail.plan.steps.map(step => step.id))
  const editable = !detail.archived && detail.status.reviewStatus === 'AWAITING_EXPERT_REVIEW' && Boolean(detail.status.revision)
  const blocked = disabled || checking || !editable
  const canRefresh = !detail.archived && Boolean(detail.status.revision) && (editable || detail.plan.steps.some(step => step.state === 'NEEDS_EXPERT_ACTION'))
  const modules = new Map<string, RuleModuleOption>()
  detail.plan.steps.forEach(step => step.options.forEach(module => modules.set(step.id + '\n' + optionKey(module), module)))
  detail.candidates.forEach(candidate => modules.set(candidate.stepId + '\n' + optionKey(candidate.module), candidate.module))
  const certificateCatalog = new Map([...(detail.certificateCandidates ?? []).map(item => [item.stepId,item.certificate] as const),...detail.plan.steps.filter(step=>step.certificate).map(step=>[step.id,step.certificate!] as const)])
  const steps = stepOrder.map(id => detail.plan.steps.find(step => step.id === id)!).map(step => ({ ...step, certificate: step.requirement.provision==='CERTIFICATE_ONLY' ? (chosen[step.id]??[]).includes('@certificate') ? certificateCatalog.get(step.id)??null : null : step.certificate, options: (chosen[step.id] ?? []).map(key => modules.get(step.id + '\n' + key)).filter((module): module is RuleModuleOption => Boolean(module)) }))
  const selections = steps.filter(step=>editableStep(step) || step.requirement.provision==='CERTIFICATE_ONLY').map(step => ({ stepId: step.id, options: step.options.map(({ moduleId, moduleRevision, contentVersion }) => ({ moduleId, moduleRevision, contentVersion })), ...(step.requirement.provision==='CERTIFICATE_ONLY'?{certificateIncluded:Boolean(step.certificate)}:{}) }))
  const backendValidation = checked ?? detail.validation
  const issues = [...(dirty && !checked ? [] : backendValidation.issues), ...steps.filter(step => editableStep(step) && !['FULFILLED','ASSESSED_SATISFIED','BYPASSED'].includes(step.state) && step.options.length === 0).map(step => ({ stepId: step.id, reason: 'MODULE_OPTIONS_CHANGED', blocking: step.kind === 'REQUIRED' }))]
  const validation: RuleValidation = { ...backendValidation, valid: backendValidation.valid && !issues.some(issue => issue.blocking), issues }
  const focusedStep = steps.find(step => step.id === focus)
  const related = detail.related.length ? detail.related : detail.candidates.map(candidate => ({ skillId: detail.plan.steps.find(step => step.id === candidate.stepId)!.requirement.skillId, knowledgeLevel: detail.plan.steps.find(step => step.id === candidate.stepId)!.requirement.knowledgeLevel, module: candidate.module }))
  const candidates = related.map(item => {
    const eligible = detail.candidates.filter(candidate => optionKey(candidate.module) === optionKey(item.module))
    const match = focusedStep ? eligible.find(candidate => candidate.stepId === focusedStep.id) : eligible[0]
    const requirement = focusedStep ?? detail.plan.steps.find(step => step.requirement.skillId === item.skillId && step.requirement.knowledgeLevel === item.knowledgeLevel)
    const exclusion = requirement && requirement.requirement.knowledgeLevel !== item.knowledgeLevel ? tr('outsideScope')
      : requirement && requirement.requirement.skillVersion !== item.module.skillVersion ? tr('versionMismatch')
      : requirement?.requirement.provision === 'CERTIFICATE_ONLY' ? tr('certificateRequirement')
      : requirement?.requirement.provision === 'UNCONFIGURED' ? tr('unconfiguredRequirement')
      : requirement && !editableStep(requirement) ? tr('lockedRequirement') : !match ? tr('notEligible') : null
    return { ...item, stepId: match?.stepId ?? null, exclusion, skillName: detail.plan.steps.find(step => step.requirement.skillId === item.skillId)?.requirement.skillName ?? item.skillId }
  }).filter(candidate => !steps.some(step => step.options.some(module => optionKey(module) === optionKey(candidate.module)))).filter(candidate => (!focusedStep || (candidate.skillId === focusedStep.requirement.skillId && candidate.knowledgeLevel === focusedStep.requirement.knowledgeLevel)) && `${candidate.module.title} ${candidate.module.moduleId} ${candidate.skillName}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))

  const availableCertificates = detail.plan.steps.filter(step=>step.requirement.provision==='CERTIFICATE_ONLY' && certificateCatalog.has(step.id) && !(chosen[step.id]??[]).includes('@certificate') && (!focus || focus===step.id) && `${certificateCatalog.get(step.id)!.name} ${step.requirement.skillName}`.toLowerCase().includes(search.toLowerCase()))
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => { onDirtyChange(dirty) }, [dirty, onDirtyChange])
  useEffect(() => {
    setChosen(previous => { const next = Object.fromEntries(detail.plan.steps.map(step => [step.id, selectionKeys(step)])); return JSON.stringify(previous) === JSON.stringify(next) ? previous : next })
    setStepOrder(previous => { const next = detail.plan.steps.map(step => step.id); return JSON.stringify(previous) === JSON.stringify(next) ? previous : next }); setChecked(null); setSaveFailed(false)
    // The server revision acknowledges an immutable save; keep focus/search/dialog state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail.status.revision, detail.status.contentHash])
  const selectionFingerprint = JSON.stringify([chosen, stepOrder])
  useEffect(() => {
    if (!dirty || blocked) return
    const fingerprint = `${detail.status.revision}:${selectionFingerprint}:${retrySave}`
    if (attemptedSave.current === fingerprint) return
    const timer = window.setTimeout(() => {
      attemptedSave.current = fingerprint; setSaveFailed(false)
      void Promise.resolve(onCommand(moduleSelectionCommand(id, detail, selections, stepOrder))).then(ok => { if (ok === false) setSaveFailed(true) }).catch(() => setSaveFailed(true))
    }, 500)
    return () => window.clearTimeout(timer)
    // Coalesce edits and wait for validation/any in-flight command; never retry an uncertain write automatically.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, blocked, selectionFingerprint, detail.status.revision, retrySave])
  function changeCertificate(stepId: string, include: boolean) {
    const step=detail.plan.steps.find(item=>item.id===stepId)
    if(blocked || !step || step.requirement.provision!=='CERTIFICATE_ONLY')return
    changeRevision.current++;setChecked(null);setError(null)
    setChosen(previous=>({...previous,[stepId]:include?['@certificate']:[]}))
  }
  function change(stepId: string, module: RuleModuleOption, include: boolean) {
    const step = detail.plan.steps.find(item => item.id === stepId)
    if (blocked || !step || !editableStep(step)) return
    if (!include && (module.startedAt || module.completedAt)) return
    const key = optionKey(module)
    if (include && !detail.candidates.some(candidate => candidate.stepId === stepId && optionKey(candidate.module) === key)) { toast({ variant: 'warning', description: tr('notEligible') }); return }
    changeRevision.current++; setChecked(null); setError(null)
    setChosen(previous => ({ ...previous, [stepId]: (include ? [...new Set([...(previous[stepId] ?? []), key])] : (previous[stepId] ?? []).filter(value => value !== key)).sort() }))
    setFocus(stepId)
    toast({ variant: 'info', description: `${module.title} · ${step.requirement.skillName} · ${t('knowledgeLevel.' + step.requirement.knowledgeLevel)}: ${tr(include ? 'includedNotice' : 'excludedNotice')}` })
  }
  function move(stepId: string, direction: -1 | 1) {
    if (blocked || !reorderableIds.includes(stepId)) return
    const slots = stepOrder.map((id, index) => reorderableIds.includes(id) ? index : -1).filter(index => index >= 0)
    const position = slots.indexOf(stepOrder.indexOf(stepId)), target = slots[position + direction]
    if (position < 0 || target === undefined) return
    const next = [...stepOrder], source = slots[position]; [next[source], next[target]] = [next[target], next[source]]
    changeRevision.current++; setChecked(null); setError(null); setStepOrder(next); setFocus(stepId)
  }
  function clearDrag() {
    const value = dragContext.current; dragContext.current = null
    if (value?.element.hasPointerCapture(value.pointerId)) value.element.releasePointerCapture(value.pointerId)
    setDragged(null); setPointer(null)
  }
  function startDrag(event: PointerEvent<HTMLElement>, stepId: string, module: RuleModuleOption | null, from: DragModule['from']) {
    const step = detail.plan.steps.find(item => item.id === stepId), target = event.target as HTMLElement
    const handle = target.closest('[data-module-drag-handle]')
    if (event.button !== 0 || blocked || !step || (module ? !editableStep(step) : step.requirement.provision!=='CERTIFICATE_ONLY') || !handle) return
    if(module && from==='graph' && (module.startedAt || module.completedAt))return
    if (module && from === 'catalog' && !detail.candidates.some(candidate => candidate.stepId === stepId && optionKey(candidate.module) === optionKey(module))) return
    event.preventDefault(); event.stopPropagation()
    const value: PointerDrag = { stepId, key: module ? optionKey(module) : '@certificate', from, hash: detail.status.contentHash, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false, element: event.currentTarget }
    dragContext.current = value; event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveDrag(event: PointerEvent<HTMLElement>) {
    const value = dragContext.current
    if (!value || event.pointerId !== value.pointerId) return
    if (!value.moved && Math.hypot(event.clientX - value.startX, event.clientY - value.startY) < 6) return
    event.preventDefault(); value.moved = true; setDragged(value); setPointer({ x: event.clientX, y: event.clientY })
  }
  function finishDrag(event: PointerEvent<HTMLElement>) {
    const value = dragContext.current
    if (!value || event.pointerId !== value.pointerId) return
    const zone = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-module-drop-zone]')?.dataset.moduleDropZone
    const accepted = value.moved && !blocked && value.hash === detail.status.contentHash && zone === (value.from === 'catalog' ? 'graph' : 'catalog')
    event.preventDefault(); event.stopPropagation(); clearDrag()
    const module = modules.get(value.stepId + String.fromCharCode(10) + value.key)
    if (accepted && value.key==='@certificate') changeCertificate(value.stepId,value.from==='catalog')
    else if (accepted && module) change(value.stepId, module, value.from === 'catalog')
  }
  const dragEvents: ModuleDragEvents = { onPointerMove: moveDrag, onPointerUp: finishDrag, onPointerCancel: clearDrag, onLostPointerCapture: event => { if (event.target === event.currentTarget) clearDrag() } }
  useEffect(() => {
    if (!dragged) return
    const cancel = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); clearDrag() } }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [dragged])
  async function check(openModal = true) {
    if (blocked || checkFlight.current) return
    const revision = changeRevision.current; checkFlight.current = true; setChecking(true); setError(null)
    try { const result = await checkModuleSelection(id, detail, selections, stepOrder); if (revision === changeRevision.current) { setChecked(result); if (openModal) setValidationOpen(!result.valid); if (result.valid) toast({ variant: 'success', description: tr('checkPassed'), duration: 1000 }) } }
    catch (cause) { setError(cause) } finally { setChecking(false); checkFlight.current = false }
  }
  useEffect(() => {
    if (dirty && steps.some(step => editableStep(step) && !['FULFILLED','ASSESSED_SATISFIED','BYPASSED'].includes(step.state) && step.options.length === 0)) { setValidationOpen(true); void check(false) }
    // Check the newly edited selection, not every validation response.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen])
  const modalIssues = validation.issues.filter((issue, index, all) => {
    const step = steps.find(item => item.id === issue.stepId)
    if (step && editableStep(step) && step.options.length === 0 && issue.reason !== 'MODULE_OPTIONS_CHANGED') return false
    return all.findIndex(item => item.stepId === issue.stepId && item.reason === issue.reason) === index
  })
  return <div className="space-y-3">
    <Card className="relative z-10 border-primary/20 bg-card p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><Badge variant={dirty ? 'warning' : 'outline'}>{saveConflict ? language==='vi'?'Cần tải bản mới':'Reload required' : dirty ? language === 'vi' ? disabled ? 'Đang lưu…' : 'Chờ tự lưu' : disabled ? 'Saving…' : 'Pending autosave' : tr('saved')}</Badge><Badge variant={validation.valid ? 'success' : 'warning'}>{t('initialPathway.state.' + (validation.valid ? 'VALID' : 'UNRESOLVED'))}</Badge></div>
        <div className="flex flex-wrap justify-end gap-2"><Button size="sm" variant="outline" className="border-border font-semibold shadow-xs" disabled={disabled || checking || dirty || !canRefresh} leftIcon={<RefreshCw size={14} />} onClick={() => onCommand(ruleReviewCommand(id, detail, 'refresh'))}>{t('rulePathway.refreshProviders')}</Button><Button size="sm" variant="secondary" className="border border-primary/30 font-semibold" disabled={blocked} leftIcon={<ListChecks size={14} />} onClick={() => void check()} isLoading={checking}>{language === 'vi' ? 'Kiểm tra' : 'Check'}</Button>{onReject && <Button size="sm" variant="destructive" disabled={blocked || dirty} onClick={onReject}>{tr('reject')}</Button>}<Button size="sm" disabled={blocked || dirty || !validation.valid} leftIcon={<CheckCircle2 size={14} />} onClick={onApprove}>{tr('approve')}</Button></div>
      </div>
      <Text variant="caption" className="mt-2 min-h-5">{language === 'vi' ? 'Thay đổi tự lưu. Chỉ duyệt khi trạng thái đã lưu.' : 'Changes save automatically. Approve once the status is saved.'}</Text>{saveFailed && !saveConflict && <div className="mt-2 flex items-center gap-3"><Text tone="destructive">{language === 'vi' ? 'Chưa lưu được thay đổi.' : 'Changes could not be saved.'}</Text><Button size="sm" variant="outline" disabled={blocked} onClick={() => setRetrySave(v => v + 1)}>{language === 'vi' ? 'Thử lưu lại' : 'Retry save'}</Button></div>}
      {!editable && <Text variant="caption" className="mt-2">{tr('readOnly')}</Text>}

    </Card>
    {Boolean(error) && <InitialPathwayFeedback error={error} busy={checking} onRetry={() => void check()} />}
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className="relative isolate flex h-[clamp(30rem,75dvh,52rem)] min-h-0 min-w-0 flex-col overflow-hidden border-primary/30 shadow-sm" data-module-drop-zone="graph"><div className="flex items-center justify-between gap-2 border-b border-primary/20 bg-secondary/50 px-4 py-4"><Heading level={2} size="card">{tr('graph')}</Heading><Badge variant="outline">{steps.length} {t('rulePathway.requirements')}</Badge></div>
        <RequirementModuleGraph onCertificateDrag={(event,stepId)=>startDrag(event,stepId,null,'graph')} onCertificateDetails={setSelectedCertificate} onCertificateExclude={stepId=>changeCertificate(stepId,false)} issues={validation.issues} dragEvents={dragEvents} steps={steps} reorderableIds={reorderableIds} onMove={move} active={focus} disabled={blocked} onFocus={setFocus} onDetails={(stepId, module) => setSelected({ stepId, module })} onExclude={(stepId, module) => change(stepId, module, false)} onDrag={(event, stepId, module) => startDrag(event, stepId, module, 'graph')} canDrop={dragged?.from === 'catalog' && !blocked} />
      </Card>
      <Card className={`relative isolate flex h-[clamp(30rem,75dvh,52rem)] min-h-0 min-w-0 flex-col overflow-hidden border-primary/25 shadow-sm ${dragged?.from === 'graph' ? 'ring-2 ring-primary' : ''}`} data-module-drop-zone="catalog">
        <div className="space-y-3 border-b border-primary/20 bg-secondary/40 p-4"><div className="flex items-center justify-between gap-2"><Heading level={2} size="card">{language==='vi'?'Tài nguyên học':'Learning resources'}</Heading><Badge variant="outline">{candidates.length+availableCertificates.length}</Badge></div><Text variant="caption" className="text-foreground">{language==='vi'?'Chọn module hoặc chứng chỉ phù hợp với yêu cầu.':'Include eligible modules or certificates for each requirement.'}</Text>
          <Input leftIcon={<Search size={14} />} value={search} onChange={event => setSearch(event.target.value)} placeholder={tr('search')} aria-label={tr('search')} className="h-9" />
          <Combobox placement="bottom" clearable={false} wrapOptions value={focus} onChange={setFocus} aria-label={tr('skillFilter')} options={[{ value: '', label: tr('allSkills') }, ...detail.plan.steps.map(step => ({ value: step.id, label: `${step.requirement.skillName} · ${t('knowledgeLevel.' + step.requirement.knowledgeLevel)}` }))]} />
          {focusedStep && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-card p-2"><div><Text variant="body-sm" className="font-semibold">{focusedStep.requirement.skillName}</Text><Text variant="caption">{tr('requiredLevel')}: {t('knowledgeLevel.' + focusedStep.requirement.knowledgeLevel)}</Text></div></div>}
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-background/40 p-4">

          {availableCertificates.map(step=>{const cert=certificateCatalog.get(step.id)!;return <article key={'certificate:'+step.id} data-module-drag-source {...dragEvents} onPointerDown={event=>startDrag(event,step.id,null,'catalog')} className="space-y-3 rounded-lg border border-primary/40 bg-card p-4 shadow-sm"><button type="button" data-module-drag-handle className="module-review-drag-handle" disabled={blocked} aria-label={tr('dragInclude')}><GripVertical size={18}/></button><Badge variant="secondary"><Award size={14} />{language==='vi'?'Chứng chỉ':'Certificate'}</Badge><Heading level={3} size="card" className="break-words">{cert.name}</Heading><Text variant="caption">{step.requirement.skillName} · {t('knowledgeLevel.'+step.requirement.knowledgeLevel)}</Text><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>setSelectedCertificate(cert)}>{tr('details')}</Button><Button size="sm" disabled={blocked} onClick={()=>changeCertificate(step.id,true)}>{tr('include')}</Button></div></article>})}
          {candidates.length === 0 && availableCertificates.length === 0 && <Text variant="body-sm" className="rounded-lg border border-dashed border-border p-4">{language==='vi'?'Không còn tài nguyên phù hợp với bộ lọc.':'No available resources match this filter.'}</Text>}
          {candidates.map(candidate => { const module = candidate.module, included = candidate.stepId !== null && (chosen[candidate.stepId] ?? []).includes(optionKey(module)), step = detail.plan.steps.find(item => item.id === candidate.stepId), allowed = Boolean(step && editableStep(step))
            return <article key={candidate.skillId + ':' + optionKey(module)} data-module-drag-source draggable={false} {...dragEvents} onDragStart={event => event.preventDefault()} onPointerDown={event => { if (candidate.stepId && allowed) startDrag(event, candidate.stepId, module, 'catalog') }} className={`space-y-3 rounded-lg border p-3 ${allowed ? 'border-primary/40 bg-card shadow-sm' : 'border-border bg-muted/30'}`}>
              <div className="flex items-start gap-2"><button type="button" data-module-drag-handle disabled={blocked || !allowed} className="module-review-drag-handle mt-1 shrink-0" aria-label={tr('dragInclude')} title={tr('dragInclude')}><GripVertical size={18} aria-hidden="true" /></button><div className="min-w-0 flex-1"><Heading level={3} size="card" className="break-words">{module.title}</Heading><Text variant="caption" className="break-all">{module.moduleId}</Text><Text variant="caption">{candidate.skillName} · {t('knowledgeLevel.' + candidate.knowledgeLevel)}</Text></div></div>
              {candidate.exclusion && <Text variant="caption" role="note">{candidate.exclusion}</Text>}
              <div className="flex flex-wrap items-center justify-between gap-2"><Badge variant={allowed ? 'secondary' : 'outline'}>{tr(allowed ? 'available' : 'outsideRequirement')}</Badge><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" className="border-primary/40 font-semibold text-primary hover:bg-secondary" leftIcon={<Eye size={14} />} onClick={() => setSelected({ stepId: candidate.stepId, module, exclusion: candidate.exclusion })}>{tr('details')}</Button><Button size="sm" variant={included ? 'outline' : 'primary'} disabled={blocked || !allowed} title={candidate.exclusion ?? undefined} leftIcon={included ? <X size={14} /> : <Plus size={14} />} onClick={() => { if (candidate.stepId) change(candidate.stepId, module, !included) }}>{tr(included ? 'exclude' : 'include')}</Button></div></div>
            </article>
          })}
        </div>
      </Card>
    </div>
    {dragged && pointer && <div aria-hidden="true" className="pointer-events-none fixed z-50 max-w-64 rounded-lg bg-primary px-4 py-3 text-primary-foreground shadow-lg" style={{ left: pointer.x + 16, top: pointer.y + 16 }}><span className="block text-body-sm font-semibold">{tr(dragged.from === 'catalog' ? 'include' : 'exclude')}</span><span className="mt-1 block text-body-sm">{dragged.key==='@certificate'?certificateCatalog.get(dragged.stepId)?.name:modules.get(dragged.stepId + '\n' + dragged.key)?.title}</span></div>}

    {validationOpen && <Dialog open className="max-w-md min-h-80" onOpenChange={setValidationOpen} ariaLabel={language === 'vi' ? 'Cần bổ sung module' : 'Pathway needs attention'}><DialogHeader><DialogTitle>{language === 'vi' ? 'Kiểm tra lộ trình' : 'Pathway check'}</DialogTitle></DialogHeader><DialogBody className="space-y-3">{modalIssues.map(issue => {
      const step = steps.find(item => item.id === issue.stepId)
      const empty = step && editableStep(step) && step.options.length === 0
      return <div key={`${issue.stepId}:${issue.reason}`} className="rounded-lg border border-warning/40 bg-warning/5 p-4 space-y-2">{step && <button type="button" className="block w-full min-w-0 whitespace-normal rounded text-left font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setValidationOpen(false); setFocus(step.id); setSearch(''); requestAnimationFrame(() => { const node = (Array.from(document.querySelectorAll('[data-step-id]')) as HTMLElement[]).find(el => el.dataset.stepId === step.id); node?.scrollIntoView({ block: 'center', behavior: 'smooth' }); node?.querySelector<HTMLButtonElement>('button')?.focus() }) }}><span className="block break-words underline underline-offset-4">{language === 'vi' ? 'Kỹ năng: ' : 'Skill: '}{step.requirement.skillName}</span><span className="mt-1 break-words text-caption font-medium text-foreground">{language === 'vi' ? 'Mức kiến thức: ' : 'Knowledge level: '}{t('knowledgeLevel.' + step.requirement.knowledgeLevel)}</span></button>}<Text variant="body-sm" tone="foreground">{empty ? language === 'vi' ? 'Chưa thêm module cho kỹ năng ở mức này. Chọn kỹ năng phía trên để tới danh sách module phù hợp và thêm ít nhất 1 module.' : 'This Skill has no included module at the required knowledge level. Select the Skill above to find suitable modules and include at least one.' : validationIssueText(issue.reason, step, language === 'vi')}</Text></div>
    })}</DialogBody><DialogFooter><Button onClick={() => setValidationOpen(false)}>{language === 'vi' ? 'Tôi đã hiểu' : 'I understand'}</Button></DialogFooter></Dialog>}
    {selectedCertificate && <Dialog open size="wide" className="max-w-3xl" onOpenChange={open => { if (!open) setSelectedCertificate(null) }} ariaLabel={selectedCertificate.name}>
      <DialogHeader className="border-b border-border pb-4">
        <DialogTitle className="min-w-0"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><Award className="size-5" /></span><span className="break-words [overflow-wrap:anywhere]">{selectedCertificate.name}</span></DialogTitle>
        <DialogDescription>{language === 'vi' ? 'Chi tiết chứng chỉ trong lộ trình đang duyệt.' : 'Certificate details for the pathway under review.'}</DialogDescription>
      </DialogHeader>
      <DialogBody className="space-y-5 py-2">
        <div className="flex flex-wrap gap-2"><Badge variant="secondary">{language === 'vi' ? 'Chứng chỉ' : 'Certificate'}</Badge><Badge variant="outline">{language === 'vi' ? 'Phiên bản' : 'Version'} {selectedCertificate.version}</Badge></div>
        <section className="space-y-2 rounded-xl border border-border bg-background p-4"><Heading level={3} size="card">{language === 'vi' ? 'Mô tả chứng chỉ' : 'Certificate description'}</Heading><Text className="whitespace-pre-wrap break-words">{selectedCertificate.description?.trim() || (language === 'vi' ? 'Chưa có mô tả cho chứng chỉ này.' : 'No description is available for this certificate.')}</Text></section>
        <section className="space-y-2"><Heading level={3} size="card">{language === 'vi' ? 'Nguồn tham chiếu' : 'Reference'}</Heading><a className="inline-flex rounded-md text-body-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={selectedCertificate.referenceUrl} target="_blank" rel="noopener noreferrer">{language === 'vi' ? 'Xem thông tin chứng chỉ' : 'View certificate reference'}</a></section>
      </DialogBody>
      <DialogFooter><Button variant="outline" size="sm" onClick={() => setSelectedCertificate(null)}>{language === 'vi' ? 'Đóng' : 'Close'}</Button></DialogFooter>
    </Dialog>}
    {selected && <ReviewModuleDetail exclusion={selected.exclusion} outsideScope={selected.stepId === null} scope={scope} module={selected.module} included={selected.stepId !== null && (chosen[selected.stepId] ?? []).includes(optionKey(selected.module))} disabled={blocked || !selected.stepId || !editableStep(detail.plan.steps.find(step => step.id === selected.stepId)!)} onClose={() => setSelected(null)} onChange={include => { if (selected.stepId) change(selected.stepId, selected.module, include) }} />}
  </div>
}

function ReviewModuleDetail({ scope, module, included, disabled, outsideScope, exclusion, onClose, onChange }: { exclusion?: string | null; outsideScope: boolean; scope: string; module: RuleModuleOption; included: boolean; disabled: boolean; onClose: () => void; onChange: (include: boolean) => void }) {
  const { t, language } = useTranslation()
  const vi = language === 'vi'
  const query = useQuery({ queryKey: ['moduleReviewDetail', scope, module.moduleId, module.moduleRevision], queryFn: ({ signal }) => moduleRequest<ModuleDocument>('/modules/' + encodeURIComponent(module.moduleId), 'GET', undefined, signal), retry: false })
  const payload = query.data?.revisions.find(revision => revision.number === module.moduleRevision)?.payload
  const lessons = payload?.content.lessons?.length ? payload.content.lessons : payload?.content.markdown?.trim() ? [{
    id: payload.content.id, title: payload.title, type: 'TEXT' as const,
    body: payload.content.markdown, bodyFormat: 'MARKDOWN' as const,
    durationSeconds: payload.duration * 60, durationSource: 'MANUAL' as const,
    videoSource: null, assetId: null, videoUrl: null,
  }] : []
  return <Dialog open size="wide" className="max-w-6xl h-[85dvh]" onOpenChange={open => { if (!open) onClose() }} ariaLabel={module.title}>
    <DialogHeader className="border-b border-border pb-4">
      <DialogTitle className="min-w-0"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><BookOpen className="size-5" /></span><span className="break-words [overflow-wrap:anywhere]">{module.title}</span></DialogTitle>
      <DialogDescription>{vi ? 'Xem nội dung module của phiên bản trong lộ trình đang duyệt.' : 'Preview the module revision used in this pathway.'}</DialogDescription>
    </DialogHeader>
    <DialogBody className="space-y-5 py-2">
      {query.data?.createdBy === 'DEVELOPMENT_SEED' && <div className="space-y-2 rounded-lg bg-muted/40 p-3"><Badge variant="secondary">{t('moduleReview.seedLabel')}</Badge><Text variant="caption">{t('moduleReview.seedHelp')}</Text></div>}
      {query.isPending && <LoadingCard label={t('initialPathway.loading')} />}
      {query.error && <InitialPathwayFeedback error={query.error} onRetry={() => void query.refetch()} />}
      {!query.isPending && !query.error && !payload && <Text role="status">{t('initialPathway.state.UNAVAILABLE')}</Text>}
      {payload && <>
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background p-4" aria-label={vi ? 'Thông tin module' : 'Module information'}>
          <Badge variant="secondary">{t('knowledgeLevel.' + payload.knowledgeLevel)}</Badge><Badge variant="outline">{payload.duration} {t('moduleReview.minutes')}</Badge>
          <Badge variant="outline">{vi ? 'Phiên bản nội dung' : 'Content version'} {module.contentVersion}</Badge>
          <Badge variant="outline">{lessons.length} {vi ? 'bài học' : 'lessons'}</Badge>
        </section>
        <section className="min-w-0 space-y-3"><Heading level={3} size="subsection">{vi ? 'Nội dung học' : 'Learning content'}</Heading>
          {lessons.length ? <LearningContentPreview key={`${module.moduleId}:${module.moduleRevision}`} lessons={lessons} label={`${vi ? 'Phiên bản nội dung' : 'Content version'} ${module.contentVersion}`} /> : <Text role="status" className="rounded-lg border border-border bg-muted/20 p-4">{vi ? 'Phiên bản module này chưa có nội dung bài học để xem.' : 'No lesson content is available for this module revision.'}</Text>}
        </section>
      </>}
    </DialogBody>
    <DialogFooter className="flex-wrap"><div className="mr-auto max-w-sm self-center">{outsideScope && <Text variant="body-sm" tone="foreground">{exclusion ?? t('moduleReview.notEligible')}</Text>}</div><Button size="sm" variant="outline" onClick={onClose}>{t('common.close')}</Button><Button size="sm" variant={included ? 'destructive' : 'primary'} disabled={disabled} onClick={() => onChange(!included)}>{t('moduleReview.' + (included ? 'exclude' : 'include'))}</Button></DialogFooter>
  </Dialog>
}
