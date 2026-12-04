import { describe, expect, it } from 'vitest'
import { cleanJobPositionTitle } from './CompetencyOntologyPage.helpers'
import { provisionForm, provisionPayload, validateSkillProvision } from './skillProvisionForm'
import { filterRolesForManagerDepartment, getExpertOptionsForJobPosition } from '../target-roles/TargetRolesPage.helpers'
import { buildAndFilterRoleGraph } from '../target-roles/components/TargetRoleGraphModal.helpers'
import {
  missingRoleLevelCompetencies,
  missingRoleLevelRequirements,
  validRequiredKnowledge,
} from '../target-roles/roleRequirements'
import { checkRoleReadiness } from '../target-roles/roleReadiness'
import type { TargetRoleModel } from '../data/ldManagerMockData'

describe('UT-WF02-FE-01: cleanJobPositionTitle', () => {
  it('strips leading CODE - prefix', () => {
    expect(cleanJobPositionTitle('15-1252.00 - Software Developers')).toBe('Software Developers')
  })

  it('returns trimmed title when no bracket code exists', () => {
    expect(cleanJobPositionTitle('  Backend Engineer  ')).toBe('Backend Engineer')
  })

  it('returns empty string for null or undefined', () => {
    expect(cleanJobPositionTitle(null)).toBe('')
    expect(cleanJobPositionTitle(undefined)).toBe('')
  })
})

describe('UT-WF02-FE-02: validateSkillProvision', () => {
  it('accepts when all 3 knowledge levels use MODULE_ONLY or CERTIFICATE_ONLY', () => {
    const res = validateSkillProvision({
      FOUNDATION: { mode: 'MODULE_ONLY' },
      INTERMEDIATE: { mode: 'CERTIFICATE_ONLY' },
      ADVANCED: { mode: 'MODULE_ONLY' },
    })
    expect(res.valid).toBe(true)
    expect(res.missingLevels).toEqual([])
  })

  it('rejects when one knowledge level is unconfigured', () => {
    const res = validateSkillProvision({
      FOUNDATION: { mode: 'MODULE_ONLY' },
      INTERMEDIATE: { mode: '' },
      ADVANCED: { mode: 'CERTIFICATE_ONLY' },
    })
    expect(res.valid).toBe(false)
    expect(res.missingLevels).toEqual(['INTERMEDIATE'])
  })

  it('rejects when all knowledge levels are unconfigured', () => {
    const res = validateSkillProvision(provisionForm())
    expect(res.valid).toBe(false)
    expect(res.missingLevels).toEqual(['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'])
  })
})

describe('UT-WF02-FE-03: provisionForm & provisionPayload', () => {
  it('maps MicroSkillDto provision lists into form and back to payload', () => {
    const form = provisionForm({
      id: 'ms-1',
      code: 'MS-KAFKA',
      name: 'Kafka',
      description: 'Kafka messaging',
      status: 'ACTIVE',
      moduleOnlyKnowledgeLevels: ['FOUNDATION', 'ADVANCED'],
      certificateOnlyKnowledgeLevels: ['INTERMEDIATE'],
    })
    expect(form.FOUNDATION.mode).toBe('MODULE_ONLY')
    expect(form.INTERMEDIATE.mode).toBe('CERTIFICATE_ONLY')
    expect(form.ADVANCED.mode).toBe('MODULE_ONLY')

    const payload = provisionPayload(form)
    expect(payload.moduleOnlyKnowledgeLevels).toEqual(['FOUNDATION', 'ADVANCED'])
    expect(payload.certificateOnlyKnowledgeLevels).toEqual(['INTERMEDIATE'])
  })

  it('handles undefined skill cleanly with empty modes', () => {
    const form = provisionForm(undefined)
    expect(provisionPayload(form)).toEqual({
      moduleOnlyKnowledgeLevels: [],
      certificateOnlyKnowledgeLevels: [],
    })
  })
})

describe('UT-WF02-FE-04: filterRolesForManagerDepartment', () => {
  const sampleRoles: TargetRoleModel[] = [
    {
      id: 'role-eng-1',
      stableId: 'role-eng-1',
      code: 'DEVOPS-ENG',
      title: 'DevOps Engineer',
      department: 'Software Engineering',
      departmentId: 'dept-eng',
      jobPositionCode: '15-1252.00',
      status: 'published',
      version: '1.0',
      description: 'Engineering role',
      levels: ['Junior', 'Senior'],
      competencyIds: [],
      skillTargets: [],
      activeEnrollments: 0,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'role-hr-1',
      stableId: 'role-hr-1',
      code: 'HR-SPEC',
      title: 'HR Specialist',
      department: 'People & Learning',
      departmentId: 'dept-hr',
      jobPositionCode: '13-1071.00',
      status: 'published',
      version: '1.0',
      description: 'HR role',
      levels: ['Junior'],
      competencyIds: [],
      skillTargets: [],
      activeEnrollments: 0,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ]

  it('returns only roles matching manager department & excludes contradicting departments', () => {
    const visible = filterRolesForManagerDepartment(sampleRoles, {
      id: 'dept-eng',
      name: 'Software Engineering',
      jobPositionCodes: ['15-1252.00'],
    })
    expect(visible.map((r) => r.id)).toEqual(['role-eng-1'])
  })

  it('returns empty list when managerDepartment is null', () => {
    expect(filterRolesForManagerDepartment(sampleRoles, null)).toEqual([])
  })
})

describe('UT-WF02-FE-05: buildAndFilterRoleGraph', () => {
  const config = {
    roleCode: 'DEVOPS-ENG#v1',
    roleTitle: 'DevOps Engineer',
    levels: ['Junior', 'Senior'],
    levelCompetencies: {
      Junior: ['COMP-LINUX'],
      Senior: ['COMP-K8S'],
    },
    skillTargets: [
      { skillId: 'MS-DOCKER', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
      { skillId: 'MS-HELM', level: 'Senior', requiredKnowledgeLevels: ['ADVANCED'] },
    ],
  }

  it('builds full graph matching configured levels, competencies, and skills', () => {
    const res = buildAndFilterRoleGraph(config)
    expect(res.visibleLevels).toEqual(['Junior', 'Senior'])
    expect(res.competencyIds).toEqual(['COMP-LINUX', 'COMP-K8S'])
    expect(res.skillIds).toEqual(['MS-DOCKER', 'MS-HELM'])
  })

  it('filters graph by selectedLevel and finds matching nodes by searchQuery', () => {
    const res = buildAndFilterRoleGraph({ ...config, selectedLevel: 'Senior', searchQuery: 'helm' })
    expect(res.visibleLevels).toEqual(['Senior'])
    expect(res.competencyIds).toEqual(['COMP-K8S'])
    expect(res.skillIds).toEqual(['MS-HELM'])
    expect(res.matchedNodeIds).toEqual(['MS-HELM'])
  })
})

describe('UT-WF02-FE-06: validRequiredKnowledge', () => {
  it('accepts single valid knowledge level and rejects empty or multi-level arrays', () => {
    expect(validRequiredKnowledge(['FOUNDATION'])).toBe(true)
    expect(validRequiredKnowledge(['intermediate'])).toBe(true)
    expect(validRequiredKnowledge([])).toBe(false)
    expect(validRequiredKnowledge(['FOUNDATION', 'ADVANCED'])).toBe(false)
    expect(validRequiredKnowledge(['UNKNOWN'])).toBe(false)
  })
})

describe('UT-WF02-FE-07: missingRoleLevelRequirements & missingRoleLevelCompetencies', () => {
  it('detects levels missing competencies or valid micro-skill targets', () => {
    const missingSkills = missingRoleLevelRequirements(['Junior', 'Senior'], [
      { skillId: 'ms-1', skillCode: 'MS-1', skillName: 'Skill 1', threshold: 0.7, level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
    ])
    expect(missingSkills).toEqual(['Senior'])

    const missingComps = missingRoleLevelCompetencies(['Junior', 'Senior'], {
      Junior: ['comp-1'],
      Senior: [],
    })
    expect(missingComps).toEqual(['Senior'])
  })
})

describe('UT-WF02-FE-08: checkRoleReadiness', () => {
  it('reports not ready when role is null or missing level requirements, and ready when bypassed with complete levels', () => {
    expect(checkRoleReadiness(null, [], []).isOverallReady).toBe(false)

    const completeRole: TargetRoleModel = {
      id: 'role-1',
      stableId: 'role-1',
      code: 'DEVOPS-ENG',
      title: 'DevOps Engineer',
      department: 'Engineering',
      status: 'submitted',
      version: '1.0',
      description: 'DevOps role',
      levels: ['Junior'],
      competencyIds: ['comp-1'],
      levelCompetencies: { Junior: ['comp-1'] },
      skillTargets: [{ skillId: 'ms-1', skillCode: 'MS-1', skillName: 'Skill 1', threshold: 0.7, level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] }],
      activeEnrollments: 0,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    }
    const bypassed = checkRoleReadiness(completeRole, [], [], true)
    expect(bypassed.allLevelsValid).toBe(true)
    expect(bypassed.isOverallReady).toBe(true)
  })
})

describe('UT-WF02-FE-09: getExpertOptionsForJobPosition', () => {
  it('returns ComboboxOption list without throwing for valid or empty job position codes', () => {
    const opts = getExpertOptionsForJobPosition('15-1252.00', 'org-1', { id: 'dept-eng', name: 'Engineering' })
    expect(Array.isArray(opts)).toBe(true)
    for (const o of opts) {
      expect(typeof o.value).toBe('string')
      expect(typeof o.label).toBe('string')
    }
  })
})
