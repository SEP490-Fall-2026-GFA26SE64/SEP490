import { CheckCircle2, Circle, CircleHelp, TriangleAlert } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/Badge'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import type { ExplorerLevelStatus } from './skillsExplorerModel'

/** The three knowledge levels remain separate; Baseline never receives an achievement color. */
export function SkillLevelsStatus({ states, compact = false }: { states: ExplorerLevelStatus[]; compact?: boolean }) {
  const { language, t } = useTranslation(), vi = language === 'vi'
  return <span className={compact ? 'explorer-level-states compact' : 'explorer-level-states'}>
    {states.map(state => {
      const label = !state.known ? vi ? 'Chưa rõ' : 'Unknown' : state.achieved ? vi ? 'Đã đạt' : 'Achieved'
        : state.baseline ? 'Baseline met' : state.needsReview ? vi ? 'Cần xem xét' : 'Needs review' : vi ? 'Chưa đạt' : 'Not achieved'
      const Icon = !state.known ? CircleHelp : state.achieved ? CheckCircle2 : state.needsReview ? TriangleAlert : Circle
      const tone = state.achieved ? 'achieved' : state.needsReview ? 'review' : 'neutral'
      return <span key={state.level} className={'explorer-level-state ' + tone} aria-label={t('knowledgeLevel.' + state.level) + ': ' + label}>
        <span className="explorer-level-name">{t('knowledgeLevel.' + state.level)}</span>
        <span className="explorer-level-value"><Icon size={13} aria-hidden="true" /><span>{label}</span></span>
        {!compact && state.achieved && state.needsReview && <Badge variant="warning">{vi ? 'Cần xem xét · giữ kết quả đã đạt' : 'Needs review · achievement retained'}</Badge>}
      </span>
    })}
  </span>
}
