import { describe, expect, it } from 'vitest'
import { resolveRoleClassification } from './roleClassification'

describe('resolveRoleClassification', () => {
  it('resolves Backend Engineer and Software Engineering from live job positions and departments', () => {
    const result = resolveRoleClassification({
      raw: {
        id: 'role-node-be',
        code: 'NODE-BE',
        name: 'Node.js Backend Developer',
        familyCode: '15-1252.00',
      },
      orgId: 'f-teck',
      liveDepts: [
        {
          id: 'dept-se',
          organizationId: 'f-teck',
          code: 'DEPT-SE',
          name: 'Software Engineering',
          description: 'Software Engineering department',
          status: 'ACTIVE',
          jobPositionCodes: ['15-1252.00'],
          jobPositionCount: 1,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      liveJobPositions: [
        {
          id: 'jp-be',
          code: '15-1252.00',
          name: 'Backend Engineer',
          status: 'ACTIVE',
          version: '1.0',
          roleCount: 2,
          microSkillCount: 0,
        },
      ],
    })

    expect(result.jobPositionCode).toBe('15-1252.00')
    expect(result.jobPositionTitle).toBe('Backend Engineer')
    expect(result.department).toBe('Software Engineering')
    expect(result.departmentId).toBe('dept-se')
  })

  it('falls back to explicit backend department and job position metadata when live lists are empty', () => {
    const result = resolveRoleClassification({
      raw: {
        id: 'role-java-be',
        code: 'JAVA-BE',
        name: 'Java Backend Developer',
        familyCode: 'SOFTWARE_ENGINEERING',
      },
      orgId: 'f-teck',
      liveDepts: [],
      liveJobPositions: [],
      meta: {
        jobPositionCode: '15-1252.00',
        jobPositionTitle: 'Backend Engineer',
        department: 'Software Engineering',
        departmentId: 'dept-se',
      },
    })

    expect(result.jobPositionCode).toBe('15-1252.00')
    expect(result.jobPositionTitle).toBe('Backend Engineer')
    expect(result.department).toBe('Software Engineering')
    expect(result.departmentId).toBe('dept-se')
  })
})
