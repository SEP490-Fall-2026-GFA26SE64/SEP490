import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { fill } from './baselinePolicyPreview'

/** Spells out the compact level values used by both comparisons: "4/6 · 1" → "4/6 correct · 1 mandatory". */
export function useLevelValue() {
  const { t } = useTranslation(), tr = (key: string, values: Record<string, string | number>) => fill(t(`configReview.${key}`), values)
  return (value: string | null) => {
    const match = value ? /^(\d+)\/(\d+)(?: · (\d+))?$/.exec(value) : null
    if (!match) return value
    return match[3] === undefined ? tr('levelValue', { c: match[1], q: match[2] }) : tr('levelValueMandatory', { c: match[1], q: match[2], m: match[3] })
  }
}
