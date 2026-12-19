import type { MicroSkillDto } from '../../../shared/api/microSkillApi'
import type { KnowledgeLevel, RulePathway } from '../../../shared/api/requirementPathway'
import type { KnowledgeEntry } from '../baseline-assessment/knowledgeProfileApi'
import type { CurrentRole, CurrentLevel } from '../target-roles/currentRoleFlowApi'
import type { ExplorerCatalog } from './skillsExplorerApi'
import { individualKnowledgeState, INDIVIDUAL_KNOWLEDGE_LEVELS } from '../target-roles/individualSkillKnowledge'

export type ExplorerTier = 'job' | 'role' | 'competency' | 'skill'
export type ExplorerNodeType = ExplorerTier | 'level'
export interface ExplorerView { tier: ExplorerTier; jobId: string; roleId: string; levelId: string; competencyId: string; search: string; prerequisites: boolean; allLevels?: boolean }
export interface ExplorerNode { key: string; id: string; type: ExplorerNodeType; name: string; description: string; code?: string; x: number; y: number; width: number }
export interface ExplorerEdge { key: string; from: string; to: string; prerequisite: boolean; knowledge?: string }
export interface ExplorerScene { nodes: ExplorerNode[]; edges: ExplorerEdge[]; width: number; height: number; missingMembership: boolean }
export interface ExplorerLevelStatus { level: KnowledgeLevel; achieved: boolean; needsReview: boolean; baseline: boolean; known: boolean }
export const explorerNodeId = (skillId: string) => 'skills-explorer-skill-' + encodeURIComponent(skillId)

export function explorerSkillStates(skill: MicroSkillDto, entries: KnowledgeEntry[], complete: boolean): ExplorerLevelStatus[] {
  return INDIVIDUAL_KNOWLEDGE_LEVELS.map(level => {
    const state = individualKnowledgeState(entries, skill.id, skill.version, level)
    const baseline = Boolean(skill.version && entries.some(e => e.skillId === skill.id && e.skillVersion === skill.version &&
      e.knowledgeLevel === level && e.kind === 'DIAGNOSTIC' && e.purpose === 'BASELINE' &&
      e.passed && e.mandatorySatisfied && !e.vetoTriggered))
    return { level, achieved: state.achieved, needsReview: state.needsReview, baseline,
      known: Boolean(skill.version && (complete || state.achieved || baseline || state.needsReview)) }
  })
}
export function inCurrentPathway(skill: MicroSkillDto, pathway?: RulePathway | null) {
  return Boolean(pathway && !pathway.archived && pathway.steps.some(step => step.requirement.skillId === skill.id &&
    step.requirement.skillVersion === skill.version && step.state !== 'BYPASSED'))
}
const nodeKey = (type: ExplorerNodeType, id: string) => JSON.stringify([type, id])
const unique = (values: string[]) => [...new Set(values)]

/** Resolve explicit IDs/codes only; missing membership never becomes an invented Competency. */
function roleMembership(catalog: ExplorerCatalog, role: CurrentRole, level?: CurrentLevel) {
  const exact = catalog.memberships.find(item => item.id === role.id)
  const byCode = catalog.memberships.filter(item => item.code === role.code)
  const membership = exact ?? (byCode.length === 1 ? byCode[0] : undefined)
  const references = level ? unique([level.id, level.code, level.name].flatMap(key => membership?.levelCompetencies[key] ?? []))
    : unique([...(membership?.competencyIds ?? []), ...Object.values(membership?.levelCompetencies ?? {}).flat()])
  return catalog.competencies.filter(comp => references.includes(comp.id) || Boolean(comp.code && references.includes(comp.code)) ||
    Boolean(comp.levelId && (level ? level.id === comp.levelId : role.levels.some(item => item.id === comp.levelId))))
}
const memberSkills = (catalog: ExplorerCatalog, competencyId: string, skills: MicroSkillDto[]) => {
  const comp = catalog.competencies.find(c => c.id === competencyId)
  return skills.filter(skill => comp?.skillIds?.includes(skill.id) || comp?.memberSkills?.some(member => member.id === skill.id))
}

export function buildExplorerScene(catalog: ExplorerCatalog, skills: MicroSkillDto[], view: ExplorerView): ExplorerScene {
  const nodes: ExplorerNode[] = [], edges: ExplorerEdge[] = []
  let missingMembership = false
  const roles = catalog.roles.filter(role => !view.jobId || role.jobPositionId === view.jobId)
  const allowedIds = new Set(roles.flatMap(role => role.levels.flatMap(level => level.skills.map(skill => skill.id))))
  const job = catalog.jobs.find(job => job.id === view.jobId)
  const scopedSkills = view.jobId ? skills.filter(skill => allowedIds.has(skill.id) || Boolean(job && skill.jobPositionCode === job.code)) : skills
  const scopedComps = view.jobId ? catalog.competencies.filter(comp => roles.some(role => roleMembership(catalog, role).some(c => c.id === comp.id)) || Boolean(job && comp.jobPositionCode === job.code)) : catalog.competencies
  const add = (type: ExplorerNodeType, id: string, name: string, description = '', code?: string) => {
    const key = nodeKey(type, id)
    if (!nodes.some(node => node.key === key)) nodes.push({ key, id, type, name, description, code, x: 0, y: 0, width: type === 'skill' ? 280 : 224 })
    return key
  }
  const edge = (from: string, to: string, prerequisite = false, knowledge?: string) => {
    const key = JSON.stringify([from, to, prerequisite, knowledge])
    if (!edges.some(edge => edge.key === key)) edges.push({ key, from, to, prerequisite, knowledge })
  }
  const addSkill = (skill: MicroSkillDto) => add('skill', skill.id, skill.name, skill.description, skill.code)
  const role = view.tier === 'role' ? roles.find(role => role.id === view.roleId) : undefined
  const competency = view.tier === 'competency' ? scopedComps.find(comp => comp.id === view.competencyId) : undefined
  if (role) {
    const root = add('role', role.id, role.name, role.scope, role.code)
    const levels = role.levels.filter(level => view.allLevels || !view.levelId || level.id === view.levelId)
    for (const level of levels) {
      const levelKey = add('level', level.id, level.name, level.context, level.code)
      edge(root, levelKey)
      // Selecting a Role reveals Level choices; expanding Skills requires one Level or explicit opt-in.
      if (!view.levelId && !view.allLevels) continue
      const available = skills.filter(skill => level.skills.some(required => required.id === skill.id))
      const comps = roleMembership(catalog, role, level).filter(comp => !view.competencyId || comp.id === view.competencyId)
      const covered = new Set<string>()
      for (const comp of comps) {
        const compKey = add('competency', comp.id, comp.name, comp.description, comp.code)
        edge(levelKey, compKey)
        for (const skill of memberSkills(catalog, comp.id, available)) { covered.add(skill.id); edge(compKey, addSkill(skill)) }
      }
      for (const skill of available) if (!covered.has(skill.id) && !view.competencyId) { edge(levelKey, addSkill(skill)); missingMembership = true }
    }
  } else if (competency) {
    const root = add('competency', competency.id, competency.name, competency.description, competency.code)
    memberSkills(catalog, competency.id, scopedSkills).forEach(skill => edge(root, addSkill(skill)))
  } else {
    if (view.tier === 'job') catalog.jobs.forEach(job => add('job', job.id, job.name, job.description ?? '', job.code))
    if (view.tier === 'role') roles.forEach(role => add('role', role.id, role.name, role.scope, role.code))
    if (view.tier === 'competency') scopedComps.forEach(comp => add('competency', comp.id, comp.name, comp.description, comp.code))
    if (view.tier === 'skill') scopedSkills.forEach(addSkill)
  }
  if (view.prerequisites) {
    // Catalog source is the dependent; arrows point from the prerequisite to the dependent.
    for (const dependency of catalog.prerequisites) {
      const from = nodeKey('skill', dependency.targetSkillId), to = nodeKey('skill', dependency.sourceSkillId)
      if (nodes.some(n => n.key === from) && nodes.some(n => n.key === to)) edge(from, to, true,
        [dependency.prerequisiteKnowledgeLevel, dependency.dependentKnowledgeLevel].filter(Boolean).join(' → '))
    }
  }
  const search = view.search.trim().toLocaleLowerCase()
  let visible = nodes
  if (search) {
    const ids = new Set(nodes.filter(n => [n.name, n.code, n.description].join(' ').toLocaleLowerCase().includes(search)).map(n => n.key))
    let changed = true
    while (changed) {
      changed = false
      for (const edge of edges) if (!edge.prerequisite && ids.has(edge.to) && !ids.has(edge.from)) { ids.add(edge.from); changed = true }
    }
    visible = nodes.filter(n => ids.has(n.key))
  }
  const keys = new Set(visible.map(n => n.key)), visibleEdges = edges.filter(e => keys.has(e.from) && keys.has(e.to))
  if (role || competency) {
    const columns: ExplorerNodeType[] = role ? ['role', 'level', 'competency', 'skill'] : ['competency', 'skill']
    const height = Math.max(580, ...columns.map(type => visible.filter(n => n.type === type).length * 172 + 90))
    columns.forEach((type, col) => {
      const own = visible.filter(n => n.type === type)
      own.forEach((node, index) => { node.x = 32 + col * 316; node.y = 68 + (index + .5) * (height - 100) / Math.max(1, own.length) - 68 })
    })
    return { nodes: visible, edges: visibleEdges, width: role ? 1288 : 656, height, missingMembership }
  }
  visible.forEach((node, index) => { node.x = 32 + index % 3 * 322; node.y = 70 + Math.floor(index / 3) * 176 })
  return { nodes: visible, edges: visibleEdges, width: 1000, height: Math.max(480, Math.ceil(visible.length / 3) * 176 + 110), missingMembership }
}
