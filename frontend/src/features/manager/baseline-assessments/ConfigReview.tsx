import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowRight, Check, CheckCircle2, ChevronDown, CircleAlert, Gauge, Info, ShieldCheck } from 'lucide-react'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { Progress } from '../../../shared/components/ui/Progress'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { cn } from '../../../shared/lib/utils'
import { fill } from './baselinePolicyPreview'

/**
 * Building blocks shared by the Baseline and Skill Assessment configuration dialogs: the Edit → Review steps,
 * a compact readiness checklist, the activation impact card, a one-line question-bank cell and the structured Review view.
 */
function useCopy() {
  const { t } = useTranslation()
  return (key: string, values: Record<string, string | number> = {}) => fill(t(`configReview.${key}`), values)
}

const sectionHeaderBar = 'flex items-center justify-between gap-2 border-b border-primary/15 bg-secondary/70 px-4 py-2 text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover'

export function ConfigSteps({
  reviewing,
  canReview = false,
  onStepChange,
}: {
  reviewing: boolean
  canReview?: boolean
  onStepChange?: (review: boolean) => void
}) {
  const tr = useCopy(), steps = [tr('steps.edit'), tr('steps.review')]
  return <ol aria-label={tr('steps.label')} className="flex flex-wrap items-center gap-2 text-caption font-semibold">
    {steps.map((step, index) => {
      const targetReview = index === 1
      const current = index === (reviewing ? 1 : 0), done = reviewing && index === 0
      const clickable = Boolean(onStepChange) && !current && (index === 0 || canReview)
      const content = <>
        <span aria-hidden="true" className={cn('flex size-5 items-center justify-center rounded-full border text-[length:var(--text-eyebrow)]',
          current ? 'border-primary bg-primary text-primary-foreground' : done ? 'border-primary/30 bg-secondary text-primary' : 'border-border text-muted-foreground')}>{done ? <Check className="size-3" /> : index + 1}</span>
        <span className={current ? 'text-foreground' : 'text-muted-foreground'}>{step}</span>
      </>
      return <li key={step} aria-current={current ? 'step' : undefined} className="flex items-center gap-2">
        {index > 0 && <span aria-hidden="true" className="h-px w-6 bg-border" />}
        {clickable
          ? <button type="button" onClick={() => onStepChange?.(targetReview)} className="flex items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer">{content}</button>
          : <span className="flex items-center gap-2">{content}</span>}
      </li>
    })}
  </ol>
}

export interface ReadinessCheck { ok: boolean; label: string }

function CheckList({ checks }: { checks: ReadinessCheck[] }) {
  const tr = useCopy()
  return <ul className="space-y-1.5">{checks.map(check => <li key={check.label} className="flex items-start gap-2 text-body-sm">
    {check.ok ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />}
    <span><span className="sr-only">{check.ok ? tr('passed') : tr('notMet')}</span>{check.label}</span>
  </li>)}</ul>
}

/** One status line when every check passes (expandable); the full list as soon as something needs attention. */
export function ChecksStatus({ title, checks }: { title: string; checks: ReadinessCheck[] }) {
  const tr = useCopy(), failing = checks.filter(check => !check.ok).length
  return <section aria-label={title} className="space-y-1.5 rounded-lg border border-border bg-card p-3">
    <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{title}</h3>
    {failing ? <><Text as="span" variant="caption" tone="destructive" className="block font-semibold">{tr('checksOpen', { n: failing, total: checks.length })}</Text><CheckList checks={checks} /></>
      : <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-body-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />{tr('checksPassed', { n: checks.length })}
          <ChevronDown aria-hidden="true" className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-2"><CheckList checks={checks} /></div>
      </details>}
  </section>
}

export interface ReviewPreviewRow {
  id: string
  label: string
  meta: string
  submeta?: string
}

/** Replaces the live summary while reviewing: activation impact, non-repetitive warning callout, and compact paper preview. */
export function ReviewImpact({
  changes,
  baseName,
  checks,
  warning,
  previewTitle,
  previewRows,
}: {
  changes: number
  baseName: string | null
  checks: ReadinessCheck[]
  warning?: string
  previewTitle?: string
  previewRows?: ReviewPreviewRow[]
}) {
  const tr = useCopy(), passed = checks.every(check => check.ok)
  return <div className="space-y-3">
    <section aria-label={tr('impactTitle')} className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-sm">
      <h3 className="flex items-center gap-2 text-[length:var(--text-card)] font-semibold"><ShieldCheck aria-hidden="true" className="size-4 text-primary" />{tr('impactTitle')}</h3>
      <dl className="space-y-2 text-body-sm">
        <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">{tr('impactVersion')}</dt><dd className="text-right font-semibold text-foreground">{baseName ? tr('impactReplaces', { name: baseName }) : tr('impactFirst')}</dd></div>
        {baseName && <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">{tr('impactChangedLabel')}</dt><dd className={cn('text-right font-semibold tabular-nums', changes ? 'text-primary-hover' : 'text-muted-foreground')}>{changes ? tr('impactChanged', { n: changes }) : tr('impactNoChanges')}</dd></div>}
        <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">{tr('impactAppliesLabel')}</dt><dd className="text-right font-semibold text-foreground">{tr('impactApplies')}</dd></div>
      </dl>
      {warning && <div role="note" className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-2.5 text-caption text-foreground">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
        <span className="leading-relaxed">{warning}</span>
      </div>}
      <Text as="span" variant="caption" className="flex items-center gap-2 border-t border-border pt-3" tone={passed ? 'success' : 'destructive'}>
        {passed ? <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" /> : <CircleAlert aria-hidden="true" className="size-4 shrink-0" />}
        {passed ? tr('checksPassed', { n: checks.length }) : tr('checksOpen', { n: checks.filter(check => !check.ok).length, total: checks.length })}
      </Text>
    </section>
    {previewTitle && previewRows && previewRows.length > 0 && <section aria-label={previewTitle} className="space-y-2.5 rounded-lg border border-border bg-card p-4 shadow-sm">
      <h3 className="flex items-center gap-2 text-[length:var(--text-card)] font-semibold"><Gauge aria-hidden="true" className="size-4 text-primary" />{previewTitle}</h3>
      <ul className="divide-y divide-border">
        {previewRows.map(row => <li key={row.id} className="py-2 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-2">
            <Text as="span" variant="body-sm" tone="foreground" className="font-semibold">{row.label}</Text>
            <Text as="span" variant="body-sm" tone="foreground" className="shrink-0 font-semibold tabular-nums">{row.meta}</Text>
          </div>
          {row.submeta && <Text as="span" variant="caption" className="block">{row.submeta}</Text>}
        </li>)}
      </ul>
    </section>}
  </div>
}

/** One line per level: usage, a slim bar and the limiting details behind an info button. */
export function BankUsageCell({ used, max, over, label, details }: { used: number; max: number; over: boolean; label: string; details: ReactNode[] }) {
  const tr = useCopy(), [open, setOpen] = useState(false), id = useId(), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    // Window capture runs before the dialog's own Escape handling; marking the event handled closes only this panel.
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false) } }
    document.addEventListener('mousedown', away); window.addEventListener('keydown', escape, true)
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', escape, true) }
  }, [open])
  const shown = details.filter(Boolean)
  return <div ref={box} className="relative flex items-center gap-2">
    <Text as="span" tone={over ? 'destructive' : 'foreground'} variant="body-sm" className="w-12 shrink-0 font-semibold tabular-nums">{used}/{max}</Text>
    <Progress className="min-w-8 flex-1" value={used} max={Math.max(1, max)} variant={over ? 'destructive' : 'primary'} aria-label={`${label}: ${tr('usage', { used, max })}`} />
    {shown.length > 0 && <>
      <button type="button" aria-expanded={open} aria-controls={id} aria-label={`${label}: ${tr('bankDetails')}`} onClick={() => setOpen(value => !value)}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary">
        <Info aria-hidden="true" className="size-4" />
      </button>
      <div id={id} role="note" hidden={!open} className="absolute right-0 top-full z-20 mt-1 w-64 space-y-1 rounded-lg border border-border bg-card p-3 text-left shadow-md">
        {shown.map((item, index) => <Text key={index} as="span" variant="caption" className="block break-words">{item}</Text>)}
      </div>
    </>}
  </div>
}

/** Compact info button that reveals a longer hint on click (keeps edit sections fitting on one screen). */
export function SectionInfoHint({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false), id = useId(), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', escape) }
  }, [open])
  return <div ref={box} className="relative inline-flex">
    <button type="button" aria-expanded={open} aria-controls={id} aria-label={label} title={text} onClick={() => setOpen(v => !v)}
      className="flex size-5 items-center justify-center rounded-md text-primary/80 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary cursor-pointer">
      <Info aria-hidden="true" className="size-3.5" />
    </button>
    <div id={id} role="note" hidden={!open} className="absolute right-0 top-full z-20 mt-1.5 w-72 rounded-lg border border-border bg-card p-3 text-left text-caption font-normal normal-case tracking-normal text-foreground shadow-md">
      {text}
    </div>
  </div>
}

export interface ReviewLevelRow {
  key: string
  label: string
  subtitle?: string
  before: { count: number; correct: number; mandatory?: number } | null
  after: { count: number; correct: number; mandatory?: number }
}

export interface ReviewTimingItem {
  key: string
  label: string
  before: string | null
  after: string
  changed: boolean
}

export interface ReviewNameItem {
  label: string
  before: string | null
  after: string
  changed: boolean
}

function InlineDiff({ before, after, changed }: { before: string | null; after: string; changed: boolean }) {
  if (!changed || before === null) return <span className="tabular-nums text-foreground">{after}</span>
  return <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
    <span className="text-muted-foreground line-through">{before}</span>
    <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
    <span className="rounded-md bg-secondary px-1.5 py-0.5 font-semibold text-primary-hover">{after}</span>
  </span>
}

const pct = (correct: number, count: number) => count > 0 ? Math.round((correct / count) * 100) : 0

/**
 * Structured Review view: shows 100% of settings up front grouped into clear sections
 * (Name, Questions per knowledge level table, Time & retakes 3-card row) with cell-level inline diffs
 * and an optional "Changed only" filter when comparing with an active version.
 */
export function ConfigReview({
  label,
  title,
  titleBadge,
  summary,
  baseName,
  nameItem,
  levelsTitle,
  levelColumns,
  levels,
  showMandatory = false,
  timingTitle,
  timingItems,
  changedCount,
  hideNoChangesBanner = false,
  note,
}: {
  label: string
  title: string
  titleBadge?: ReactNode
  summary: string
  baseName: string | null
  nameItem?: ReviewNameItem
  levelsTitle: string
  levelColumns: { level: string; count: string; correct: string; mandatory?: string }
  levels: ReviewLevelRow[]
  showMandatory?: boolean
  timingTitle: string
  timingItems: ReviewTimingItem[]
  changedCount: number
  hideNoChangesBanner?: boolean
  note?: string
}) {
  const tr = useCopy()
  const [filter, setFilter] = useState<'all' | 'changed'>('all')
  const activeFilter = baseName && changedCount > 0 ? filter : 'all'

  const levelChanged = (row: ReviewLevelRow) => {
    if (!baseName || !row.before) return false
    return row.before.count !== row.after.count
      || row.before.correct !== row.after.correct
      || (showMandatory && row.before.mandatory !== row.after.mandatory)
  }

  const visibleLevels = activeFilter === 'changed' ? levels.filter(levelChanged) : levels
  const visibleTiming = activeFilter === 'changed' ? timingItems.filter(item => item.changed) : timingItems
  const showName = Boolean(nameItem) && (activeFilter === 'all' || Boolean(nameItem?.changed))

  const formatQuestions = (n: number) => tr('unitQuestions', { n })
  const formatCorrect = (correct: number, count: number) => `${correct} (${pct(correct, count)}%)`

  return <section aria-label={label} className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="space-y-0.5">
        <h3 className="flex flex-wrap items-center gap-2 text-[length:var(--text-subsection)] font-semibold">{title}{titleBadge}</h3>
        <Text variant="body-sm">{summary}</Text>
      </div>
      {baseName && changedCount > 0 && <div role="group" aria-label={tr('filterLabel')} className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-caption font-semibold">
        <button type="button" aria-pressed={activeFilter === 'all'} onClick={() => setFilter('all')}
          className={cn('rounded-md px-2.5 py-1 transition-all cursor-pointer', activeFilter === 'all' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground')}>
          {tr('filterAll')}
        </button>
        <button type="button" aria-pressed={activeFilter === 'changed'} onClick={() => setFilter('changed')}
          className={cn('rounded-md px-2.5 py-1 transition-all cursor-pointer', activeFilter === 'changed' ? 'bg-card text-primary-hover shadow-xs' : 'text-muted-foreground hover:text-foreground')}>
          {tr('filterChanged', { n: changedCount })}
        </button>
      </div>}
    </div>

    {!hideNoChangesBanner && baseName && changedCount === 0 && <div role="status" className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-secondary/70 px-3.5 py-2.5">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="space-y-0.5">
        <Text variant="body-sm" className="font-semibold text-primary-hover">{tr('noChangesTitle', { name: baseName })}</Text>
        <Text variant="caption" className="text-foreground/80">{tr('noChangesBody')}</Text>
      </div>
    </div>}

    {showName && nameItem && <div data-changed={nameItem.changed ? 'true' : undefined} className={cn('flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-4 py-2.5', nameItem.changed ? 'border-primary/30 border-l-2 border-l-primary bg-secondary/35' : 'border-border')}>
      <div className="flex items-center gap-2">
        <span className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{nameItem.label}</span>
        {nameItem.changed && <Badge variant="secondary" className="text-[11px]">{tr('changedBadge')}</Badge>}
      </div>
      <div className="text-body-sm font-semibold">
        <InlineDiff before={nameItem.before} after={nameItem.after} changed={nameItem.changed} />
      </div>
    </div>}

    {visibleLevels.length > 0 && <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className={sectionHeaderBar}>
        <h4>{levelsTitle}</h4>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-body-sm">
          <thead className="border-b border-border bg-muted/40 text-caption uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-semibold">{levelColumns.level}</th>
              <th scope="col" className="px-4 py-2 font-semibold">{levelColumns.count}</th>
              <th scope="col" className="px-4 py-2 font-semibold">{levelColumns.correct}</th>
              {showMandatory && <th scope="col" className="px-4 py-2 font-semibold">{levelColumns.mandatory}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleLevels.map(row => {
              const isChanged = levelChanged(row)
              const countChanged = Boolean(baseName && row.before && row.before.count !== row.after.count)
              const correctChanged = Boolean(baseName && row.before && (row.before.correct !== row.after.correct || row.before.count !== row.after.count))
              const mandatoryChanged = Boolean(showMandatory && baseName && row.before && row.before.mandatory !== row.after.mandatory)
              return <tr key={row.key} data-changed={isChanged ? 'true' : undefined} className={cn(isChanged && 'bg-secondary/30')}>
                <th scope="row" className={cn('px-4 py-2 align-middle font-normal', isChanged && 'border-l-2 border-l-primary')}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-foreground">{row.label}</span>
                    {isChanged && <Badge variant="secondary" className="text-[11px]">{tr('changedBadge')}</Badge>}
                  </div>
                  {row.subtitle && <Text as="span" variant="caption" className="block">{row.subtitle}</Text>}
                </th>
                <td className="px-4 py-2 align-middle">
                  <InlineDiff before={row.before ? formatQuestions(row.before.count) : null} after={formatQuestions(row.after.count)} changed={countChanged} />
                </td>
                <td className="px-4 py-2 align-middle">
                  <InlineDiff before={row.before ? formatCorrect(row.before.correct, row.before.count) : null} after={formatCorrect(row.after.correct, row.after.count)} changed={correctChanged} />
                </td>
                {showMandatory && <td className="px-4 py-2 align-middle">
                  <InlineDiff before={row.before?.mandatory !== undefined ? formatQuestions(row.before.mandatory) : null} after={formatQuestions(row.after.mandatory ?? 0)} changed={mandatoryChanged} />
                </td>}
              </tr>
            })}
          </tbody>
        </table>
      </div>
    </div>}

    {visibleTiming.length > 0 && <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className={sectionHeaderBar}>
        <h4>{timingTitle}</h4>
      </div>
      <div className={cn('grid gap-2.5 p-3', visibleTiming.length === 1 ? 'grid-cols-1' : visibleTiming.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3')}>
        {visibleTiming.map(item => <div key={item.key} data-changed={item.changed ? 'true' : undefined} data-testid={`review-timing-${item.key}`}
          className={cn('space-y-1 rounded-lg border p-2.5', item.changed ? 'border-primary/40 bg-secondary/35' : 'border-border bg-background/60')}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-medium text-muted-foreground">{item.label}</span>
            {item.changed && <Badge variant="secondary" className="text-[11px]">{tr('changedBadge')}</Badge>}
          </div>
          <div className="text-body-sm font-semibold">
            <InlineDiff before={item.before} after={item.after} changed={item.changed} />
          </div>
        </div>)}
      </div>
    </div>}

    {note && <Text variant="caption">{note}</Text>}
  </section>
}
