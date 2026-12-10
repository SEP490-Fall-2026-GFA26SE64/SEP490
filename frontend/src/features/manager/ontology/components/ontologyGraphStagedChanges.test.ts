import { describe, expect, it } from 'vitest'
import {
  applyStagedChangesToCatalog,
  computeRollbackChanges,
  type StagedGraphChange,
} from './ontologyGraphStagedChanges'
import { provisionForm } from '../skillProvisionForm'
import type { TargetRoleModel } from '../../data/ldManagerMockData'

const baseRole: TargetRoleModel = {
  id: 'role-1',
  stableId: 'role-1',
  code: 'ML-ENG',
  title: 'ML Engineer',
  department: 'AI',
  description: 'ML Engineer role',
  version: '1.0',
  status: 'draft',
  activeEnrollments: 0,
  updatedAt: '2026-01-01T00:00:00Z',
  levelCompetencies: { Senior: [] },
  competencyIds: [],
  skillTargets: [],
}

describe('computeRollbackChanges', () => {
  it('rolls back post-activation relations when rolling back Draft -> Active', () => {
    const changes: StagedGraphChange[] = [
      {
        changeId: 'c1',
        kind: 'create_competency',
        tempId: 'temp-comp-1',
        data: {
          id: 'temp-comp-1',
          code: 'COMP-NEW-01',
          name: 'New Comp',
          description: 'Desc',
          status: 'DRAFT',
          skillIds: [],
        },
      },
      {
        changeId: 'c2',
        kind: 'update_competency',
        id: 'temp-comp-1',
        prev: {
          id: 'temp-comp-1',
          code: 'COMP-NEW-01',
          name: 'New Comp',
          description: 'Desc',
          status: 'DRAFT',
          skillIds: [],
        },
        next: {
          id: 'temp-comp-1',
          code: 'COMP-NEW-01',
          name: 'New Comp',
          description: 'Desc',
          status: 'ACTIVE',
          skillIds: [],
        },
      },
      {
        changeId: 'c3',
        kind: 'update_competency',
        id: 'temp-comp-1',
        prev: {
          id: 'temp-comp-1',
          code: 'COMP-NEW-01',
          name: 'New Comp',
          description: 'Desc',
          status: 'ACTIVE',
          skillIds: [],
        },
        next: {
          id: 'temp-comp-1',
          code: 'COMP-NEW-01',
          name: 'Renamed Comp',
          description: 'Desc',
          status: 'ACTIVE',
          skillIds: [],
        },
      },
      {
        changeId: 'c4',
        kind: 'add_has_skill',
        compId: 'temp-comp-1',
        compCode: 'COMP-NEW-01',
        compName: 'Renamed Comp',
        skillId: 'skl-1',
        skillCode: 'SKL-1',
        skillName: 'Skill 1',
      },
      {
        changeId: 'c5',
        kind: 'update_role',
        roleId: 'role-1',
        roleCode: 'ML-ENG',
        roleTitle: 'ML Engineer',
        summary: 'Senior + COMP-NEW-01',
        prevRole: baseRole,
        nextRole: {
          ...baseRole,
          competencyIds: ['COMP-NEW-01'],
          levelCompetencies: { Senior: ['COMP-NEW-01'] },
        },
      },
    ]

    const { nextChanges, cascadedCount } = computeRollbackChanges(changes, 'c2')
    expect(cascadedCount).toBe(2)
    expect(nextChanges.map((c) => c.changeId)).toEqual(['c1', 'c3'])

    const catalog = applyStagedChangesToCatalog([], [], [], [], [baseRole], nextChanges)
    expect(catalog.competencies).toHaveLength(1)
    expect(catalog.competencies[0].status).toBe('DRAFT')
    expect(catalog.competencies[0].name).toBe('Renamed Comp')
    expect(catalog.competencies[0].skillIds).toEqual([])
    expect(catalog.targetRoles[0].levelCompetencies?.Senior).toEqual([])
  })

  it('rolls back all dependent edits and relations when rolling back node creation', () => {
    const changes: StagedGraphChange[] = [
      {
        changeId: 's1',
        kind: 'create_skill',
        tempId: 'temp-skl-1',
        data: {
          id: 'temp-skl-1',
          code: 'SKL-NEW-01',
          name: 'New Skill',
          description: 'Desc',
          status: 'DRAFT',
          provision: provisionForm(undefined),
        },
      },
      {
        changeId: 's2',
        kind: 'add_prereq',
        sourceSkillId: 'temp-skl-1',
        sourceCode: 'SKL-NEW-01',
        sourceName: 'New Skill',
        targetSkillId: 'skl-2',
        targetCode: 'SKL-2',
        targetName: 'Skill 2',
      },
    ]

    const { nextChanges, cascadedCount } = computeRollbackChanges(changes, 's1')
    expect(cascadedCount).toBe(1)
    expect(nextChanges).toEqual([])
  })
})
