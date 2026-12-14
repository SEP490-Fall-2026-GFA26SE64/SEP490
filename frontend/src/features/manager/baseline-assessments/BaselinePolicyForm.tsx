import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import { Gauge } from 'lucide-react'
import { DialogBody } from '../../../shared/components/ui/Dialog'
import { Input } from '../../../shared/components/ui/Input'
import { Progress } from '../../../shared/components/ui/Progress'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { AssessmentTimingFields } from './AssessmentTimingFields'
import { diffSnapshots, fill, levelIssues, memberPapers, minutesLabel, snapshotFromEditor, snapshotFromPolicy, type BaselineFormLevel } from './baselinePolicyPreview'
import { ChecksStatus, ConfigReview, ReviewImpact, SectionInfoHint, type ReviewLevelRow, type ReviewPreviewRow, type ReviewTimingItem } from './ConfigReview'
import type { BaselineEditorState, PolicyWorkspace } from './scopedAssessmentPolicyApi'

export interface BaselineFormHandle { save: (dismiss?: boolean) => void; saveAndActivate: () => void }
/** What the dialog footer needs to enable Save & Activate and explain why it is disabled. */
export interface BaselineFormStatus { canActivate: boolean }

/**
 * One-page Baseline policy editor: knowledge-level counts and timing on the left, the expected paper per
 * Role level on the right. Bounds mirror the server; the preview only explains them earlier.
 * In `reviewing` mode the same state is shown read-only and compared with the active version before activation.
 */
export const BaselinePolicyForm = forwardRef<BaselineFormHandle, {
  workspace: PolicyWorkspace; locked: boolean; reviewing?: boolean; onSave: (state: BaselineEditorState, dismiss: boolean, activate?: boolean) => void; onDirtyChange: (dirty: boolean) => void; onStatusChange: (status: BaselineFormStatus) => void
}>(function BaselinePolicyForm({ workspace, locked, reviewing = false, onSave, onDirtyChange, onStatusChange }, ref) {
  const { language, t } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  const tr = (key: string, values: Record<string, string | number> = {}) => fill(t(`baselineConfig.${key}`), values)
  const progress = workspace.draft?.editorState, policy = workspace.draft?.configuration ?? workspace.active?.configuration
  const [initial] = useState(() => ({
    levels: workspace.capacities.map((capacity): BaselineFormLevel => {
      const row = progress?.levels.find(item => item.knowledgeLevel === capacity.knowledgeLevel)
      const configured = policy?.groups.find(item => item.knowledgeLevel === capacity.knowledgeLevel)
      const suggestedCount = Math.min(3, capacity.maxQuestions)
      const suggestedCorrect = Math.ceil(suggestedCount * 2 / 3)
      return { knowledgeLevel: capacity.knowledgeLevel, count: String(row?.totalCount ?? configured?.totalCount ?? (suggestedCount > 0 ? suggestedCount : '')), correct: String(row?.requiredCorrectCount ?? configured?.requiredCorrectCount ?? (suggestedCorrect > 0 ? suggestedCorrect : '')) }
    }),
    seconds: String(progress?.timePerQuestionSeconds ?? policy?.baselineTiming?.secondsPerQuestion ?? 60),
    wait: progress?.retakeWaitSeconds != null || policy?.retakeWaitSeconds != null ? String((progress?.retakeWaitSeconds ?? policy?.retakeWaitSeconds ?? 0) / 60) : '1', attempts: String(progress?.maxAttempts ?? policy?.maxAttempts ?? 3),
  }))
  const [values, setValues] = useState(initial), [invalid, setInvalid] = useState(false)
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const issues = values.levels.map(row => levelIssues(row, workspace.capacities.find(item => item.knowledgeLevel === row.knowledgeLevel)))
  const papers = memberPapers(workspace, values.levels, values.seconds)
  const fieldsOk = values.levels.length > 0 && issues.every(issue => issue.count === null && issue.correct === null)
  const papersOk = papers.every(paper => paper.complete && !paper.over)
  const integer = (value: string, min: number, max = 2147483647) => {
    if (!value.trim()) return null
    const parsed = Number(value)
    if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw Error('Invalid configuration')
    return parsed
  }
  function snapshot(next: 1 | 3): BaselineEditorState {
    const levels = values.levels.map(row => {
      const capacity = workspace.capacities.find(item => item.knowledgeLevel === row.knowledgeLevel)
      const totalCount = integer(row.count, 1, capacity?.maxQuestions ?? 0), requiredCorrectCount = integer(row.correct, 1, totalCount ?? capacity?.maxQuestions ?? 0)
      if (totalCount !== null && requiredCorrectCount !== null && requiredCorrectCount > totalCount || next > 1 && (totalCount === null || requiredCorrectCount === null)) throw Error('Invalid count')
      return { knowledgeLevel: row.knowledgeLevel, totalCount, requiredCorrectCount }
    })
    const waitSeconds = Number(values.wait) * 60
    if (values.wait.trim() && (!Number.isFinite(waitSeconds) || Math.abs(waitSeconds - Math.round(waitSeconds)) > 0.000001)) throw Error('Invalid wait')
    const timePerQuestionSeconds = integer(values.seconds, 1), retakeWaitSeconds = integer(values.wait.trim() ? String(Math.round(waitSeconds)) : '', 0), maxAttempts = integer(values.attempts, 1)
    if (!levels.length || next === 3 && (timePerQuestionSeconds === null || retakeWaitSeconds === null || maxAttempts === null)) throw Error('Complete configuration')
    for (const member of workspace.scope.memberLevels ?? []) {
      const count = member.groups.reduce((sum, group) => sum + (levels.find(row => row.knowledgeLevel === group.requirement.knowledgeLevel)?.totalCount ?? 0), 0)
      if (count > workspace.maxPaperItems || timePerQuestionSeconds !== null && count * timePerQuestionSeconds > 2147483647) throw Error('Paper limit')
    }
    return { step: next, completed: next === 3, levels, timeLimitSeconds: null, timePerQuestionSeconds, retakeWaitSeconds, maxAttempts }
  }
  // Timing is checked on its own so the checklist does not blame timing for a count problem.
  const timingOk = (() => {
    const whole = (value: string, min: number) => value.trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= min
    const wait = Number(values.wait) * 60
    return whole(values.seconds, 1) && whole(values.attempts, 1) && values.wait.trim() !== '' && Number.isFinite(wait) && wait >= 0 && Math.abs(wait - Math.round(wait)) <= 0.000001
  })()
  const completeOk = (() => { try { snapshot(3); return true } catch { return false } })()
  const canActivate = workspace.scope.ready && fieldsOk && papersOk && timingOk && completeOk
  const reviewSnapshots = (() => {
    if (!reviewing || !completeOk) return null
    const after = snapshotFromEditor(snapshot(3))
    if (!after) return null
    const before = workspace.active ? snapshotFromPolicy(workspace.active.configuration) : null
    return { before, after, rows: diffSnapshots(before, after) }
  })()
  const reviewChanges = reviewSnapshots ? reviewSnapshots.rows.filter(row => row.changed).length : 0
  const baseName = workspace.active ? `v${workspace.active.version}` : null
  const formatSeconds = (value: number | null) => value === null ? '—' : fill(t('configReview.unitSeconds'), { n: value })
  const formatAttempts = (value: number | null) => value === null ? '—' : fill(t('configReview.unitAttempts'), { n: value })
  const formatWait = (value: number | null) => value === null ? '—' : value === 0 ? t('configReview.unitWaitNone') : fill(t('configReview.unitMinutes'), { n: value })
  const reviewLevels: ReviewLevelRow[] = reviewSnapshots ? values.levels.map(row => {
    const afterLevel = reviewSnapshots.after.levels[row.knowledgeLevel]
    const beforeLevel = reviewSnapshots.before?.levels[row.knowledgeLevel] ?? null
    const skillCount = new Set(workspace.scope.groups.filter(group => group.requirement.knowledgeLevel === row.knowledgeLevel).map(group => group.skillName)).size
    return {
      key: row.knowledgeLevel,
      label: t('knowledgeLevel.' + row.knowledgeLevel),
      subtitle: tr('skills', { n: skillCount }),
      before: beforeLevel ? { count: beforeLevel.count, correct: beforeLevel.correct } : null,
      after: afterLevel ? { count: afterLevel.count, correct: afterLevel.correct } : { count: 0, correct: 0 },
    }
  }) : []
  const reviewTiming: ReviewTimingItem[] = reviewSnapshots ? [
    { key: 'seconds', label: tr('history.seconds'), before: reviewSnapshots.before ? formatSeconds(reviewSnapshots.before.seconds) : null, after: formatSeconds(reviewSnapshots.after.seconds), changed: Boolean(reviewSnapshots.before && reviewSnapshots.before.seconds !== reviewSnapshots.after.seconds) },
    { key: 'attempts', label: tr('history.attempts'), before: reviewSnapshots.before ? formatAttempts(reviewSnapshots.before.attempts) : null, after: formatAttempts(reviewSnapshots.after.attempts), changed: Boolean(reviewSnapshots.before && reviewSnapshots.before.attempts !== reviewSnapshots.after.attempts) },
    { key: 'wait', label: tr('history.wait'), before: reviewSnapshots.before ? formatWait(reviewSnapshots.before.waitMinutes) : null, after: formatWait(reviewSnapshots.after.waitMinutes), changed: Boolean(reviewSnapshots.before && reviewSnapshots.before.waitMinutes !== reviewSnapshots.after.waitMinutes) },
  ] : []
  const reviewPaperRows: ReviewPreviewRow[] = papers.map(paper => ({
    id: paper.id,
    label: paper.name,
    meta: `${tr('paperQuestions', { q: paper.questions })}${paper.seconds !== null && paper.complete ? ` · ${tr('paperMinutes', { m: minutesLabel(paper.seconds) })}` : ''}`,
    submeta: tr('paperSkills', { n: paper.skillCount }),
  }))
  useEffect(() => { onDirtyChange(dirty) }, [dirty, onDirtyChange])
  useEffect(() => { onStatusChange({ canActivate }) }, [canActivate, onStatusChange])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  // A draft keeps partial values; a complete form is saved as a finished checkpoint.
  function save(dismiss = false) { try { const state = (() => { try { return snapshot(3) } catch { return snapshot(1) } })(); setInvalid(false); onSave(state, dismiss) } catch { setInvalid(true) } }
  function saveAndActivate() { try { const state = snapshot(3); setInvalid(false); onSave(state, false, true) } catch { setInvalid(true) } }
  useImperativeHandle(ref, () => ({ save, saveAndActivate }))
  const timingErrors = Object.fromEntries((['seconds', 'attempts', 'wait'] as const).filter(field => {
    const raw = values[field], n = Number(raw), seconds = n * 60
    return !raw.trim() || (field === 'wait' ? !Number.isFinite(seconds) || seconds < 0 || seconds > 2147483647 || Math.abs(seconds - Math.round(seconds)) > 0.000001 : !Number.isSafeInteger(n) || n < 1 || n > 2147483647)
  }).map(field => [field, `baseline-${field}-issue`]))
  const detailChecks = values.levels.flatMap((row, index) => (['count', 'correct'] as const).flatMap(field => {
    const issue = issues[index][field]
    return issue ? [{ id: `baseline-${row.knowledgeLevel}-${field}-issue`, ok: false, label: `${t('knowledgeLevel.' + row.knowledgeLevel)} · ${tr(field)}: ${tr(`issues.${issue}`, { max: field === 'correct' && issues[index].count === null ? row.count : workspace.capacities.find(item => item.knowledgeLevel === row.knowledgeLevel)?.maxQuestions ?? 0 })}` }] : []
  }))
  const timingMessages = {
    seconds: copy('Seconds per question: enter a whole number from 1 to 2147483647.', 'Giây mỗi câu: nhập số nguyên từ 1 đến 2147483647.'),
    attempts: copy('Maximum attempts: enter a whole number from 1 to 2147483647.', 'Số lượt tối đa: nhập số nguyên từ 1 đến 2147483647.'),
    wait: copy('Retake wait: enter a nonnegative duration in whole seconds, at most 2147483647 seconds.', 'Chờ làm lại: nhập thời gian không âm theo giây nguyên, tối đa 2147483647 giây.'),
  }
  const checks = [
    { ok: workspace.scope.ready, label: tr('checkCatalog') },
    { ok: fieldsOk, label: tr('checkFields') },
    { ok: papersOk, label: tr('checkPapers', { max: workspace.maxPaperItems }) },
    { ok: timingOk, label: tr('checkTiming') },
  ]
  return <DialogBody className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
    {reviewing ? <ConfigReview label={tr('review.title')} title={tr('review.title')} baseName={baseName}
      summary={baseName ? (reviewChanges ? tr('review.compare', { name: baseName, n: reviewChanges }) : tr('review.noChanges', { name: baseName })) : tr('review.first')}
      levelsTitle={tr('questionsTitle')}
      levelColumns={{ level: tr('level'), count: tr('count'), correct: tr('correct') }}
      levels={reviewLevels}
      timingTitle={tr('timingTitle')}
      timingItems={reviewTiming}
      changedCount={reviewChanges} />
    : <div className="min-w-0 space-y-2.5">
      {!progress && !policy && <Text variant="caption">{copy('Suggested values are filled in. Adjust them to match your assessment.', 'Các ô đã có giá trị gợi ý. Bạn có thể sửa để phù hợp bài đánh giá.')}</Text>}
      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
          <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('questionsTitle')}</h3>
          {values.levels.length > 0 && <SectionInfoHint label={tr('questionsTitle')} text={tr('questionsHint')} />}
        </div>
        {!values.levels.length ? <Text role="status" variant="body-sm" className="p-3.5">{!workspace.scope.groups.length ? copy('No required Skills are configured for this Role. Configure its Role requirements first.', 'Vị trí chưa được cấu hình kỹ năng yêu cầu. Hãy hoàn tất yêu cầu của vị trí trước.') : copy('No eligible questions. Add and publish questions for this Role’s required Skills first.', 'Chưa có câu hỏi hợp lệ. Thêm và xuất bản câu hỏi cho Skill của vị trí trước.')}</Text> : <div className="overflow-x-auto"><table className="w-full min-w-[34rem] table-fixed text-left text-body-sm"><thead className="border-b border-border bg-muted/40 text-caption uppercase tracking-wide text-muted-foreground"><tr>
          <th scope="col" className="w-[36%] px-3 py-1.5 font-semibold">{tr('level')}</th><th scope="col" className="w-[32%] px-3 py-1.5 font-semibold">{tr('count')}</th><th scope="col" className="w-[32%] px-3 py-1.5 font-semibold">{tr('correct')}</th>
        </tr></thead><tbody>{values.levels.map((row, index) => {
            const capacity = workspace.capacities.find(item => item.knowledgeLevel === row.knowledgeLevel), maximum = capacity?.maxQuestions ?? 0
            const issue = issues[index], used = Number(row.count)
            const skills = new Set(workspace.scope.groups.filter(group => group.requirement.knowledgeLevel === row.knowledgeLevel).map(group => group.skillName))
            const input = (field: 'count' | 'correct') => <div className="space-y-0.5"><div className="flex items-center gap-1.5">
              <Input className={`h-8 w-[4.25rem] text-body-sm ${issue[field] ? 'border-destructive focus:border-destructive focus:ring-destructive' : ''}`} type="number" required min={1} max={Math.max(0, field === 'correct' && issue.count === null ? used : maximum)} step={1} aria-invalid={issue[field] !== null} aria-describedby={issue[field] ? `baseline-${row.knowledgeLevel}-${field}-issue` : undefined}
                aria-label={`${t('knowledgeLevel.' + row.knowledgeLevel)} ${copy(field === 'count' ? 'questions' : 'correct', field === 'count' ? 'số câu' : 'số câu đúng')}`} value={row[field]} disabled={locked || maximum < 1}
                onChange={event => setValues(previous => ({ ...previous, levels: previous.levels.map((item, position) => position === index ? { ...item, [field]: event.target.value } : item) }))} /></div>
            </div>
            return <tr key={row.knowledgeLevel} className="border-t border-border align-middle">
              <th scope="row" className="px-3 py-1.5 font-normal"><Text as="span" variant="body-sm" tone="foreground" className="block font-semibold leading-tight">{t('knowledgeLevel.' + row.knowledgeLevel)}</Text><Text as="span" variant="caption" className="block leading-tight">{tr('skills', { n: skills.size })}</Text></th>
              <td className="px-3 py-1.5">{input('count')}</td>
              <td className="px-3 py-1.5">{input('correct')}</td>

            </tr>
          })}</tbody></table></div>}
        </section>
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
            <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('timingTitle')}</h3>
            <SectionInfoHint label={tr('timingTitle')} text={tr('timingNote')} />
          </div>
          <div className="p-3">
            <AssessmentTimingFields errors={timingErrors} compact values={values} disabled={locked} onChange={(field, value) => setValues(previous => ({ ...previous, [field]: value }))} />
          </div>
        </section>
      </div>}
    {reviewing ? <aside aria-label={t('configReview.impactTitle')} className="min-w-0 space-y-2.5 lg:sticky lg:top-0"><ReviewImpact changes={reviewChanges} baseName={baseName} checks={checks} warning={tr('review.warning')} previewTitle={tr('previewTitle')} previewRows={reviewPaperRows} /></aside>
      : <aside aria-label={tr('previewTitle')} className="min-w-0 space-y-2.5 lg:sticky lg:top-0">
      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
          <h3 className="flex items-center gap-1.5 text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover"><Gauge aria-hidden="true" className="size-3.5 text-primary" />{tr('previewTitle')}</h3>
          <Text as="span" variant="caption" className="text-primary-hover/80">{tr('previewHint')}</Text>
        </div>
        <div className="space-y-2 p-3">
          {!papers.length ? <Text variant="body-sm">{tr('previewEmpty')}</Text> : <ul className="divide-y divide-border" aria-live="polite">{papers.map(paper => <li key={paper.id} className="space-y-1 py-1.5 first:pt-0 last:pb-0" data-testid={`baseline-paper-${paper.id}`}>
            <div className="flex items-baseline justify-between gap-2"><Text as="span" variant="body-sm" tone="foreground" className="font-semibold">{paper.name}</Text>
              <Text as="span" variant="body-sm" tone={paper.over ? 'destructive' : 'foreground'} className="font-semibold tabular-nums">{tr('paperQuestions', { q: paper.questions })}{paper.seconds !== null && paper.complete && ` · ${tr('paperMinutes', { m: minutesLabel(paper.seconds) })}`}</Text></div>
            <div className="flex items-center gap-2"><Progress className="flex-1" value={paper.questions} max={Math.max(1, workspace.maxPaperItems)} variant={paper.over ? 'destructive' : paper.questions > workspace.maxPaperItems * 0.85 ? 'warning' : 'success'} aria-label={`${paper.name}: ${tr('paperQuestions', { q: paper.questions })}`} />
              <Text as="span" variant="caption" className="shrink-0">{tr('paperSkills', { n: paper.skillCount })}</Text></div>
            {paper.over ? <Text role="alert" variant="caption" tone="destructive" className="block font-semibold">{tr('paperOver', { max: workspace.maxPaperItems, n: paper.excess })}</Text> : !paper.complete && <Text as="span" variant="caption" className="block">{tr('paperIncomplete')}</Text>}
          </li>)}</ul>}
          <Text variant="caption" className="block border-t border-border pt-2">{tr('paperLimit', { max: workspace.maxPaperItems })}</Text>
        </div>
      </section>
      <ChecksStatus title={tr('checksTitle')} checks={[...detailChecks, ...Object.entries(timingErrors).map(([field, id]) => ({ id, ok: false, label: timingMessages[field as keyof typeof timingMessages] })), ...(!workspace.scope.ready ? [{ ok: false, label: tr('checkCatalog') }] : []), ...(!papersOk && fieldsOk ? [{ ok: false, label: tr('checkPapers', { max: workspace.maxPaperItems }) }] : [])]} />
      {invalid && <Text role="alert" tone="destructive" variant="body-sm">{copy('Fix the highlighted fields and Role levels before saving.', 'Sửa các ô và Role Level được đánh dấu trước khi lưu.')}</Text>}
    </aside>}
  </DialogBody>
})
