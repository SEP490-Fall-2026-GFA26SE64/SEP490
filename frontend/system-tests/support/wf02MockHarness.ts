import type { Page, Route } from '@playwright/test'

export const WF02_ORG_ID = '11111111-1111-4111-8111-111111111111'
export const WF02_SLUG = 'brightpath'

export type Wf02Actor = 'DOMAIN_EXPERT' | 'LD_MANAGER' | 'EMPLOYEE'

export interface Wf02Competency {
  id: string
  code: string
  name: string
  description: string
  status: string
  organizationId: string
  departmentId: string
  departmentName: string
  jobPositionCode: string
  jobPositionTitle: string
  microSkillCount: number
  roleBindingCount: number
  updatedAt: string
  skillIds: string[]
  memberSkills: { id: string; code: string; name: string }[]
}

export interface Wf02MicroSkill {
  id: string
  code: string
  name: string
  description: string
  status: string
  organizationId: string
  departmentId: string
  departmentName: string
  jobPositionCode: string
  jobPositionTitle: string
  competencyIds: string[]
  competencies: { id: string; code: string; name: string }[]
  prerequisiteIds: string[]
  prerequisites: { id: string; code: string; name: string }[]
  roleBindingCount: number
  foundationMode?: string
  intermediateMode?: string
  advancedMode?: string
  updatedAt: string
}

export interface Wf02Prerequisite {
  id: string
  sourceSkillId: string
  sourceSkillCode: string
  sourceSkillName: string
  targetSkillId: string
  targetSkillCode: string
  targetSkillName: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface Wf02TargetRole {
  id: string
  organizationId: string
  code: string
  name: string
  title?: string
  familyCode: string
  assignedExpertId?: string
  description: string
  responsibilities: string[]
  status: string
  version: string
  skillTargets: Record<string, unknown>[]
  rejectionReason?: string
  levels: string[]
  levelCompetencies: Record<string, string[]>
  competencyIds: string[]
  levelDurations: Record<string, string>
  isStaffingEnabled?: boolean
  createdAt: string
  updatedAt: string
}

export interface Wf02HarnessState {
  actor: Wf02Actor
  competencies: Wf02Competency[]
  microSkills: Wf02MicroSkill[]
  prerequisites: Wf02Prerequisite[]
  targetRoles: Wf02TargetRole[]
  activeLearnerCounts: Record<string, number>
}

export function createInitialWf02State(actor: Wf02Actor = 'DOMAIN_EXPERT'): Wf02HarnessState {
  const now = '2026-12-01T08:00:00Z'
  return {
    actor,
    competencies: [
      {
        id: 'comp-java',
        code: 'COMP-JAVA',
        name: 'Java Backend Engineering',
        description: 'Core Java services, persistence, and REST API architecture.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        microSkillCount: 1,
        roleBindingCount: 1,
        updatedAt: now,
        skillIds: ['ms-spring'],
        memberSkills: [{ id: 'ms-spring', code: 'MS-SPRING', name: 'Spring Core' }],
      },
      {
        id: 'comp-test',
        code: 'COMP-TEST',
        name: 'Automated Software Testing',
        description: 'Unit, integration, and end-to-end automated verification.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        microSkillCount: 1,
        roleBindingCount: 1,
        updatedAt: now,
        skillIds: ['ms-junit'],
        memberSkills: [{ id: 'ms-junit', code: 'MS-JUNIT', name: 'JUnit 5 Testing' }],
      },
      {
        id: 'comp-isolated',
        code: 'COMP-ISO',
        name: 'Isolated Legacy Competency',
        description: 'Unused standalone competency safe for deletion verification.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        microSkillCount: 0,
        roleBindingCount: 0,
        updatedAt: now,
        skillIds: [],
        memberSkills: [],
      },
    ],
    microSkills: [
      {
        id: 'ms-spring',
        code: 'MS-SPRING',
        name: 'Spring Core',
        description: 'Dependency injection, IoC container, and Spring Boot lifecycle.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        competencyIds: ['comp-java'],
        competencies: [{ id: 'comp-java', code: 'COMP-JAVA', name: 'Java Backend Engineering' }],
        prerequisiteIds: [],
        prerequisites: [],
        roleBindingCount: 1,
        foundationMode: 'MODULE_ONLY',
        intermediateMode: 'MODULE_ONLY',
        advancedMode: 'CERTIFICATE_ONLY',
        updatedAt: now,
      },
      {
        id: 'ms-junit',
        code: 'MS-JUNIT',
        name: 'JUnit 5 Testing',
        description: 'Parameterized tests, assertions, mocks, and Spring test slices.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        competencyIds: ['comp-test'],
        competencies: [{ id: 'comp-test', code: 'COMP-TEST', name: 'Automated Software Testing' }],
        prerequisiteIds: ['ms-spring'],
        prerequisites: [{ id: 'ms-spring', code: 'MS-SPRING', name: 'Spring Core' }],
        roleBindingCount: 1,
        foundationMode: 'MODULE_ONLY',
        intermediateMode: 'MODULE_ONLY',
        advancedMode: 'MODULE_ONLY',
        updatedAt: now,
      },
      {
        id: 'ms-unused',
        code: 'MS-UNUSED',
        name: 'YAML Configuration Basics',
        description: 'Standalone unreferenced micro-skill for deletion verification.',
        status: 'ACTIVE',
        organizationId: WF02_ORG_ID,
        departmentId: 'dept-eng',
        departmentName: 'Software Engineering',
        jobPositionCode: 'POS-BE',
        jobPositionTitle: 'Backend Engineer',
        competencyIds: [],
        competencies: [],
        prerequisiteIds: [],
        prerequisites: [],
        roleBindingCount: 0,
        foundationMode: 'MODULE_ONLY',
        intermediateMode: 'MODULE_ONLY',
        advancedMode: 'MODULE_ONLY',
        updatedAt: now,
      },
    ],
    prerequisites: [
      {
        id: 'edge-ms-junit-ms-spring',
        sourceSkillId: 'ms-junit',
        sourceSkillCode: 'MS-JUNIT',
        sourceSkillName: 'JUnit 5 Testing',
        targetSkillId: 'ms-spring',
        targetSkillCode: 'MS-SPRING',
        targetSkillName: 'Spring Core',
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      },
    ],
    targetRoles: [
      {
        id: 'role-draft-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-DRAFT',
        name: 'Draft Backend Role',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Initial draft target role for backend developers.',
        responsibilities: ['Build REST APIs'],
        status: 'DRAFT',
        version: '1.0',
        skillTargets: [],
        levels: ['Senior', 'Junior'],
        levelCompetencies: {},
        competencyIds: [],
        levelDurations: { Senior: '6', Junior: '3' },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'role-staged-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-STAGED',
        name: 'Staged Platform Role',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Staged target role awaiting dispatch to domain expert.',
        responsibilities: ['Design cloud services'],
        status: 'STAGED',
        version: '1.0',
        skillTargets: [],
        levels: ['Senior', 'Junior'],
        levelCompetencies: {},
        competencyIds: [],
        levelDurations: { Senior: '6', Junior: '3' },
        isStaffingEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'role-sent-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-SENT',
        name: 'Assigned Backend Engineer',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Dispatched role awaiting expert competency and skill mapping.',
        responsibilities: ['Implement microservices'],
        status: 'SENT',
        version: '1.0',
        skillTargets: [],
        levels: ['Senior', 'Junior'],
        levelCompetencies: {},
        competencyIds: [],
        levelDurations: { Senior: '6', Junior: '3' },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'role-submitted-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-SUB',
        name: 'Submitted Java Architect',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Configured target role submitted for L&D Manager review.',
        responsibilities: ['Architect enterprise Java services'],
        status: 'SUBMITTED',
        version: '1.0',
        skillTargets: [
          { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
          { skillId: 'ms-junit', skillCode: 'MS-JUNIT', skillName: 'JUnit 5 Testing', level: 'Senior', requiredKnowledgeLevels: ['ADVANCED'] },
        ],
        levels: ['Senior', 'Junior'],
        levelCompetencies: { Junior: ['comp-java'], Senior: ['comp-test'] },
        competencyIds: ['comp-java', 'comp-test'],
        levelDurations: { Senior: '6', Junior: '3' },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'role-rejected-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-REJ',
        name: 'Rejected API Specialist',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Returned role requiring updated micro-skill coverage.',
        responsibilities: ['Maintain API gateways'],
        status: 'REJECTED',
        version: '1.0',
        rejectionReason: '[LD_MANAGER]: Please add JUnit 5 Testing to Senior level.',
        skillTargets: [
          { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
        ],
        levels: ['Senior', 'Junior'],
        levelCompetencies: { Junior: ['comp-java'], Senior: ['comp-test'] },
        competencyIds: ['comp-java', 'comp-test'],
        levelDurations: { Senior: '6', Junior: '3' },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'role-published-1',
        organizationId: WF02_ORG_ID,
        code: 'TR-PUB',
        name: 'Published Java Developer',
        familyCode: 'POS-BE',
        assignedExpertId: 'acc-expert',
        description: 'Active published Java developer career target role.',
        responsibilities: ['Deliver production Java APIs'],
        status: 'ACTIVE',
        version: '1.0',
        skillTargets: [
          { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
          { skillId: 'ms-junit', skillCode: 'MS-JUNIT', skillName: 'JUnit 5 Testing', level: 'Senior', requiredKnowledgeLevels: ['ADVANCED'] },
        ],
        levels: ['Senior', 'Junior'],
        levelCompetencies: { Junior: ['comp-java'], Senior: ['comp-test'] },
        competencyIds: ['comp-java', 'comp-test'],
        levelDurations: { Senior: '6', Junior: '3' },
        createdAt: now,
        updatedAt: now,
      },
    ],
    activeLearnerCounts: {
      'role-published-1': 2,
    },
  }
}

const DEPARTMENTS = [
  {
    id: 'dept-eng',
    organizationId: WF02_ORG_ID,
    code: 'ENG',
    name: 'Software Engineering',
    status: 'ACTIVE',
    managerId: 'acc-ld',
    managerAccountId: 'acc-ld',
    managerEmail: 'ld@test.local',
    managerName: 'L&D Manager',
    jobPositionCodes: ['POS-BE'],
    linkedJobPositions: ['POS-BE'],
    jobPositions: [
      { id: 'jp-be', code: 'POS-BE', title: 'Backend Engineer', name: 'Backend Engineer', departmentId: 'dept-eng' },
    ],
  },
]

const MEMBERS = [
  {
    membershipId: 'mem-expert',
    accountId: 'acc-expert',
    fullName: 'David Thompson',
    email: 'expert@test.local',
    active: true,
    accountActive: true,
    roles: ['DOMAIN_EXPERT'],
    revision: 1,
    departmentId: 'dept-eng',
    departmentName: 'Software Engineering',
    jobPositionReferenceId: 'POS-BE',
    jobPositionName: 'Backend Engineer',
  },
  {
    membershipId: 'mem-ld',
    accountId: 'acc-ld',
    fullName: 'L&D Manager',
    email: 'ld@test.local',
    active: true,
    accountActive: true,
    roles: ['LD_MANAGER'],
    revision: 1,
    departmentId: 'dept-eng',
    departmentName: 'Software Engineering',
    jobPositionReferenceId: 'POS-BE',
    jobPositionName: 'Backend Engineer',
  },
  {
    membershipId: 'mem-emp',
    accountId: 'acc-emp',
    fullName: 'Employee Learner',
    email: 'employee@test.local',
    active: true,
    accountActive: true,
    roles: ['EMPLOYEE'],
    revision: 1,
    departmentId: 'dept-eng',
    departmentName: 'Software Engineering',
    jobPositionReferenceId: 'POS-BE',
    jobPositionName: 'Backend Engineer',
  },
]

export async function attachWf02Harness(page: Page, state: Wf02HarnessState) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))

  const currentIdentity = () => {
    if (state.actor === 'DOMAIN_EXPERT') {
      return {
        accountId: 'acc-expert',
        organizationId: WF02_ORG_ID,
        email: 'expert@test.local',
        fullName: 'David Thompson',
        roles: ['DOMAIN_EXPERT'],
        stage: 'COMPLETE',
        workspaceReady: true,
        workspaceSlug: WF02_SLUG,
      }
    }
    if (state.actor === 'LD_MANAGER') {
      return {
        accountId: 'acc-ld',
        organizationId: WF02_ORG_ID,
        email: 'ld@test.local',
        fullName: 'L&D Manager',
        roles: ['LD_MANAGER'],
        stage: 'COMPLETE',
        workspaceReady: true,
        workspaceSlug: WF02_SLUG,
      }
    }
    return {
      accountId: 'acc-emp',
      organizationId: WF02_ORG_ID,
      email: 'employee@test.local',
      fullName: 'Employee Learner',
      roles: ['EMPLOYEE'],
      stage: 'COMPLETE',
      workspaceReady: true,
      workspaceSlug: WF02_SLUG,
    }
  }

  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    const url = req.url()
    const method = req.method()
    const now = new Date().toISOString()

    if (url.includes('/workspace-auth/csrf')) {
      return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'wf02-csrf' } })
    }
    if (url.includes('/workspace-auth/current')) {
      return route.fulfill({ json: currentIdentity() })
    }
    if (url.includes('/my-assignment')) {
      const m = MEMBERS.find((x) => x.roles.includes(state.actor)) ?? MEMBERS[0]
      return route.fulfill({ json: m })
    }
    if (url.includes('/subscription/members') || url.includes('/members')) {
      return route.fulfill({ json: MEMBERS })
    }
    if (url.includes('/departments')) {
      return route.fulfill({ json: DEPARTMENTS })
    }
    if (url.includes('/job-positions')) {
      return route.fulfill({ json: DEPARTMENTS[0].jobPositions })
    }

    // Competencies CRUD
    if (url.includes('/competencies')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        const code = String(body.code || '').trim().toUpperCase()
        if (state.competencies.some((c) => c.code.toUpperCase() === code)) {
          return route.fulfill({ status: 409, json: { error: 'Conflict', message: `Competency with code "${code}" already exists.` } })
        }
        const skillIds = Array.isArray(body.skillIds) ? body.skillIds.map(String) : []
        const created: Wf02Competency = {
          id: `comp-${Date.now()}`,
          code,
          name: String(body.name || '').trim(),
          description: String(body.description || '').trim(),
          status: String(body.status || 'ACTIVE'),
          organizationId: WF02_ORG_ID,
          departmentId: 'dept-eng',
          departmentName: 'Software Engineering',
          jobPositionCode: 'POS-BE',
          jobPositionTitle: 'Backend Engineer',
          microSkillCount: skillIds.length,
          roleBindingCount: 0,
          updatedAt: now,
          skillIds,
          memberSkills: skillIds.map((sid) => {
            const s = state.microSkills.find((m) => m.id === sid || m.code === sid)
            return { id: s?.id ?? sid, code: s?.code ?? sid, name: s?.name ?? sid }
          }),
        }
        state.competencies.unshift(created)
        return route.fulfill({ status: 201, json: created })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const id = decodeURIComponent(url.split('/competencies/')[1].split('?')[0])
        const body = req.postDataJSON() as Record<string, unknown>
        const idx = state.competencies.findIndex((c) => c.id === id)
        if (idx < 0) return route.fulfill({ status: 404, json: { message: 'Competency not found' } })
        const code = String(body.code || state.competencies[idx].code).trim().toUpperCase()
        if (state.competencies.some((c) => c.id !== id && c.code.toUpperCase() === code)) {
          return route.fulfill({ status: 409, json: { error: 'Conflict', message: `Competency with code "${code}" already exists.` } })
        }
        const skillIds = Array.isArray(body.skillIds) ? body.skillIds.map(String) : state.competencies[idx].skillIds
        const updated: Wf02Competency = {
          ...state.competencies[idx],
          code,
          name: String(body.name ?? state.competencies[idx].name).trim(),
          description: String(body.description ?? state.competencies[idx].description).trim(),
          status: String(body.status ?? state.competencies[idx].status),
          skillIds,
          microSkillCount: skillIds.length,
          memberSkills: skillIds.map((sid) => {
            const s = state.microSkills.find((m) => m.id === sid || m.code === sid)
            return { id: s?.id ?? sid, code: s?.code ?? sid, name: s?.name ?? sid }
          }),
          updatedAt: now,
        }
        state.competencies[idx] = updated
        return route.fulfill({ json: updated })
      }
      if (method === 'DELETE') {
        const id = decodeURIComponent(url.split('/competencies/')[1].split('?')[0])
        const comp = state.competencies.find((c) => c.id === id)
        if (!comp) return route.fulfill({ status: 404, json: { message: 'Competency not found' } })
        if (comp.skillIds.length > 0 || comp.roleBindingCount > 0) {
          return route.fulfill({
            status: 409,
            json: { message: `Cannot delete competency because it is still linked to: ${comp.skillIds.length} micro-skill(s). Unlink them first.` },
          })
        }
        state.competencies = state.competencies.filter((c) => c.id !== id)
        return route.fulfill({ status: 204, body: '' })
      }
      return route.fulfill({ json: state.competencies })
    }

    // Micro-skills CRUD
    if (url.includes('/micro-skills')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        const code = String(body.code || '').trim().toUpperCase()
        if (state.microSkills.some((m) => m.code.toUpperCase() === code)) {
          return route.fulfill({ status: 409, json: { error: 'Conflict', message: 'Skill code must be globally unique.' } })
        }
        const created: Wf02MicroSkill = {
          id: `ms-${Date.now()}`,
          code,
          name: String(body.name || '').trim(),
          description: String(body.description || '').trim(),
          status: String(body.status || 'ACTIVE'),
          organizationId: WF02_ORG_ID,
          departmentId: 'dept-eng',
          departmentName: 'Software Engineering',
          jobPositionCode: 'POS-BE',
          jobPositionTitle: 'Backend Engineer',
          competencyIds: [],
          competencies: [],
          prerequisiteIds: [],
          prerequisites: [],
          roleBindingCount: 0,
          updatedAt: now,
        }
        state.microSkills.unshift(created)
        return route.fulfill({ status: 201, json: created })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const id = decodeURIComponent(url.split('/micro-skills/')[1].split('?')[0])
        const body = req.postDataJSON() as Record<string, unknown>
        const idx = state.microSkills.findIndex((m) => m.id === id)
        if (idx < 0) return route.fulfill({ status: 404, json: { message: 'Micro-skill not found' } })
        const code = String(body.code ?? state.microSkills[idx].code).trim().toUpperCase()
        if (state.microSkills.some((m) => m.id !== id && m.code.toUpperCase() === code)) {
          return route.fulfill({ status: 409, json: { error: 'Conflict', message: 'Skill code must be globally unique.' } })
        }
        const updated: Wf02MicroSkill = {
          ...state.microSkills[idx],
          code,
          name: String(body.name ?? state.microSkills[idx].name).trim(),
          description: String(body.description ?? state.microSkills[idx].description).trim(),
          updatedAt: now,
        }
        state.microSkills[idx] = updated
        return route.fulfill({ json: updated })
      }
      if (method === 'DELETE') {
        const id = decodeURIComponent(url.split('/micro-skills/')[1].split('?')[0])
        const skill = state.microSkills.find((m) => m.id === id)
        if (!skill) return route.fulfill({ status: 404, json: { message: 'Micro-skill not found' } })
        if (skill.roleBindingCount > 0 || skill.competencyIds.length > 0) {
          return route.fulfill({
            status: 409,
            json: {
              message: `Cannot delete micro-skill ${skill.code} because it is currently referenced by 1 active role requirements, prerequisites, or module outcomes.`,
            },
          })
        }
        state.microSkills = state.microSkills.filter((m) => m.id !== id)
        return route.fulfill({ status: 204, body: '' })
      }
      return route.fulfill({ json: state.microSkills })
    }

    // Prerequisites CRUD
    if (url.includes('/prerequisites')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        const srcId = String(body.sourceSkillId || '')
        const tgtId = String(body.targetSkillId || '')
        if (!srcId || !tgtId) {
          return route.fulfill({ status: 400, json: { message: 'Specified source or target micro-skill does not exist.' } })
        }
        if (srcId === tgtId) {
          return route.fulfill({ status: 400, json: { message: 'A micro-skill cannot be a prerequisite of itself.' } })
        }
        if (state.prerequisites.some((p) => p.sourceSkillId === srcId && p.targetSkillId === tgtId)) {
          return route.fulfill({ status: 409, json: { message: 'Circular dependency detected: Prerequisite edge already exists.' } })
        }
        // Check cycle: if tgtId can already reach srcId via existing prerequisites, adding srcId -> tgtId creates a cycle
        const visited = new Set<string>()
        const queue = [tgtId]
        while (queue.length > 0) {
          const cur = queue.shift()!
          if (cur === srcId) {
            return route.fulfill({
              status: 409,
              json: { message: 'Circular dependency detected: Prerequisite loop is not permitted.' },
            })
          }
          if (visited.has(cur)) continue
          visited.add(cur)
          for (const e of state.prerequisites) {
            if (e.sourceSkillId === cur) queue.push(e.targetSkillId)
          }
        }
        const src = state.microSkills.find((m) => m.id === srcId || m.code === srcId)
        const tgt = state.microSkills.find((m) => m.id === tgtId || m.code === tgtId)
        const edge: Wf02Prerequisite = {
          id: `edge-${srcId}-${tgtId}`,
          sourceSkillId: src?.id ?? srcId,
          sourceSkillCode: src?.code ?? srcId,
          sourceSkillName: src?.name ?? srcId,
          targetSkillId: tgt?.id ?? tgtId,
          targetSkillCode: tgt?.code ?? tgtId,
          targetSkillName: tgt?.name ?? tgtId,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        }
        state.prerequisites.push(edge)
        return route.fulfill({ status: 201, json: edge })
      }
      if (method === 'DELETE') {
        return route.fulfill({ status: 204, body: '' })
      }
      return route.fulfill({ json: state.prerequisites })
    }

    // Active learners count for Unpublish warning
    if (url.includes('/active-learners')) {
      const m = url.match(/\/(?:target-roles|roles)\/([^/?]+)\/active-learners/)
      const roleId = m ? decodeURIComponent(m[1]) : ''
      const count = state.activeLearnerCounts[roleId] ?? 0
      return route.fulfill({ json: { roleId, activeLearnerCount: count } })
    }

    // Employee target role catalog (only PUBLISHED / ACTIVE roles visible!)
    if (url.includes('/employee/target-roles') || url.includes('/employee/roles')) {
      const published = state.targetRoles
        .filter((r) => r.status === 'ACTIVE' || r.status === 'PUBLISHED')
        .map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          description: r.description,
          jobPositionId: 'jp-be',
          jobPositionCode: 'POS-BE',
          jobPositionName: 'Backend Engineer',
          levels: r.levels.map((l, idx) => ({ id: `${r.id}-${l}`, name: l, rank: idx + 1, durationMonths: Number(r.levelDurations[l] || 3) })),
        }))
      return route.fulfill({ json: { roles: published, items: published } })
    }

    // Target Roles CRUD
    if (url.includes('/target-roles') || url.includes('/roles')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        const code = String(body.code || '').trim().toUpperCase()
        const version = String(body.version || '1.0')
        const created: Wf02TargetRole = {
          id: `role-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          organizationId: WF02_ORG_ID,
          code,
          name: String(body.name || '').trim(),
          familyCode: String(body.familyCode || 'POS-BE'),
          assignedExpertId: body.assignedExpertId ? String(body.assignedExpertId) : undefined,
          description: String(body.description || '').trim(),
          responsibilities: Array.isArray(body.responsibilities) ? body.responsibilities.map(String) : [],
          status: String(body.status || 'DRAFT').toUpperCase(),
          version,
          skillTargets: Array.isArray(body.skillTargets) ? (body.skillTargets as Record<string, unknown>[]) : [],
          levels: Array.isArray(body.levels) ? body.levels.map(String) : ['Senior', 'Junior'],
          levelCompetencies: (body.levelCompetencies as Record<string, string[]>) || {},
          competencyIds: Array.isArray(body.competencyIds) ? body.competencyIds.map(String) : [],
          levelDurations: (body.levelDurations as Record<string, string>) || {},
          createdAt: now,
          updatedAt: now,
        }
        state.targetRoles.unshift(created)
        return route.fulfill({ status: 201, json: created })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const m = url.match(/\/(?:target-roles|roles)\/([^/?]+)/)
        const id = m ? decodeURIComponent(m[1]) : ''
        const idx = state.targetRoles.findIndex((r) => r.id === id || r.code === id)
        if (idx < 0) return route.fulfill({ status: 404, json: { message: 'Target role not found' } })
        const body = req.postDataJSON() as Record<string, unknown>
        const nextCode = body.code !== undefined ? String(body.code).trim().toUpperCase() : state.targetRoles[idx].code
        if (nextCode && state.targetRoles.some((r, i) => i !== idx && r.code.toUpperCase() === nextCode)) {
          return route.fulfill({ status: 409, json: { error: 'Conflict', message: `Role Code ${nextCode} already exists.` } })
        }
        const nextStatus = body.status ? String(body.status).toUpperCase() : state.targetRoles[idx].status
        const updated: Wf02TargetRole = {
          ...state.targetRoles[idx],
          code: nextCode || state.targetRoles[idx].code,
          name: body.name ? String(body.name) : state.targetRoles[idx].name,
          description: body.description !== undefined ? String(body.description) : state.targetRoles[idx].description,
          assignedExpertId: body.assignedExpertId !== undefined ? String(body.assignedExpertId) : state.targetRoles[idx].assignedExpertId,
          status: nextStatus,
          skillTargets: Array.isArray(body.skillTargets) ? (body.skillTargets as Record<string, unknown>[]) : state.targetRoles[idx].skillTargets,
          levelCompetencies: body.levelCompetencies ? (body.levelCompetencies as Record<string, string[]>) : state.targetRoles[idx].levelCompetencies,
          competencyIds: Array.isArray(body.competencyIds) ? body.competencyIds.map(String) : state.targetRoles[idx].competencyIds,
          levels: Array.isArray(body.levels) ? body.levels.map(String) : state.targetRoles[idx].levels,
          rejectionReason: body.rejectionReason !== undefined ? String(body.rejectionReason) : state.targetRoles[idx].rejectionReason,
          updatedAt: now,
        }
        state.targetRoles[idx] = updated
        return route.fulfill({ json: updated })
      }
      if (method === 'DELETE') {
        const m = url.match(/\/(?:target-roles|roles)\/([^/?]+)/)
        const id = m ? decodeURIComponent(m[1]) : ''
        state.targetRoles = state.targetRoles.filter((r) => r.id !== id)
        return route.fulfill({ status: 204, body: '' })
      }
      return route.fulfill({ json: state.targetRoles })
    }

    if (url.includes('/notifications')) {
      return route.fulfill({ json: { items: [], unreadCount: 0 } })
    }
    return route.fulfill({ json: [] })
  })
}
