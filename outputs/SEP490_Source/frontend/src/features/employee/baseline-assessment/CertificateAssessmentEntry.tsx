import type { RulePathway, RuleStep } from '../../../shared/api/requirementPathway'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { Text } from '../../../shared/components/typography/Text'
import { SharedSkillAssessmentEntry } from './SharedSkillAssessmentEntry'

/** Approved certificate and completed module share the same assessment, history and gap-processing rules. */
export function CertificateAssessmentEntry({ pathway, step, submissionId, disabled, onLockChange }: {
  pathway: RulePathway; step: RuleStep; submissionId: string; disabled?: boolean; onLockChange?: (locked: boolean) => void
}) {
  const { language } = useTranslation()
  if (!step.requirement.skillVersion) return null
  return <SharedSkillAssessmentEntry
    locator={{ skillId: step.requirement.skillId, knowledgeLevel: step.requirement.knowledgeLevel, skillVersion: step.requirement.skillVersion }}
    getNewTarget={async () => ({ selectionId: pathway.selectionId, selectionRevision: pathway.selectionRevision,
      stepId: step.id, certificateSubmissionId: submissionId })}
    disabled={disabled || pathway.archived || (step.assessmentLocked ?? step.learningLocked)}
    onLockChange={onLockChange}
    legacy={<Text variant="body-sm">{language === 'vi' ? 'Chưa tải được chức năng đánh giá. Hãy thử tải lại.' : 'Assessment is unavailable. Please reload and try again.'}</Text>}
  />
}
