import { Clock3, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Input } from '../../../shared/components/ui/Input'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'

export type TimingField = 'seconds' | 'attempts' | 'wait'
type Value = string | number

/**
 * One layout for the "Time & retakes" step of both the Skill Assessment and the Baseline Assessment
 * configuration: duration first, then the retake rules (attempts, then the wait before the next attempt).
 */
export function AssessmentTimingFields({ values, onChange, disabled, maxSeconds, note, compact = false, errors }: {
  values: Record<TimingField, Value>
  onChange: (field: TimingField, value: string) => void
  disabled?: boolean
  maxSeconds?: number
  note?: ReactNode
  /** One row of three fields with no group boxes; hints are folded into the note line. */
  errors?: Partial<Record<TimingField, string>>
  compact?: boolean
}) {
  const { language } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  // `label` is the accessible name; a shorter `shown` label plus an in-field `unit` keeps every label on one line so the inputs align.
  const field = (key: TimingField, label: string, hint: string, min: number, step: number | 'any', example: string, max?: number, shown = label, unit?: string) =>
    <label key={key} className="flex flex-col gap-1.5 sm:row-span-3 sm:grid sm:grid-rows-subgrid sm:gap-1.5">
      <Text as="span" tone="foreground" variant="body-sm" className="self-end font-semibold">{shown} <span aria-hidden="true" className="text-destructive">*</span></Text>
      <Input aria-invalid={Boolean(errors?.[key])} aria-describedby={errors?.[key]} className={`${unit ? 'pr-14' : ''} ${errors?.[key] ? 'border-destructive focus:border-destructive focus:ring-destructive' : ''}`} rightIcon={unit && <span className="text-[length:var(--text-caption)]">{unit}</span>} type="number" required min={min} max={max} step={step} inputMode={step === 'any' ? 'decimal' : 'numeric'} aria-label={label} placeholder={copy(`e.g. ${example}`, `VD: ${example}`)} value={values[key]} disabled={disabled} onChange={event => onChange(key, event.target.value)} />
      <Text as="span" variant="caption">{hint}</Text>
    </label>
  const group = (icon: ReactNode, title: string, children: ReactNode) =>
    <fieldset className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4">
      <legend className="flex items-center gap-2 px-1 text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-muted-foreground">{icon}{title}</legend>
      {children}
    </fieldset>
  if (compact) {
    const cell = (key: TimingField, label: string, min: number, step: number | 'any', example: string, max?: number, shown = label, unit?: string) =>
      <label key={key} className="flex min-w-0 flex-col gap-1">
        <Text as="span" tone="foreground" variant="caption" className="truncate font-semibold" title={shown}>{shown} <span aria-hidden="true" className="text-destructive">*</span></Text>
        <Input aria-invalid={Boolean(errors?.[key])} aria-describedby={errors?.[key]} className={`h-8 text-body-sm ${unit ? 'pr-14' : ''} ${errors?.[key] ? 'border-destructive focus:border-destructive focus:ring-destructive' : ''}`} rightIcon={unit && <span className="text-[length:var(--text-caption)] text-muted-foreground">{unit}</span>} type="number" required min={min} max={max} step={step} inputMode={step === 'any' ? 'decimal' : 'numeric'} aria-label={label} placeholder={copy(`e.g. ${example}`, `VD: ${example}`)} value={values[key]} disabled={disabled} onChange={event => onChange(key, event.target.value)} />
      </label>
    return <div className="space-y-1.5">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {cell('seconds', copy('Seconds per question', 'Giây mỗi câu'), 1, 1, '60', maxSeconds, copy('Seconds / question', 'Thời gian / câu'), copy('sec', 'giây'))}
        {cell('attempts', copy('Maximum attempts', 'Số lượt tối đa'), 1, 1, '3', undefined, copy('Max attempts', 'Số lượt tối đa'), copy('tries', 'lượt'))}
        {cell('wait', copy('Wait before retake (minutes)', 'Chờ trước khi làm lại (phút)'), 0, 'any', '10', undefined, copy('Retake wait', 'Chờ làm lại'), copy('min', 'phút'))}
      </div>
      {note && <Text variant="caption" className="leading-snug">{note}</Text>}
    </div>
  }
  return <div className="space-y-3">
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      {group(<Clock3 aria-hidden="true" className="size-3.5 text-primary" />, copy('Duration', 'Thời gian làm bài'),
        field('seconds', copy('Seconds per question', 'Giây mỗi câu'), copy('At least 1 second.', 'Tối thiểu 1 giây.'), 1, 1, '60', maxSeconds))}
      {group(<RotateCcw aria-hidden="true" className="size-3.5 text-primary" />, copy('Retakes', 'Làm lại'),
        <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2 sm:grid-rows-[auto_auto_auto] sm:gap-y-0">
          {field('attempts', copy('Maximum attempts', 'Số lượt tối đa'), copy('At least 1 attempt.', 'Tối thiểu 1 lượt.'), 1, 1, '3')}
          {field('wait', copy('Wait before retake (minutes)', 'Chờ trước khi làm lại (phút)'), copy('0 allows an immediate retake.', '0 = được làm lại ngay.'), 0, 'any', '10', undefined, copy('Wait before retake', 'Chờ trước khi làm lại'), copy('min', 'phút'))}
        </div>)}
    </div>
    {note && <Text variant="caption">{note}</Text>}
  </div>
}

/** Read-only summary in the same order as {@link AssessmentTimingFields}. */
export function AssessmentTimingSummary({ seconds, attempts, waitMinutes }: { seconds: Value; attempts: Value; waitMinutes: Value }) {
  const { language } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  return <dl className="grid gap-3 sm:grid-cols-3">{[
    [copy('Seconds per question', 'Giây mỗi câu'), seconds],
    [copy('Maximum attempts', 'Số lượt tối đa'), attempts],
    [copy('Wait before retake (minutes)', 'Chờ trước khi làm lại (phút)'), waitMinutes],
  ].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-border bg-muted/40 p-3"><dt><Text as="span" variant="caption">{label}</Text></dt><dd><Text as="span" tone="foreground" className="font-semibold">{value}</Text></dd></div>)}</dl>
}
