import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Gauge, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Input } from '../../../shared/components/ui/Input'
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { ManagementDialog } from '../../../shared/components/ui/ManagementUi'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { useToast } from '../../../shared/hooks/useToast'
import { AdaptiveBaselineApiError } from './adaptiveBaselineApi'
import { AssessmentTimingFields } from './AssessmentTimingFields'
import { fill, minutesLabel } from './baselinePolicyPreview'
import { BankUsageCell, ChecksStatus, ConfigReview, ConfigSteps, ReviewImpact, SectionInfoHint, type ReviewLevelRow, type ReviewPreviewRow, type ReviewTimingItem } from './ConfigReview'
import { readSharedSkill, sendSharedSkill, type SharedCommand, type SharedWorkspace } from './sharedSkillAssessmentApi'
import { SHARED_LEVELS, configurationFromForm, diffShared, formFromConfiguration, levelSummary, ruleIssues, sharedPassRate, timingIssue, type SharedFormRule, type SharedLevel } from './sharedSkillPreview'

const FIELDS = ['count', 'correct', 'mandatory'] as const

/**
 * Shared Skill Assessment editor: one page (levels, bank usage and timing with a live summary), then a Review step that
 * compares the result with the active configuration. Activation is only offered from Review. Typed values are kept as
 * entered and explained at the field; the server bounds are the same, so nothing is silently clamped.
 */
export function SharedSkillEditor({ initial, onClose }: { initial: SharedWorkspace; onClose: (action?: SharedCommand['action']) => void }) {
  const { t } = useTranslation(), { toast } = useToast(), tr = (key: string, values: Record<string, string | number> = {}) => fill(t(`skillConfig.${key}`), values)
  const levelName = (level: SharedLevel) => level === 'PREREQUISITE' ? tr('prerequisite') : t('knowledgeLevel.' + level)
  const [workspace, setWorkspace] = useState(initial)
  const source = (value: SharedWorkspace) => value.draft?.configuration ?? value.active?.configuration ?? value.defaults
  const [saved, setSaved] = useState(() => formFromConfiguration(source(initial))), [form, setForm] = useState(saved)
  const [mode, setMode] = useState<'edit' | 'review'>('edit'), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState<'discard' | 'abandon' | null>(null), [retry, setRetry] = useState<SharedCommand | null>(null), [running, setRunning] = useState<SharedCommand['action'] | null>(null)
  const flight = useRef(false), locked = busy || Boolean(retry)
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  useEffect(() => {
    if (!dirty && !retry) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, retry])
  // Published questions change the limits; refresh them while the editor is open.
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setInterval(() => { void readSharedSkill(0, controller.signal).then(value => setWorkspace(current => ({ ...current, capacities: value.capacities, capacityHash: value.capacityHash, defaults: value.defaults }))).catch(() => { }) }, 15000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [])
  const capacity = (level: SharedLevel) => workspace.capacities.find(item => item.level === level)
  const issues = Object.fromEntries(SHARED_LEVELS.map(level => [level, ruleIssues(form.rules[level], capacity(level))])) as Record<SharedLevel, ReturnType<typeof ruleIssues>>
  const timing = timingIssue(form)
  const fieldsOk = SHARED_LEVELS.every(level => !issues[level].count && !issues[level].correct && !issues[level].mandatory)
  const bankOk = workspace.capacities.some(item => item.maxQuestions > 0), nameOk = form.name.trim() !== ''
  const configuration = (() => { try { return configurationFromForm(form, workspace.capacities) } catch { return null } })()
  const canSave = configuration !== null, canActivate = canSave && bankOk
  // Review is only meaningful for a valid configuration; an invalid one falls back to the editor.
  const reviewing = mode === 'review' && canActivate
  const checks = [{ ok: nameOk, label: tr('checkName') }, { ok: fieldsOk, label: tr('checkFields') }, { ok: !timing, label: tr('checkTiming') }, { ok: bankOk, label: tr('checkBank') }]

  function update(level: SharedLevel, field: keyof SharedFormRule, value: string) { setRetry(null); setForm(current => ({ ...current, rules: { ...current.rules, [level]: { ...current.rules[level], [field]: value } } })) }
  async function send(action: SharedCommand['action'], same?: SharedCommand) {
    if (flight.current) return
    if (action !== 'ABANDON' && !same && !configuration) { setError(tr('fixFields')); return }
    flight.current = true; setBusy(true); setError(''); setRunning(action)
    const command = same ?? { commandKey: crypto.randomUUID(), action, draftId: workspace.draft?.id ?? null, expectedRevision: workspace.draft?.revision ?? 0, expectedActivationRevision: workspace.activationRevision, capacityHash: workspace.capacityHash, configuration: action === 'ABANDON' ? null : configuration }
    setRetry(command)
    try {
      const result = await sendSharedSkill(command)
      setWorkspace(result); setRetry(null)
      if (action === 'SAVE_DRAFT' && reviewing) { const next = formFromConfiguration(source(result)); setSaved(next); setForm(next); setError(''); toast({ variant: 'success', title: tr('draftSaved'), description: tr('keepsActive'), duration: 4000 }); return }
      onClose(command.action)
    } catch (failure) {
      if (failure instanceof AdaptiveBaselineApiError && failure.status >= 400 && failure.status < 500) setRetry(null)
      const code = failure instanceof AdaptiveBaselineApiError ? failure.code : 'NETWORK_ERROR'
      setError(t(`skillConfig.errors.${code}`, tr('errors.UNKNOWN')))
      const refreshed = await readSharedSkill().catch(() => null)
      if (refreshed) setWorkspace(current => ({ ...current, capacities: refreshed.capacities, capacityHash: refreshed.capacityHash, defaults: refreshed.defaults }))
    } finally { flight.current = false; setBusy(false); setRunning(null); setConfirmation(null) }
  }
  function reloadSaved() {
    void readSharedSkill().then(value => { const next = formFromConfiguration(source(value)); setWorkspace(value); setSaved(next); setForm(next); setRetry(null); setError(''); setMode('edit') }).catch(failure => setError(String(failure.message ?? failure)))
  }
  const close = () => { if (locked) return; if (dirty) setConfirmation('discard'); else onClose() }
  const reviewRows = configuration ? diffShared(workspace.active?.configuration ?? null, configuration) : []
  const reviewChanges = reviewRows.filter(row => row.changed).length
  const activeConfig = workspace.active?.configuration ?? null
  const formatSeconds = (value: number) => fill(t('configReview.unitSeconds'), { n: value })
  const formatAttempts = (value: number) => fill(t('configReview.unitAttempts'), { n: value })
  const formatWait = (seconds: number) => seconds === 0 ? t('configReview.unitWaitNone') : fill(t('configReview.unitMinutes'), { n: seconds / 60 })
  const reviewLevels: ReviewLevelRow[] = configuration ? SHARED_LEVELS.map(level => {
    const afterRule = level === 'PREREQUISITE' ? configuration.prerequisite : configuration.levels[level]
    const beforeRule = activeConfig ? (level === 'PREREQUISITE' ? activeConfig.prerequisite : activeConfig.levels[level]) : null
    return {
      key: level,
      label: levelName(level),
      before: beforeRule ? { count: beforeRule.totalCount, correct: beforeRule.requiredCorrectCount, mandatory: beforeRule.mandatoryCount } : null,
      after: { count: afterRule.totalCount, correct: afterRule.requiredCorrectCount, mandatory: afterRule.mandatoryCount },
    }
  }) : []
  const reviewTiming: ReviewTimingItem[] = configuration ? [
    { key: 'seconds', label: tr('fields.seconds'), before: activeConfig ? formatSeconds(activeConfig.secondsPerQuestion) : null, after: formatSeconds(configuration.secondsPerQuestion), changed: Boolean(activeConfig && activeConfig.secondsPerQuestion !== configuration.secondsPerQuestion) },
    { key: 'attempts', label: tr('fields.attempts'), before: activeConfig ? formatAttempts(activeConfig.maxAttempts) : null, after: formatAttempts(configuration.maxAttempts), changed: Boolean(activeConfig && activeConfig.maxAttempts !== configuration.maxAttempts) },
    { key: 'wait', label: tr('fields.wait'), before: activeConfig ? formatWait(activeConfig.retakeWaitSeconds) : null, after: formatWait(configuration.retakeWaitSeconds), changed: Boolean(activeConfig && activeConfig.retakeWaitSeconds !== configuration.retakeWaitSeconds) },
  ] : []
  const reviewSummaryRows: ReviewPreviewRow[] = SHARED_LEVELS.map(level => {
    const summary = levelSummary(form.rules[level], form.seconds), rate = sharedPassRate(form.rules[level])
    return {
      id: level,
      label: levelName(level),
      meta: `${summary.questions === null ? '—' : tr('summaryQuestions', { q: summary.questions })}${summary.seconds !== null ? ` · ${tr('summaryMinutes', { m: minutesLabel(summary.seconds) })}` : ''}`,
      submeta: `${level === 'PREREQUISITE' ? tr('perGroup') : tr('perSkill')}${rate !== null ? ` · ${tr('passRate', { n: rate })}` : ''}`,
    }
  })

  const editor = <div className="min-w-0 space-y-2.5">
    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-primary/15 bg-secondary/40 px-3.5 py-2">
      <label className="flex min-w-0 flex-1 items-center gap-2.5">
        <Text as="span" variant="caption" className="shrink-0 font-bold uppercase tracking-wide text-primary-hover">{tr('name')}</Text>
        <Input className="h-8 bg-card text-body-sm" maxLength={200} value={form.name} disabled={locked} aria-invalid={!nameOk} onChange={event => { setRetry(null); setForm(current => ({ ...current, name: event.target.value })) }} />
      </label>
      <SectionInfoHint label={tr('name')} text={tr('nameHint')} />
    </div>
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
        <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('questionsTitle')}</h3>
        <SectionInfoHint label={tr('questionsTitle')} text={tr('questionsHint')} />
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[40rem] table-fixed text-left text-body-sm">
        <thead className="border-b border-border bg-muted/40 text-caption uppercase tracking-wide text-muted-foreground"><tr>
          <th scope="col" className="w-[20%] px-3 py-1.5 font-semibold">{tr('level')}</th><th scope="col" className="w-[17%] px-3 py-1.5 font-semibold">{tr('count')}</th><th scope="col" className="w-[20%] px-3 py-1.5 font-semibold">{tr('correct')}</th><th scope="col" className="w-[16%] px-3 py-1.5 font-semibold">{tr('mandatory')}</th><th scope="col" className="w-[27%] px-3 py-1.5 font-semibold">{tr('bank')}</th>
        </tr></thead>
        <tbody>{SHARED_LEVELS.map(level => {
          const cap = capacity(level), maximum = cap?.maxQuestions ?? 0, rule = form.rules[level], issue = issues[level], rate = sharedPassRate(rule), used = Number(rule.count)
          const limit = (field: typeof FIELDS[number]) => field === 'count' ? (issue.count === 'aboveServer' ? 500 : maximum) : field === 'mandatory' && issue[field] === 'aboveMandatoryBank' ? cap?.mandatoryQuestions ?? 0 : rule.count
          const input = (field: typeof FIELDS[number]) => <div className="space-y-0.5">
            <div className="flex items-center gap-1.5"><Input className="h-8 w-[4.25rem] text-body-sm" type="number" required min={field === 'mandatory' ? 0 : 1} step={1} disabled={locked || maximum < 1} value={rule[field]} aria-invalid={issue[field] !== null}
              aria-label={`${levelName(level)} ${tr(`aria.${field}`)}`} aria-describedby={`skill-${level}-${field}-issue`} onChange={event => update(level, field, event.target.value)} />
              {field === 'correct' && rate !== null && <Text as="span" variant="caption" className="font-semibold tabular-nums" title={tr('passRate', { n: rate })}>{rate}%</Text>}</div>
            <Text id={`skill-${level}-${field}-issue`} variant="caption" tone="destructive" className="empty:hidden">{issue[field] ? tr(`issues.${issue[field]}`, { max: limit(field) }) : null}</Text>
          </div>
          return <tr key={level} className="border-t border-border align-middle">
            <th scope="row" className="px-3 py-1.5 font-normal"><Text as="span" variant="body-sm" tone="foreground" className="block font-semibold leading-tight">{levelName(level)}</Text>
              <Text as="span" variant="caption" className="block leading-tight">{tr('skillsWith', { n: cap?.skillCount ?? 0 })}{(cap?.skippedSkills ?? 0) > 0 && ` · ${tr('skipped', { n: cap!.skippedSkills })}`}</Text></th>
            <td className="px-3 py-1.5">{input('count')}</td>
            <td className="px-3 py-1.5">{input('correct')}</td>
            <td className="px-3 py-1.5">{input('mandatory')}</td>
            <td className="px-3 py-1.5 align-middle">{maximum < 1 ? <Text as="span" variant="caption" className="block">{tr('noBank')}</Text>
              : <BankUsageCell used={Number.isFinite(used) ? used : 0} max={maximum} over={issue.count === 'aboveBank'} label={levelName(level)} details={[
                tr('mandatoryBank', { n: cap!.mandatoryQuestions }),
                cap!.limitingSkills.length > 0 && <>{tr('limitedBy')}: <span className="font-semibold text-foreground">{cap!.limitingSkills.join(', ')}</span></>,
              ]} />}</td>
          </tr>
        })}</tbody>
      </table></div>
    </section>
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
        <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('timingTitle')}</h3>
        <SectionInfoHint label={tr('timingTitle')} text={tr('timingNote')} />
      </div>
      <div className="p-3">
        <AssessmentTimingFields compact maxSeconds={3600} disabled={locked} values={form} onChange={(field, value) => { setRetry(null); setForm(current => ({ ...current, [field]: value })) }} />
        {timing && <Text variant="caption" tone="destructive" className="mt-1.5 block">{tr(`timing.${timing}`)}</Text>}
      </div>
    </section>
  </div>

  const baseName = workspace.active ? `v${workspace.active.version}` : null
  const review = <ConfigReview label={tr('review.title')} title={tr('review.title')} baseName={baseName}
    summary={baseName ? (reviewChanges ? tr('review.compare', { name: baseName, n: reviewChanges }) : tr('review.noChanges', { name: baseName })) : tr('review.first')}
    nameItem={configuration ? { label: tr('name'), before: activeConfig ? activeConfig.name : null, after: configuration.name, changed: Boolean(activeConfig && activeConfig.name !== configuration.name) } : undefined}
    levelsTitle={tr('questionsTitle')}
    levelColumns={{ level: tr('level'), count: tr('count'), correct: tr('correct'), mandatory: tr('mandatory') }}
    levels={reviewLevels}
    showMandatory
    timingTitle={tr('timingTitle')}
    timingItems={reviewTiming}
    changedCount={reviewChanges} />

  return <><ManagementDialog open size="wide" className="max-w-6xl p-5 sm:p-6" onOpenChange={open => { if (!open) close() }} ariaLabel={tr('dialog')}>
    <DialogHeader className="mb-3 space-y-1"><DialogTitle><SlidersHorizontal className="size-5 text-primary" />{tr('title')}</DialogTitle><DialogDescription>{tr('description')}</DialogDescription>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5"><div className="flex flex-wrap gap-2">{workspace.active && <Badge variant="success">{tr('active')} · v{workspace.active.version}</Badge>}{workspace.draft && <Badge variant="secondary">{tr('draftSaved')}</Badge>}{dirty && <Badge variant="warning">{tr('unsaved')}</Badge>}</div><ConfigSteps reviewing={reviewing} canReview={canActivate} onStepChange={next => { if (next) setError(''); setMode(next ? 'review' : 'edit') }} /></div>
    </DialogHeader>
    {error && <div className="mb-2.5 flex flex-wrap items-center gap-2"><Text role="alert" tone="destructive" className="w-full">{error}</Text><Button size="sm" variant="outline" disabled={busy} onClick={reloadSaved}>{tr('reload')}</Button>{retry && <Button size="sm" variant="outline" disabled={busy} onClick={() => void send(retry.action, retry)}>{tr('retry')}</Button>}</div>}
    <DialogBody className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      {reviewing ? review : editor}
      {reviewing ? <aside aria-label={t('configReview.impactTitle')} className="min-w-0 space-y-2.5 lg:sticky lg:top-0"><ReviewImpact changes={reviewChanges} baseName={baseName} checks={checks} warning={tr('review.warning')} previewTitle={tr('summaryTitle')} previewRows={reviewSummaryRows} /></aside>
        : <aside aria-label={tr('summaryTitle')} className="min-w-0 space-y-2.5 lg:sticky lg:top-0">
          <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
              <h3 className="flex items-center gap-1.5 text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover"><Gauge aria-hidden="true" className="size-3.5 text-primary" />{tr('summaryTitle')}</h3>
              <Text as="span" variant="caption" className="text-primary-hover/80">{tr('summaryHint')}</Text>
            </div>
            <ul className="divide-y divide-border p-3" aria-live="polite">{SHARED_LEVELS.map(level => {
              const summary = levelSummary(form.rules[level], form.seconds), rate = sharedPassRate(form.rules[level]); return <li key={level} className="py-1.5 first:pt-0 last:pb-0" data-testid={`skill-summary-${level}`}>
                <div className="flex items-baseline justify-between gap-2"><Text as="span" variant="body-sm" tone="foreground" className="font-semibold">{levelName(level)}</Text>
                  <Text as="span" variant="body-sm" tone="foreground" className="font-semibold tabular-nums">{summary.questions === null ? '—' : tr('summaryQuestions', { q: summary.questions })}{summary.seconds !== null && ` · ${tr('summaryMinutes', { m: minutesLabel(summary.seconds) })}`}</Text></div>
                <Text as="span" variant="caption" className="block">{level === 'PREREQUISITE' ? tr('perGroup') : tr('perSkill')}{rate !== null && ` · ${tr('passRate', { n: rate })}`}</Text>
              </li>
            })}</ul>
          </section>
          <ChecksStatus title={tr('checksTitle')} checks={checks} />
        </aside>}
    </DialogBody>
    <DialogFooter className="mt-3 flex-wrap pt-3">
      {reviewing ? <>
        <Button variant="outline" className="mr-auto" leftIcon={<ArrowLeft size={14} />} disabled={locked} onClick={() => setMode('edit')}>{tr('review.back')}</Button>
        <Button variant="secondary" disabled={locked || !canSave} isLoading={running === 'SAVE_DRAFT'} onClick={() => void send('SAVE_DRAFT')}>{tr('saveDraft')}</Button>
        <Button disabled={locked || !canActivate} isLoading={running === 'SAVE_ACTIVATE'} onClick={() => void send('SAVE_ACTIVATE')}>{tr('saveActivate')}</Button>
      </> : <>
        {workspace.draft && <Button variant="ghost" size="sm" className="mr-auto text-destructive" leftIcon={<Trash2 size={14} />} disabled={locked} onClick={() => setConfirmation('abandon')}>{tr('abandon')}</Button>}
        <Button variant="outline" disabled={locked} onClick={close}>{tr('close')}</Button>
        <Button variant="secondary" disabled={locked || !canSave} isLoading={running === 'SAVE_DRAFT'} onClick={() => void send('SAVE_DRAFT')}>{tr('saveDraft')}</Button>
        <Button disabled={locked || !canActivate} onClick={() => { setError(''); setMode('review') }}>{tr('review.open')}</Button>
        <Text variant="caption" role="status" tone={canActivate ? undefined : 'destructive'} className="w-full sm:text-right">{!canSave ? tr('blockedReason') : !canActivate ? tr('noBankReason') : tr('review.reason')}</Text>
      </>}
    </DialogFooter>
  </ManagementDialog>
    <ManagementDialog open={confirmation !== null} onOpenChange={open => { if (!open && !busy) setConfirmation(null) }} ariaLabel={tr('confirmDialog')}>
      <DialogHeader><DialogTitle>{confirmation === 'abandon' ? tr('abandonTitle') : tr('discardTitle')}</DialogTitle><DialogDescription>{tr('keepsActive')}</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmation(null)}>{tr('cancel')}</Button><Button variant="destructive" isLoading={busy} onClick={() => confirmation === 'abandon' ? void send('ABANDON') : onClose()}>{tr('confirm')}</Button></DialogFooter>
    </ManagementDialog></>
}
