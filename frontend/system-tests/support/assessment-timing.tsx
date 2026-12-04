import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '../../src/app/styles.css'
import { LanguageProvider } from '../../src/shared/i18n/LanguageContext'
import { Dialog } from '../../src/shared/components/ui/Dialog'
import { BaselinePolicyForm } from '../../src/features/manager/baseline-assessments/BaselinePolicyForm'
import { AssessmentTimingFields } from '../../src/features/manager/baseline-assessments/AssessmentTimingFields'
import type { PolicyWorkspace } from '../../src/features/manager/baseline-assessments/scopedAssessmentPolicyApi'

// Baseline form opened on its "Time & retakes" step through a saved editor state; the Skill side mounts the same shared fields.
const workspace = {
  scope: { key: 'role-a', ownerName: 'Backend Developer', ready: true, groups: [], readinessIssues: [], purpose: 'BASELINE', catalogHash: 'h' },
  draft: { id: 'd', revision: 1, configuration: null, catalogHash: 'h', updatedAt: '2026-12-01T00:00:00Z', editorState: { step: 2, completed: false, levels: [{ knowledgeLevel: 'FOUNDATION', totalCount: 3, requiredCorrectCount: 2 }], timeLimitSeconds: null, timePerQuestionSeconds: 45, retakeWaitSeconds: 600, maxAttempts: 3 } },
  active: null, activationRevision: 0, versions: [], totalVersions: 0, capacities: [{ knowledgeLevel: 'FOUNDATION', skillCount: 2, maxQuestions: 5, limitingSkills: [] }], maxPaperItems: 60, abandonedDrafts: [], totalAbandonedDrafts: 0, groupCapacities: [],
} as unknown as PolicyWorkspace

// oxlint-disable-next-line react/only-export-components -- harness entry, never hot-reloaded
function Skill() {
  const [values, setValues] = useState({ seconds: '60', attempts: '3', wait: '10' })
  return <section aria-label="Skill Assessment timing" className="rounded-lg border border-border bg-card p-4"><AssessmentTimingFields maxSeconds={3600} values={values} onChange={(f, v) => setValues(x => ({ ...x, [f]: v }))} /></section>
}

const which = new URLSearchParams(location.search).get('form')
createRoot(document.getElementById('root')!).render(<LanguageProvider><main className="min-h-screen bg-background p-4 text-foreground">
  {which === 'skill' ? <Skill /> : <Dialog open onOpenChange={() => {}} ariaLabel="Baseline Assessment configuration" size="wide"><BaselinePolicyForm workspace={workspace} locked={false} onSave={() => {}} onDirtyChange={() => {}} onStepChange={() => {}} /></Dialog>}
</main></LanguageProvider>)
