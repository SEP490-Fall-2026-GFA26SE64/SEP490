import type { RuleModuleOption, RuleStep } from '../../../shared/api/requirementPathway'

export const employeePathwayPath = '/employee/pathway?view=role'

/** Carry the exact requirement for every source; keep existing module/revision links compatible. */
export function overviewRequirementPath(step?: RuleStep, option?: RuleModuleOption) {
  if (!step) return employeePathwayPath
  const module = option ?? step?.options.find(item => item.startedAt && !item.completedAt) ?? step?.options[0]
  const params = new URLSearchParams({ view: 'role', assessmentStep: step.id })
  if (module && step.requirement.provision === 'MODULE_ONLY') {
    params.set('assessmentModule', module.moduleId)
    params.set('assessmentRevision', String(module.moduleRevision))
  }
  return '/employee/pathway?' + params
}
