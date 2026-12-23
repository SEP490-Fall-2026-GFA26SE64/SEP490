import { GraduationCap, Target } from 'lucide-react'
import { useTranslation } from '../../../shared/i18n/LanguageContext'

/** The Skill and Knowledge level a certificate proves: what a reviewer checks first. */
export function CertificateScope({ skillName, knowledgeLevel }: { skillName: string; knowledgeLevel: string }) {
  const { language, t } = useTranslation(), vi = language === 'vi'
  return <dl className="grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">{([[vi ? 'Kỹ năng' : 'Skill', skillName, Target], [vi ? 'Mức kiến thức' : 'Knowledge level', t('knowledgeLevel.' + knowledgeLevel), GraduationCap]] as const).map(([label, value, Icon]) => <div key={label} className="flex min-w-0 items-center gap-3 rounded-2xl border border-primary/25 bg-card p-3.5 shadow-2xs">
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Icon className="size-5" /></span>
    <div className="min-w-0"><dt className="text-caption font-medium text-muted-foreground">{label}</dt><dd className="break-words text-lg font-bold leading-snug text-foreground">{value}</dd></div>
  </div>)}</dl>
}
