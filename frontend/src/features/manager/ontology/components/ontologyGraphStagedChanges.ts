import type { LearningModuleDto } from '../../../../shared/api/learningModuleApi'
import type { CompetencyModel, MicroSkillModel, PrerequisiteEdge, TargetRoleModel } from '../../data/ldManagerMockData'
import type { ProvisionForm } from '../skillProvisionForm'

export function formatRelationshipLabel(relType: string): string {
  if (relType.startsWith('has-skill-')) return 'Has Skill'
  if (relType.startsWith('prereq-')) return 'Prerequisite'
  if (relType.startsWith('has-level-')) return 'Has Level'
  if (relType.startsWith('has-comp-')) return 'Has Competency'
  if (relType.startsWith('requires-comp-')) return 'Requires Competency'
  if (relType.startsWith('requires-skill-')) return 'Requires Skill'
  if (relType.startsWith('teaches-skill-')) return 'Teaches Skill'
  switch (relType) {
    case 'HAS_SKILL':
      return 'Has Skill'
    case 'HAS_SKILL_PREREQUISITE':
    case 'PREREQUISITE':
      return 'Prerequisite'
    case 'HAS_LEVEL':
      return 'Has Level'
    case 'HAS_COMPETENCY':
      return 'Has Competency'
    case 'REQUIRES_COMPETENCY':
      return 'Requires Competency'
    case 'REQUIRES_SKILL':
      return 'Requires Skill'
    case 'TEACHES_SKILL':
      return 'Teaches Skill'
    default:
      return relType
  }
}

export interface StagedCompetencySnapshot {
  id: string
  code: string
  name: string
  description: string
  status: 'ACTIVE' | 'DRAFT'
  skillIds: string[]
  departmentId?: string
  departmentName?: string
  jobPositionCode?: string
  jobPositionTitle?: string
}

export interface StagedSkillSnapshot {
  id: string
  code: string
  name: string
  description: string
  status: 'ACTIVE' | 'DRAFT'
  provision: ProvisionForm
  expectedVersion?: string | null
  departmentId?: string
  departmentName?: string
  jobPositionCode?: string
  jobPositionTitle?: string
}

export interface StagedModuleSnapshot {
  id: string
  code: string
  title: string
  durationMinutes?: number
  status?: string
  teachesSkillIds: string[]
}

export type StagedGraphChange =
  | {
      changeId: string
      kind: 'create_competency'
      tempId: string
      data: StagedCompetencySnapshot
    }
  | {
      changeId: string
      kind: 'update_competency'
      id: string
      prev: StagedCompetencySnapshot
      next: StagedCompetencySnapshot
    }
  | {
      changeId: string
      kind: 'delete_competency'
      id: string
      snapshot: StagedCompetencySnapshot
    }
  | {
      changeId: string
      kind: 'create_skill'
      tempId: string
      data: StagedSkillSnapshot
    }
  | {
      changeId: string
      kind: 'update_skill'
      id: string
      prev: StagedSkillSnapshot
      next: StagedSkillSnapshot
    }
  | {
      changeId: string
      kind: 'delete_skill'
      id: string
      snapshot: StagedSkillSnapshot
    }
  | {
      changeId: string
      kind: 'update_module'
      id: string
      prev: StagedModuleSnapshot
      next: StagedModuleSnapshot
    }
  | {
      changeId: string
      kind: 'add_has_skill'
      compId: string
      compCode: string
      compName: string
      skillId: string
      skillCode: string
      skillName: string
    }
  | {
      changeId: string
      kind: 'remove_has_skill'
      compId: string
      compCode: string
      compName: string
      skillId: string
      skillCode: string
      skillName: string
    }
  | {
      changeId: string
      kind: 'add_prereq'
      sourceSkillId: string
      sourceCode: string
      sourceName: string
      targetSkillId: string
      targetCode: string
      targetName: string
    }
  | {
      changeId: string
      kind: 'reverse_prereq'
      sourceSkillId: string
      sourceCode: string
      sourceName: string
      targetSkillId: string
      targetCode: string
      targetName: string
    }
  | {
      changeId: string
      kind: 'remove_prereq'
      sourceSkillId: string
      sourceCode: string
      sourceName: string
      targetSkillId: string
      targetCode: string
      targetName: string
    }
  | {
      changeId: string
      kind: 'update_role'
      roleId: string
      roleCode: string
      roleTitle: string
      summary: string
      prevRole: TargetRoleModel
      nextRole: TargetRoleModel
    }

export interface CanvasSnapshotItem {
  id: string
  nodeType: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'
  x?: number
  y?: number
  targetRoleId?: string
  levelName?: string
}

const STAGED_KEY_PREFIX = 'ontology_graph_staged_changes_v1:'
const CANVAS_KEY_PREFIX = 'ontology_graph_canvas_snapshot_v1:'

export function loadStagedChanges(orgId: string): StagedGraphChange[] {
  try {
    const raw = localStorage.getItem(`${STAGED_KEY_PREFIX}${orgId}`)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StagedGraphChange[]) : []
  } catch {
    return []
  }
}

export function saveStagedChanges(orgId: string, changes: StagedGraphChange[]): void {
  try {
    if (changes.length === 0) {
      localStorage.removeItem(`${STAGED_KEY_PREFIX}${orgId}`)
    } else {
      localStorage.setItem(`${STAGED_KEY_PREFIX}${orgId}`, JSON.stringify(changes))
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadCanvasSnapshot(orgId: string): CanvasSnapshotItem[] {
  try {
    const raw = localStorage.getItem(`${CANVAS_KEY_PREFIX}${orgId}`)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CanvasSnapshotItem[]) : []
  } catch {
    return []
  }
}

export function saveCanvasSnapshot(orgId: string, items: CanvasSnapshotItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(`${CANVAS_KEY_PREFIX}${orgId}`)
    } else {
      localStorage.setItem(`${CANVAS_KEY_PREFIX}${orgId}`, JSON.stringify(items))
    }
  } catch {
    // ignore storage quota errors
  }
}

export function applyStagedChangesToCatalog(
  baseComps: CompetencyModel[],
  baseSkills: MicroSkillModel[],
  basePrereqs: PrerequisiteEdge[],
  baseModules: LearningModuleDto[],
  baseRoles: TargetRoleModel[],
  changes: StagedGraphChange[]
): {
  competencies: CompetencyModel[]
  microSkills: MicroSkillModel[]
  prerequisites: PrerequisiteEdge[]
  modules: LearningModuleDto[]
  targetRoles: TargetRoleModel[]
} {
  let comps = baseComps.map((c) => ({ ...c, skillIds: [...(c.skillIds || [])] }))
  let skills = baseSkills.map((s) => ({ ...s }))
  let prereqs = basePrereqs.map((p) => ({ ...p }))
  let modules = baseModules.map((m) => ({ ...m, teachesSkillIds: [...(m.teachesSkillIds || [])] }))
  let roles = baseRoles.map((r) => ({ ...r }))

  for (const ch of changes) {
    switch (ch.kind) {
      case 'create_competency': {
        const dupServer = comps.find(
          (c) => (c.code || '').trim().toUpperCase() === ch.data.code.trim().toUpperCase()
        )
        if (!dupServer) {
          comps = [
            {
              id: ch.tempId,
              code: ch.data.code,
              name: ch.data.name,
              description: ch.data.description,
              status: ch.data.status,
              skillIds: [...ch.data.skillIds],
              departmentId: ch.data.departmentId,
              departmentName: ch.data.departmentName,
              jobPositionCode: ch.data.jobPositionCode,
              jobPositionTitle: ch.data.jobPositionTitle,
            },
            ...comps.filter((c) => c.id !== ch.tempId),
          ]
        }
        break
      }
      case 'update_competency':
        comps = comps.map((c) =>
          c.id === ch.id
            ? {
                ...c,
                code: ch.next.code,
                name: ch.next.name,
                description: ch.next.description,
                status: ch.next.status,
                skillIds: [...ch.next.skillIds],
              }
            : c
        )
        break
      case 'delete_competency':
        comps = comps.filter((c) => c.id !== ch.id)
        break
      case 'create_skill': {
        const dupServer = skills.find(
          (s) => (s.code || '').trim().toUpperCase() === ch.data.code.trim().toUpperCase()
        )
        if (!dupServer) {
          skills = [
            {
              id: ch.tempId,
              code: ch.data.code,
              name: ch.data.name,
              description: ch.data.description,
              status: ch.data.status,
              ...(ch.data.departmentId ? { departmentId: ch.data.departmentId } : {}),
              ...(ch.data.departmentName ? { departmentName: ch.data.departmentName } : {}),
              ...(ch.data.jobPositionCode ? { jobPositionCode: ch.data.jobPositionCode } : {}),
              ...(ch.data.jobPositionTitle ? { jobPositionTitle: ch.data.jobPositionTitle } : {}),
            } as MicroSkillModel,
            ...skills.filter((s) => s.id !== ch.tempId),
          ]
        }
        break
      }
      case 'update_skill':
        skills = skills.map((s) =>
          s.id === ch.id
            ? {
                ...s,
                code: ch.next.code,
                name: ch.next.name,
                description: ch.next.description,
                status: ch.next.status,
              }
            : s
        )
        break
      case 'delete_skill':
        skills = skills.filter((s) => s.id !== ch.id)
        comps = comps.map((c) => ({
          ...c,
          skillIds: (c.skillIds || []).filter((sid) => sid !== ch.id && sid !== ch.snapshot.code),
        }))
        prereqs = prereqs.filter((p) => p.sourceSkillId !== ch.id && p.targetSkillId !== ch.id)
        break
      case 'update_module':
        modules = modules.map((m) =>
          m.id === ch.id
            ? {
                ...m,
                title: ch.next.title,
                durationMinutes: ch.next.durationMinutes,
                status: ch.next.status,
                teachesSkillIds: [...ch.next.teachesSkillIds],
              }
            : m
        )
        break
      case 'add_has_skill':
        comps = comps.map((c) =>
          c.id === ch.compId
            ? { ...c, skillIds: Array.from(new Set([...(c.skillIds || []), ch.skillId])) }
            : c
        )
        break
      case 'remove_has_skill':
        comps = comps.map((c) =>
          c.id === ch.compId
            ? { ...c, skillIds: (c.skillIds || []).filter((sid) => sid !== ch.skillId && sid !== ch.skillCode) }
            : c
        )
        break
      case 'add_prereq':
        if (!prereqs.some((p) => p.sourceSkillId === ch.sourceSkillId && p.targetSkillId === ch.targetSkillId)) {
          prereqs.push({
            id: `staged-prereq-${ch.sourceSkillId}-${ch.targetSkillId}`,
            sourceSkillId: ch.sourceSkillId,
            sourceSkillCode: ch.sourceCode,
            sourceSkillName: ch.sourceName,
            targetSkillId: ch.targetSkillId,
            targetSkillCode: ch.targetCode,
            targetSkillName: ch.targetName,
            status: 'ACTIVE',
          })
        }
        break
      case 'reverse_prereq':
        prereqs = prereqs.map((p) =>
          p.sourceSkillId === ch.sourceSkillId && p.targetSkillId === ch.targetSkillId
            ? {
                ...p,
                sourceSkillId: ch.targetSkillId,
                sourceSkillCode: ch.targetCode,
                sourceSkillName: ch.targetName,
                targetSkillId: ch.sourceSkillId,
                targetSkillCode: ch.sourceCode,
                targetSkillName: ch.sourceName,
              }
            : p
        )
        break
      case 'remove_prereq':
        prereqs = prereqs.filter(
          (p) => !(p.sourceSkillId === ch.sourceSkillId && p.targetSkillId === ch.targetSkillId)
        )
        break
      case 'update_role':
        roles = roles.map((r) => (r.id === ch.roleId ? ch.nextRole : r))
        break
    }
  }

  return { competencies: comps, microSkills: skills, prerequisites: prereqs, modules, targetRoles: roles }
}

export interface StagedChangeDetailRow {
  field: string
  before?: string
  after?: string
}

function summarizeCompDiff(prev: StagedCompetencySnapshot, next: StagedCompetencySnapshot): StagedChangeDetailRow[] {
  const rows: StagedChangeDetailRow[] = []
  if (prev.code !== next.code) rows.push({ field: 'Code', before: prev.code, after: next.code })
  if (prev.name !== next.name) rows.push({ field: 'Name', before: prev.name, after: next.name })
  if ((prev.description || '') !== (next.description || '')) {
    rows.push({ field: 'Description', before: prev.description || '—', after: next.description || '—' })
  }
  if (prev.status !== next.status) rows.push({ field: 'Status', before: prev.status, after: next.status })
  return rows
}

function formatProvisionSummary(p: ProvisionForm): string {
  return `F: ${p.FOUNDATION.mode || '—'} · I: ${p.INTERMEDIATE.mode || '—'} · A: ${p.ADVANCED.mode || '—'}`
}

function summarizeSkillDiff(prev: StagedSkillSnapshot, next: StagedSkillSnapshot): StagedChangeDetailRow[] {
  const rows: StagedChangeDetailRow[] = []
  if (prev.code !== next.code) rows.push({ field: 'Code', before: prev.code, after: next.code })
  if (prev.name !== next.name) rows.push({ field: 'Name', before: prev.name, after: next.name })
  if ((prev.description || '') !== (next.description || '')) {
    rows.push({ field: 'Description', before: prev.description || '—', after: next.description || '—' })
  }
  if (prev.status !== next.status) rows.push({ field: 'Status', before: prev.status, after: next.status })
  const prevProv = formatProvisionSummary(prev.provision)
  const nextProv = formatProvisionSummary(next.provision)
  if (prevProv !== nextProv) rows.push({ field: 'Knowledge Levels', before: prevProv, after: nextProv })
  return rows
}

function summarizeModuleDiff(prev: StagedModuleSnapshot, next: StagedModuleSnapshot): StagedChangeDetailRow[] {
  const rows: StagedChangeDetailRow[] = []
  if (prev.title !== next.title) rows.push({ field: 'Title', before: prev.title, after: next.title })
  if (prev.durationMinutes !== next.durationMinutes) {
    rows.push({
      field: 'Duration',
      before: prev.durationMinutes != null ? `${prev.durationMinutes} min` : '—',
      after: next.durationMinutes != null ? `${next.durationMinutes} min` : '—',
    })
  }
  if ((prev.status || '') !== (next.status || '')) {
    rows.push({ field: 'Status', before: prev.status || '—', after: next.status || '—' })
  }
  const prevSkills = prev.teachesSkillIds.join(', ')
  const nextSkills = next.teachesSkillIds.join(', ')
  if (prevSkills !== nextSkills) {
    rows.push({
      field: 'Taught Skills',
      before: `${prev.teachesSkillIds.length} skill(s)`,
      after: `${next.teachesSkillIds.length} skill(s)`,
    })
  }
  return rows
}

function summarizeRoleDiff(prevRole: TargetRoleModel, nextRole: TargetRoleModel): StagedChangeDetailRow[] {
  const rows: StagedChangeDetailRow[] = []
  const allLevels = Array.from(
    new Set([
      ...Object.keys(prevRole.levelCompetencies || {}),
      ...Object.keys(nextRole.levelCompetencies || {}),
    ])
  )
  allLevels.forEach((lvl) => {
    const prevList = prevRole.levelCompetencies?.[lvl] || []
    const nextList = nextRole.levelCompetencies?.[lvl] || []
    const added = nextList.filter((id) => !prevList.includes(id))
    const removed = prevList.filter((id) => !nextList.includes(id))
    added.forEach((id) => rows.push({ field: `Assigned Competency (${lvl})`, after: id }))
    removed.forEach((id) => rows.push({ field: `Removed Competency (${lvl})`, before: id }))
  })

  const prevTargets = prevRole.skillTargets || []
  const nextTargets = nextRole.skillTargets || []
  const targetKey = (st: TargetRoleModel['skillTargets'][number]) =>
    `${(st.level || '').toLowerCase()}::${st.skillId || st.skillCode || ''}`
  const prevKeys = new Set(prevTargets.map(targetKey))
  const nextKeys = new Set(nextTargets.map(targetKey))

  nextTargets.forEach((st) => {
    if (!prevKeys.has(targetKey(st))) {
      const levels = (st.requiredKnowledgeLevels || []).join(', ')
      rows.push({
        field: `Added Required Skill (${st.level})`,
        after: `${st.skillCode || st.skillId}${st.skillName ? ` — ${st.skillName}` : ''}${levels ? ` (${levels})` : ''}`,
      })
    }
  })
  prevTargets.forEach((st) => {
    if (!nextKeys.has(targetKey(st))) {
      rows.push({
        field: `Removed Required Skill (${st.level})`,
        before: `${st.skillCode || st.skillId}${st.skillName ? ` — ${st.skillName}` : ''}`,
      })
    }
  })
  return rows
}

function formatDiffSubtitle(rows: StagedChangeDetailRow[], fallback: string): string {
  if (rows.length === 0) return fallback
  return rows.map((r) => `${r.field}: ${r.before} → ${r.after}`).join(' · ')
}

export function getStagedChangeDetails(ch: StagedGraphChange): StagedChangeDetailRow[] {
  switch (ch.kind) {
    case 'create_competency':
      return [
        { field: 'Code', after: ch.data.code },
        { field: 'Name', after: ch.data.name },
        { field: 'Description', after: ch.data.description || '—' },
        { field: 'Department', after: ch.data.departmentName || '—' },
      ]
    case 'update_competency':
      return summarizeCompDiff(ch.prev, ch.next)
    case 'delete_competency':
      return [
        { field: 'Code', before: ch.snapshot.code },
        { field: 'Name', before: ch.snapshot.name },
        { field: 'Description', before: ch.snapshot.description || '—' },
      ]
    case 'create_skill':
      return [
        { field: 'Code', after: ch.data.code },
        { field: 'Name', after: ch.data.name },
        { field: 'Description', after: ch.data.description || '—' },
        { field: 'Knowledge Levels', after: formatProvisionSummary(ch.data.provision) },
        { field: 'Department', after: ch.data.departmentName || '—' },
      ]
    case 'update_skill':
      return summarizeSkillDiff(ch.prev, ch.next)
    case 'delete_skill':
      return [
        { field: 'Code', before: ch.snapshot.code },
        { field: 'Name', before: ch.snapshot.name },
        { field: 'Description', before: ch.snapshot.description || '—' },
      ]
    case 'update_module':
      return summarizeModuleDiff(ch.prev, ch.next)
    case 'add_has_skill':
      return [
        { field: 'Relationship', after: 'Has Skill' },
        { field: 'From Competency', after: `${ch.compCode} — ${ch.compName}` },
        { field: 'To Micro-skill', after: `${ch.skillCode} — ${ch.skillName}` },
      ]
    case 'remove_has_skill':
      return [
        { field: 'Relationship', before: 'Has Skill' },
        { field: 'From Competency', before: `${ch.compCode} — ${ch.compName}` },
        { field: 'To Micro-skill', before: `${ch.skillCode} — ${ch.skillName}` },
      ]
    case 'add_prereq':
      return [
        { field: 'Relationship', after: 'Prerequisite' },
        { field: 'From Micro-skill', after: `${ch.sourceCode} — ${ch.sourceName}` },
        { field: 'Requires', after: `${ch.targetCode} — ${ch.targetName}` },
      ]
    case 'reverse_prereq':
      return [
        { field: 'Relationship', before: 'Prerequisite', after: 'Prerequisite (Reversed)' },
        { field: 'Direction', before: `${ch.sourceCode} → ${ch.targetCode}`, after: `${ch.targetCode} → ${ch.sourceCode}` },
      ]
    case 'remove_prereq':
      return [
        { field: 'Relationship', before: 'Prerequisite' },
        { field: 'From Micro-skill', before: `${ch.sourceCode} — ${ch.sourceName}` },
        { field: 'Required', before: `${ch.targetCode} — ${ch.targetName}` },
      ]
    case 'update_role': {
      const diff = summarizeRoleDiff(ch.prevRole, ch.nextRole)
      return diff.length > 0 ? diff : [{ field: 'Update', after: ch.summary }]
    }
  }
}

export function doesChangeAffectNode(
  ch: StagedGraphChange,
  nodeId: string,
  targetRoleId?: string,
  levelName?: string
): boolean {
  switch (ch.kind) {
    case 'create_competency':
    case 'create_skill':
      return ch.tempId === nodeId
    case 'update_competency':
    case 'delete_competency':
    case 'update_skill':
    case 'delete_skill':
    case 'update_module':
      return ch.id === nodeId
    case 'add_has_skill':
    case 'remove_has_skill':
      return ch.compId === nodeId || ch.skillId === nodeId
    case 'add_prereq':
    case 'reverse_prereq':
    case 'remove_prereq':
      return ch.sourceSkillId === nodeId || ch.targetSkillId === nodeId
    case 'update_role': {
      if (ch.roleId !== (targetRoleId || nodeId)) return false
      if (!levelName) return true
      const needle = `(${levelName.toLowerCase()})`
      const diff = summarizeRoleDiff(ch.prevRole, ch.nextRole)
      if (diff.length > 0) {
        return diff.some((r) => r.field.toLowerCase().includes(needle))
      }
      return ch.summary.toLowerCase().includes(levelName.toLowerCase())
    }
  }
}

export function describeStagedChange(ch: StagedGraphChange): {
  badge: string
  variant: 'primary' | 'success' | 'warning' | 'destructive' | 'secondary'
  title: string
  subtitle: string
} {
  switch (ch.kind) {
    case 'create_competency':
      return { badge: 'Create Competency', variant: 'success', title: `${ch.data.code} — ${ch.data.name}`, subtitle: `New competency${ch.data.departmentName ? ` · ${ch.data.departmentName}` : ''}` }
    case 'update_competency': {
      const diff = summarizeCompDiff(ch.prev, ch.next)
      return { badge: 'Edit Competency', variant: 'warning', title: `${ch.next.code} — ${ch.next.name}`, subtitle: formatDiffSubtitle(diff, 'Updated competency fields') }
    }
    case 'delete_competency':
      return { badge: 'Delete Competency', variant: 'destructive', title: `${ch.snapshot.code} — ${ch.snapshot.name}`, subtitle: 'Removed from catalog' }
    case 'create_skill':
      return { badge: 'Create Micro-skill', variant: 'success', title: `${ch.data.code} — ${ch.data.name}`, subtitle: `New micro-skill${ch.data.departmentName ? ` · ${ch.data.departmentName}` : ''}` }
    case 'update_skill': {
      const diff = summarizeSkillDiff(ch.prev, ch.next)
      return { badge: 'Edit Micro-skill', variant: 'warning', title: `${ch.next.code} — ${ch.next.name}`, subtitle: formatDiffSubtitle(diff, 'Updated micro-skill fields') }
    }
    case 'delete_skill':
      return { badge: 'Delete Micro-skill', variant: 'destructive', title: `${ch.snapshot.code} — ${ch.snapshot.name}`, subtitle: 'Removed from catalog' }
    case 'update_module': {
      const diff = summarizeModuleDiff(ch.prev, ch.next)
      return { badge: 'Edit Module', variant: 'warning', title: `${ch.next.code} — ${ch.next.title}`, subtitle: formatDiffSubtitle(diff, `${ch.next.teachesSkillIds.length} taught skills`) }
    }
    case 'add_has_skill':
      return { badge: 'Add Has Skill', variant: 'success', title: `${ch.compCode} → ${ch.skillCode}`, subtitle: `Link ${ch.skillName} into ${ch.compName}` }
    case 'remove_has_skill':
      return { badge: 'Remove Has Skill', variant: 'destructive', title: `${ch.compCode} ✕ ${ch.skillCode}`, subtitle: `Unlink ${ch.skillName} from ${ch.compName}` }
    case 'add_prereq':
      return { badge: 'Add Prerequisite', variant: 'success', title: `${ch.sourceCode} → ${ch.targetCode}`, subtitle: `${ch.sourceName} requires ${ch.targetName}` }
    case 'reverse_prereq':
      return { badge: 'Reverse Prerequisite', variant: 'warning', title: `${ch.sourceCode} ⇄ ${ch.targetCode}`, subtitle: `Now ${ch.targetCode} → ${ch.sourceCode}` }
    case 'remove_prereq':
      return { badge: 'Remove Prerequisite', variant: 'destructive', title: `${ch.sourceCode} ✕ ${ch.targetCode}`, subtitle: `${ch.sourceName} / ${ch.targetName}` }
    case 'update_role': {
      const diff = summarizeRoleDiff(ch.prevRole, ch.nextRole)
      const subtitle =
        diff.length > 0
          ? diff.map((r) => `${r.field}: ${r.after ?? r.before ?? ''}`).join(' · ')
          : ch.summary
      return { badge: 'Update Role', variant: 'primary', title: `${ch.roleCode} — ${ch.roleTitle}`, subtitle }
    }
  }
}

function roleSnapshotReferencesAny(role: TargetRoleModel, keys: Set<string>): boolean {
  if (keys.size === 0) return false
  if ((role.competencyIds || []).some((id) => keys.has(id))) return true
  if (
    Object.values(role.levelCompetencies || {}).some((ids) =>
      (ids || []).some((id) => keys.has(id))
    )
  ) {
    return true
  }
  if (
    (role.skillTargets || []).some(
      (st) => keys.has(st.skillId) || (st.skillCode ? keys.has(st.skillCode) : false)
    )
  ) {
    return true
  }
  return false
}

function changeReferencesAnyKey(ch: StagedGraphChange, keys: Set<string>): boolean {
  if (keys.size === 0) return false
  switch (ch.kind) {
    case 'create_competency':
      return keys.has(ch.tempId) || ch.data.skillIds.some((id) => keys.has(id))
    case 'update_competency':
      return (
        keys.has(ch.id) ||
        ch.next.skillIds.some((id) => keys.has(id)) ||
        ch.prev.skillIds.some((id) => keys.has(id))
      )
    case 'delete_competency':
      return keys.has(ch.id)
    case 'create_skill':
      return keys.has(ch.tempId)
    case 'update_skill':
    case 'delete_skill':
      return keys.has(ch.id)
    case 'update_module':
      return (
        keys.has(ch.id) ||
        ch.next.teachesSkillIds.some((id) => keys.has(id)) ||
        ch.prev.teachesSkillIds.some((id) => keys.has(id))
      )
    case 'add_has_skill':
    case 'remove_has_skill':
      return (
        keys.has(ch.compId) ||
        keys.has(ch.compCode) ||
        keys.has(ch.skillId) ||
        keys.has(ch.skillCode)
      )
    case 'add_prereq':
    case 'reverse_prereq':
    case 'remove_prereq':
      return (
        keys.has(ch.sourceSkillId) ||
        keys.has(ch.sourceCode) ||
        keys.has(ch.targetSkillId) ||
        keys.has(ch.targetCode)
      )
    case 'update_role':
      return (
        roleSnapshotReferencesAny(ch.nextRole, keys) ||
        roleSnapshotReferencesAny(ch.prevRole, keys)
      )
  }
}

function isPostActivationRelationChange(ch: StagedGraphChange, keys: Set<string>): boolean {
  if (keys.size === 0) return false
  switch (ch.kind) {
    case 'add_has_skill':
      return (
        keys.has(ch.compId) ||
        keys.has(ch.compCode) ||
        keys.has(ch.skillId) ||
        keys.has(ch.skillCode)
      )
    case 'add_prereq':
    case 'reverse_prereq':
      return (
        keys.has(ch.sourceSkillId) ||
        keys.has(ch.sourceCode) ||
        keys.has(ch.targetSkillId) ||
        keys.has(ch.targetCode)
      )
    case 'update_module': {
      const addedSkills = ch.next.teachesSkillIds.filter((id) => !ch.prev.teachesSkillIds.includes(id))
      return addedSkills.some((id) => keys.has(id))
    }
    case 'update_role':
      return roleSnapshotReferencesAny(ch.nextRole, keys)
    case 'update_competency':
      return (
        keys.has(ch.id) &&
        ch.next.skillIds.some((id) => !ch.prev.skillIds.includes(id))
      )
    default:
      return false
  }
}

/**
 * Computes the resulting staged changes list when rolling back a specific change,
 * cascading to dependent later changes (e.g. relations created after a Draft -> Active
 * activation, or edits/relations referencing a rolled-back node creation).
 */
export function computeRollbackChanges(
  changes: StagedGraphChange[],
  targetChangeId: string
): { nextChanges: StagedGraphChange[]; cascadedCount: number } {
  const targetIdx = changes.findIndex((c) => c.changeId === targetChangeId)
  if (targetIdx === -1) {
    return { nextChanges: changes, cascadedCount: 0 }
  }

  const target = changes[targetIdx]
  const removedIds = new Set<string>([targetChangeId])
  const removedNodeKeys = new Set<string>()
  const demotedNodeKeys = new Set<string>()
  const demotedNodeIds = new Set<string>()
  const rolledBackRoleIds = new Set<string>()

  if (target.kind === 'create_competency' || target.kind === 'create_skill') {
    removedNodeKeys.add(target.tempId)
    if (target.data.code) removedNodeKeys.add(target.data.code)
  } else if (
    (target.kind === 'update_competency' || target.kind === 'update_skill') &&
    target.prev.status === 'DRAFT' &&
    target.next.status === 'ACTIVE'
  ) {
    demotedNodeIds.add(target.id)
    demotedNodeKeys.add(target.id)
    if (target.next.code) demotedNodeKeys.add(target.next.code)
    if (target.prev.code) demotedNodeKeys.add(target.prev.code)
  } else if (target.kind === 'update_role') {
    rolledBackRoleIds.add(target.roleId)
  }

  for (let i = targetIdx + 1; i < changes.length; i++) {
    const ch = changes[i]
    if (removedNodeKeys.size > 0 && changeReferencesAnyKey(ch, removedNodeKeys)) {
      removedIds.add(ch.changeId)
      continue
    }
    if (demotedNodeKeys.size > 0 && isPostActivationRelationChange(ch, demotedNodeKeys)) {
      removedIds.add(ch.changeId)
      if (ch.kind === 'update_role') {
        rolledBackRoleIds.add(ch.roleId)
      }
      continue
    }
    if (rolledBackRoleIds.size > 0 && ch.kind === 'update_role' && rolledBackRoleIds.has(ch.roleId)) {
      removedIds.add(ch.changeId)
      continue
    }
  }

  const nextChanges: StagedGraphChange[] = []
  for (const ch of changes) {
    if (removedIds.has(ch.changeId)) continue
    if (
      demotedNodeIds.size > 0 &&
      ch.kind === 'update_competency' &&
      demotedNodeIds.has(ch.id)
    ) {
      nextChanges.push({
        ...ch,
        prev: { ...ch.prev, status: 'DRAFT' },
        next: { ...ch.next, status: 'DRAFT' },
      })
      continue
    }
    if (
      demotedNodeIds.size > 0 &&
      ch.kind === 'update_skill' &&
      demotedNodeIds.has(ch.id)
    ) {
      nextChanges.push({
        ...ch,
        prev: { ...ch.prev, status: 'DRAFT' },
        next: { ...ch.next, status: 'DRAFT' },
      })
      continue
    }
    nextChanges.push(ch)
  }

  return {
    nextChanges,
    cascadedCount: removedIds.size - 1,
  }
}

export interface StagedChangeConflictRef {
  kind: 'targetRole' | 'competency' | 'skill' | 'module' | 'validation'
  label: string
}

export interface StagedChangeConflict {
  reason: string
  references: StagedChangeConflictRef[]
}

/**
 * Analyzes staged changes against the effective catalog (after applying all staged changes)
 * and returns any blocking references or validation conflicts keyed by `changeId`.
 */
export function analyzeStagedChanges(
  baseComps: CompetencyModel[],
  baseSkills: MicroSkillModel[],
  basePrereqs: PrerequisiteEdge[],
  baseModules: LearningModuleDto[],
  baseRoles: TargetRoleModel[],
  changes: StagedGraphChange[]
): Map<string, StagedChangeConflict[]> {
  const result = new Map<string, StagedChangeConflict[]>()
  if (changes.length === 0) return result

  const effective = applyStagedChangesToCatalog(
    baseComps,
    baseSkills,
    basePrereqs,
    baseModules,
    baseRoles,
    changes
  )

  for (const ch of changes) {
    const conflicts: StagedChangeConflict[] = []

    if (ch.kind === 'delete_skill') {
      const skillKeys = new Set([ch.id, ch.snapshot.code].filter(Boolean))
      const refs: StagedChangeConflictRef[] = []

      // Evaluate references BEFORE this delete_skill strips them out of effective catalog
      const catalogWithoutThisDelete = applyStagedChangesToCatalog(
        baseComps,
        baseSkills,
        basePrereqs,
        baseModules,
        baseRoles,
        changes.filter((c) => c.changeId !== ch.changeId)
      )

      const formatRoleRef = (r: TargetRoleModel) => {
        const status = String(r.status || 'DRAFT').toUpperCase()
        const locked = status === 'PUBLISHED' || status === 'APPROVED' || status === 'SUBMITTED'
        const ver = r.version ? ` v${r.version}` : ''
        return {
          locked,
          label: `${r.code}${ver} — ${r.title} [${status}${locked ? ' · Locked' : ''}]`,
        }
      }

      const lockedLabels: string[] = []
      const removableLabels: string[] = []

      catalogWithoutThisDelete.targetRoles.forEach((r) => {
        const used = (r.skillTargets || []).some(
          (st) => skillKeys.has(st.skillId) || (st.skillCode ? skillKeys.has(st.skillCode) : false)
        )
        if (used) {
          const info = formatRoleRef(r)
          refs.push({ kind: 'targetRole', label: info.label })
          if (info.locked) lockedLabels.push(info.label)
          else removableLabels.push(info.label)
        }
      })

      catalogWithoutThisDelete.competencies.forEach((c) => {
        if ((c.skillIds || []).some((sid) => skillKeys.has(sid))) {
          const code = c.code && c.code.length <= 24 ? c.code : 'PRACTICE'
          const lbl = `${code} — ${c.name}`
          refs.push({ kind: 'competency', label: lbl })
          removableLabels.push(lbl)
        }
      })

      catalogWithoutThisDelete.prerequisites.forEach((p) => {
        if (skillKeys.has(p.sourceSkillId) || (p.sourceSkillCode && skillKeys.has(p.sourceSkillCode))) {
          const lbl = `Prerequisite: ${p.targetSkillCode || p.targetSkillName}`
          refs.push({ kind: 'skill', label: lbl })
          removableLabels.push(lbl)
        } else if (skillKeys.has(p.targetSkillId) || (p.targetSkillCode && skillKeys.has(p.targetSkillCode))) {
          const lbl = `Required by: ${p.sourceSkillCode || p.sourceSkillName}`
          refs.push({ kind: 'skill', label: lbl })
          removableLabels.push(lbl)
        }
      })

      catalogWithoutThisDelete.modules.forEach((m) => {
        if ((m.teachesSkillIds || []).some((sid) => skillKeys.has(sid))) {
          const modCode = m.code && m.code.length <= 24 ? m.code : 'MODULE'
          const lbl = `Module: ${modCode} — ${m.title} [Read-only]`
          refs.push({ kind: 'module', label: lbl })
          lockedLabels.push(lbl)
        }
      })

      if (refs.length > 0) {
        const uniqueRefs = Array.from(
          new Map(refs.map((r) => [`${r.kind}::${r.label}`, r])).values()
        )
        const reason =
          lockedLabels.length > 0
            ? `Blocked by locked/read-only reference(s): ${Array.from(new Set(lockedLabels)).join(', ')}. These cannot be unlinked automatically.`
            : `Cannot delete micro-skill ${ch.snapshot.code} while referenced (${uniqueRefs.length} link(s)). Click "Remove All Relations" to unlink them.`
        conflicts.push({
          reason,
          references: uniqueRefs,
        })
      }
    } else if (ch.kind === 'delete_competency') {
      const compKeys = new Set([ch.id, ch.snapshot.code].filter(Boolean))
      const refs: StagedChangeConflictRef[] = []
      const lockedLabels: string[] = []
      const removableLabels: string[] = []

      effective.targetRoles.forEach((r) => {
        const inDirect = (r.competencyIds || []).some((cid) => compKeys.has(cid))
        const inLevels = Object.values(r.levelCompetencies || {}).some((ids) =>
          (ids || []).some((cid) => compKeys.has(cid))
        )
        if (inDirect || inLevels) {
          const status = String(r.status || 'DRAFT').toUpperCase()
          const locked = status === 'PUBLISHED' || status === 'APPROVED' || status === 'SUBMITTED'
          const ver = r.version ? ` v${r.version}` : ''
          const lbl = `${r.code}${ver} — ${r.title} [${status}${locked ? ' · Locked' : ''}]`
          refs.push({ kind: 'targetRole', label: lbl })
          if (locked) lockedLabels.push(lbl)
          else removableLabels.push(lbl)
        }
      })

      // Also check if the competency still has mapped Micro-skills (accounting for any staged unlinks/deletes)
      const catalogWithoutThisDelete = applyStagedChangesToCatalog(
        baseComps,
        baseSkills,
        basePrereqs,
        baseModules,
        baseRoles,
        changes.filter((c) => c.changeId !== ch.changeId)
      )
      const compBeforeDelete = catalogWithoutThisDelete.competencies.find((c) => c.id === ch.id)
      const mappedSkillIds = compBeforeDelete?.skillIds ?? ch.snapshot.skillIds ?? []
      mappedSkillIds.forEach((sid) => {
        const sk = effective.microSkills.find((s) => s.id === sid || s.code === sid)
        if (sk) {
          const lbl = `${sk.code} — ${sk.name}`
          refs.push({ kind: 'skill', label: lbl })
          removableLabels.push(lbl)
        }
      })

      if (refs.length > 0) {
        const uniqueRefs = Array.from(
          new Map(refs.map((r) => [`${r.kind}::${r.label}`, r])).values()
        )
        const reason =
          lockedLabels.length > 0
            ? `Blocked by locked role(s): ${Array.from(new Set(lockedLabels)).join(', ')}. Published/approved role versions cannot be edited.`
            : `Cannot delete competency ${ch.snapshot.code} while referenced (${uniqueRefs.length} link(s)). Click "Remove All Relations" to unlink them.`
        conflicts.push({
          reason,
          references: uniqueRefs,
        })
      }
    } else if (ch.kind === 'create_competency') {
      const normCode = ch.data.code.trim().toUpperCase()
      if (!normCode) {
        conflicts.push({
          reason: 'Competency code is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Code' }],
        })
      } else {
        const dup = baseComps.find((c) => (c.code || '').trim().toUpperCase() === normCode)
        if (dup) {
          conflicts.push({
            reason: `Competency code "${normCode}" already exists in the catalog.`,
            references: [{ kind: 'competency', label: `${dup.code} — ${dup.name}` }],
          })
        }
        const dupStaged = changes.find(
          (other) =>
            other.changeId !== ch.changeId &&
            other.kind === 'create_competency' &&
            other.data.code.trim().toUpperCase() === normCode
        )
        if (dupStaged && dupStaged.kind === 'create_competency') {
          conflicts.push({
            reason: `Duplicate staged competency code "${normCode}".`,
            references: [{ kind: 'competency', label: `${dupStaged.data.code} — ${dupStaged.data.name}` }],
          })
        }
      }
      if (!ch.data.name.trim()) {
        conflicts.push({
          reason: 'Competency name is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Name' }],
        })
      }
    } else if (ch.kind === 'create_skill') {
      const normCode = ch.data.code.trim().toUpperCase()
      if (!normCode) {
        conflicts.push({
          reason: 'Micro-skill code is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Code' }],
        })
      } else {
        const dup = baseSkills.find((s) => (s.code || '').trim().toUpperCase() === normCode)
        if (dup) {
          conflicts.push({
            reason: `Micro-skill code "${normCode}" already exists in the catalog.`,
            references: [{ kind: 'skill', label: `${dup.code} — ${dup.name}` }],
          })
        }
        const dupStaged = changes.find(
          (other) =>
            other.changeId !== ch.changeId &&
            other.kind === 'create_skill' &&
            other.data.code.trim().toUpperCase() === normCode
        )
        if (dupStaged && dupStaged.kind === 'create_skill') {
          conflicts.push({
            reason: `Duplicate staged micro-skill code "${normCode}".`,
            references: [{ kind: 'skill', label: `${dupStaged.data.code} — ${dupStaged.data.name}` }],
          })
        }
      }
      if (!ch.data.name.trim()) {
        conflicts.push({
          reason: 'Micro-skill name is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Name' }],
        })
      }
    } else if (ch.kind === 'update_competency') {
      if (!ch.next.name.trim()) {
        conflicts.push({
          reason: 'Competency name is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Name' }],
        })
      }
      if (ch.next.status === 'ACTIVE') {
        const desc = (ch.next.description || '').trim()
        if (!desc || desc === '--' || desc.length < 2) {
          conflicts.push({
            reason: 'Active competency requires a description of at least 2 characters.',
            references: [{ kind: 'validation', label: 'Description required' }],
          })
        }
      }
    } else if (ch.kind === 'update_skill') {
      if (!ch.next.name.trim()) {
        conflicts.push({
          reason: 'Micro-skill name is required before saving.',
          references: [{ kind: 'validation', label: 'Missing Name' }],
        })
      }
      if (ch.next.status === 'ACTIVE') {
        const desc = (ch.next.description || '').trim()
        if (!desc || desc === '--' || desc.length < 2) {
          conflicts.push({
            reason: 'Active micro-skill requires a description of at least 2 characters.',
            references: [{ kind: 'validation', label: 'Description required' }],
          })
        }
      }
    } else if (ch.kind === 'add_has_skill') {
      const compExists = effective.competencies.some((c) => c.id === ch.compId || c.code === ch.compCode)
      const skillExists = effective.microSkills.some((s) => s.id === ch.skillId || s.code === ch.skillCode)
      if (!compExists) {
        conflicts.push({
          reason: `Target competency ${ch.compCode} is missing or staged for deletion.`,
          references: [{ kind: 'competency', label: `${ch.compCode} — ${ch.compName}` }],
        })
      }
      if (!skillExists) {
        conflicts.push({
          reason: `Target micro-skill ${ch.skillCode} is missing or staged for deletion.`,
          references: [{ kind: 'skill', label: `${ch.skillCode} — ${ch.skillName}` }],
        })
      }
    } else if (ch.kind === 'add_prereq' || ch.kind === 'reverse_prereq') {
      const newSource = ch.kind === 'add_prereq' ? ch.sourceSkillId : ch.targetSkillId
      const newTarget = ch.kind === 'add_prereq' ? ch.targetSkillId : ch.sourceSkillId
      const newSourceCode = ch.kind === 'add_prereq' ? ch.sourceCode : ch.targetCode
      const newTargetCode = ch.kind === 'add_prereq' ? ch.targetCode : ch.sourceCode

      const sourceExists = effective.microSkills.some((s) => s.id === newSource)
      const targetExists = effective.microSkills.some((s) => s.id === newTarget)
      if (!sourceExists) {
        conflicts.push({
          reason: `Source micro-skill ${newSourceCode} is missing or staged for deletion.`,
          references: [{ kind: 'skill', label: newSourceCode }],
        })
      }
      if (!targetExists) {
        conflicts.push({
          reason: `Target micro-skill ${newTargetCode} is missing or staged for deletion.`,
          references: [{ kind: 'skill', label: newTargetCode }],
        })
      }
      if (newSource === newTarget) {
        conflicts.push({
          reason: `A micro-skill (${newSourceCode}) cannot require itself as a prerequisite.`,
          references: [{ kind: 'skill', label: newSourceCode }],
        })
      } else if (sourceExists && targetExists) {
        // Cycle check: if newTarget can already reach newSource in effective.prerequisites, adding newSource -> newTarget creates a cycle
        const adj = new Map<string, string[]>()
        effective.prerequisites.forEach((p) => {
          if (p.sourceSkillId === newSource && p.targetSkillId === newTarget) return
          const list = adj.get(p.sourceSkillId) || []
          list.push(p.targetSkillId)
          adj.set(p.sourceSkillId, list)
        })
        const visited = new Set<string>([newTarget])
        const queue = [newTarget]
        let createsCycle = false
        while (queue.length > 0) {
          const curr = queue.shift()!
          if (curr === newSource) {
            createsCycle = true
            break
          }
          for (const next of adj.get(curr) || []) {
            if (!visited.has(next)) {
              visited.add(next)
              queue.push(next)
            }
          }
        }
        if (createsCycle) {
          conflicts.push({
            reason: `Prerequisite ${newSourceCode} → ${newTargetCode} creates a circular dependency cycle.`,
            references: [
              { kind: 'skill', label: newSourceCode },
              { kind: 'skill', label: newTargetCode },
            ],
          })
        }
      }
    } else if (ch.kind === 'update_module') {
      if (!ch.next.teachesSkillIds || ch.next.teachesSkillIds.length !== 1) {
        conflicts.push({
          reason: `Learning module ${ch.next.code} must teach exactly 1 micro-skill.`,
          references: [{ kind: 'module', label: `${ch.next.code} — ${ch.next.title}` }],
        })
      }
    } else if (ch.kind === 'update_role') {
      const status = String(ch.nextRole.status || '').toLowerCase()
      if (status === 'published' || status === 'approved' || status === 'submitted') {
        conflicts.push({
          reason: `Target role ${ch.roleCode} is currently "${status.toUpperCase()}" and cannot be modified directly.`,
          references: [{ kind: 'targetRole', label: `${ch.roleCode} — ${ch.roleTitle}` }],
        })
      }
      const deletedCompIds = new Set(
        changes.filter((c): c is Extract<StagedGraphChange, { kind: 'delete_competency' }> => c.kind === 'delete_competency').map((c) => c.id)
      )
      const deletedSkillIds = new Set(
        changes.filter((c): c is Extract<StagedGraphChange, { kind: 'delete_skill' }> => c.kind === 'delete_skill').map((c) => c.id)
      )
      const prevRoleCompRefs = new Set([
        ...(ch.prevRole.competencyIds || []),
        ...Object.values(ch.prevRole.levelCompetencies || {}).flat(),
      ])
      const nextRoleCompRefs = [
        ...(ch.nextRole.competencyIds || []),
        ...Object.values(ch.nextRole.levelCompetencies || {}).flat(),
      ]
      // Only conflict if this update_role ADDS a competency that is staged for deletion
      if (nextRoleCompRefs.some((cid) => deletedCompIds.has(cid) && !prevRoleCompRefs.has(cid))) {
        conflicts.push({
          reason: `Target role ${ch.roleCode} adds a competency that is staged for deletion.`,
          references: [{ kind: 'targetRole', label: `${ch.roleCode} — ${ch.roleTitle}` }],
        })
      }
      const prevRoleSkillRefs = new Set((ch.prevRole.skillTargets || []).map((st) => st.skillId))
      // Only conflict if this update_role ADDS a micro-skill that is staged for deletion
      if ((ch.nextRole.skillTargets || []).some((st) => deletedSkillIds.has(st.skillId) && !prevRoleSkillRefs.has(st.skillId))) {
        conflicts.push({
          reason: `Target role ${ch.roleCode} adds a micro-skill that is staged for deletion.`,
          references: [{ kind: 'targetRole', label: `${ch.roleCode} — ${ch.roleTitle}` }],
        })
      }
    }

    if (conflicts.length > 0) {
      result.set(ch.changeId, conflicts)
    }
  }

  return result
}
