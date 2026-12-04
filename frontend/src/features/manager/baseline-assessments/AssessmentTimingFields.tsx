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
export function AssessmentTimingFields({ values, onChange, disabled, maxSeconds, note }: {
  values: Record<TimingField, Value>
  onChange: (field: TimingField, value: string) => void
  disabled?: boolean
  maxSeconds?: number
  note?: ReactNode
}) {
  const { language } = useTranslation(), copy = (en: string, vi: string) => language === 'vi' ? vi : en
  const field = (key: TimingField, label: string, hint: string, min: number, step: number | 'any', example: string, max?: number) =>
    <label key={key} className="flex flex-col gap-1.5">
      <Text as="span" tone="foreground" variant="body-sm" className="font-semibold">{label} <span aria-hidden="true" className="text-destructive">*</span></Text>
      <Input type="number" required min={min} max={max} step={step} inputMode={step === 'any' ? 'decimal' : 'numeric'} aria-label={label} placeholder={copy(`e.g. ${example}`, `VD: ${example}`)} value={values[key]} disabled={disabled} onChange={event => onChange(key, event.target.value)} />
      <Text as="span" variant="caption">{hint}</Text>
    </label>
  const group = (icon: ReactNode, title: string, children: ReactNode) =>
    <fieldset className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4">
      <legend className="flex items-center gap-2 px-1 text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-muted-foreground">{icon}{title}</legend>
      {children}
    </fieldset>
  return <div className="space-y-3">
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      {group(<Clock3 aria-hidden="true" className="size-3.5 text-primary" />, copy('Duration', 'Thời gian làm bài'),
        field('seconds', copy('Seconds per question', 'Giây mỗi câu'), copy('At least 1 second.', 'Tối thiểu 1 giây.'), 1, 1, '60', maxSeconds))}
      {group(<RotateCcw aria-hidden="true" className="size-3.5 text-primary" />, copy('Retakes', 'Làm lại'),
        <div className="grid gap-4 sm:grid-cols-2">
          {field('attempts', copy('Maximum attempts', 'Số lượt tối đa'), copy('At least 1 attempt.', 'Tối thiểu 1 lượt.'), 1, 1, '3')}
          {field('wait', copy('Wait before retake (minutes)', 'Chờ trước khi làm lại (phút)'), copy('0 allows an immediate retake.', '0 = được làm lại ngay.'), 0, 'any', '10')}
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
