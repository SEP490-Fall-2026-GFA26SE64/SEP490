import type { CompetencyDto } from '../../../../shared/api/competencyApi'
import type { PrerequisiteEdgeDto } from '../../../../shared/api/prerequisiteApi'
import type { SkillTargetConfig, TargetRoleModel } from '../../../manager/data/ldManagerMockData'

export const configurationKey = (...parts: string[]) => JSON.stringify(parts)

/** Level strings are the identifiers used by the existing Role write contract. */
export function configurationLevels(role: TargetRoleModel): string[] {
  if (role.levels?.length) return [...new Set(role.levels)]
  return [...new Set([
    ...Object.keys(role.levelCompetencies ?? {}),
    ...role.skillTargets.flatMap(target => target.level ? [target.level] : []),
  ])]
}

export function prepareConfiguration(role: TargetRoleModel, competencies: CompetencyDto[]): TargetRoleModel {
  const draft: TargetRoleModel = structuredClone(role)
  const levels = configurationLevels(draft)
  const mappings = { ...draft.levelCompetencies }
  for (const level of levels) {
    const seen = new Set<string>()
    mappings[level] = (mappings[level] ?? []).flatMap(id => {
      const comp = competencies.find(item => item.id === id || item.code === id)
      const key = comp?.id ?? id
      if (seen.has(key)) return []
      seen.add(key)
      return [key]
    })
  }
  // Preserve the existing legacy first-Level mapping without inferring membership from Skills.
  if (levels[0] && !Object.values(mappings).some(ids => ids.length) && draft.competencyIds.length) {
    mappings[levels[0]] = [...draft.competencyIds]
  }
  return { ...draft, levelCompetencies: mappings, competencyIds: [...new Set(Object.values(mappings).flat())] }
}

export function competencyMatches(comp: CompetencyDto, id: string) {
  return comp.id === id || comp.code === id
}

export function skillBelongsToCompetency(skill: { id: string; code?: string }, comp: CompetencyDto) {
  return (comp.skillIds ?? []).some(id => id === skill.id || id === skill.code) ||
    (comp.memberSkills ?? []).some(item => item.id === skill.id || Boolean(skill.code && item.code === skill.code))
}

export function targetMatches(target: SkillTargetConfig, skill: { id: string; code?: string }) {
  return target.skillId === skill.id || Boolean(skill.code && target.skillCode === skill.code)
}

export function changeCompetency(
  role: TargetRoleModel, competencies: CompetencyDto[], compId: string, levels: string[], add: boolean,
): TargetRoleModel {
  const comp = competencies.find(item => competencyMatches(item, compId))
  const aliases = new Set([compId, comp?.id, comp?.code].filter(Boolean))
  const mappings = { ...role.levelCompetencies }
  for (const level of levels) {
    const ids = mappings[level] ?? []
    mappings[level] = add
      ? ids.some(id => aliases.has(id)) ? ids : [...ids, comp?.id ?? compId]
      : ids.filter(id => !aliases.has(id))
  }
  const firstLevel = configurationLevels(role)[0]
  const targets = add || !comp ? role.skillTargets : role.skillTargets.filter(target => {
    const level = target.level || firstLevel
    const skill = { id: target.skillId, code: target.skillCode }
    if (!levels.includes(level) || !skillBelongsToCompetency(skill, comp)) return true
    // A shared Skill remains while another explicitly assigned Competency covers it.
    return competencies.some(other => (mappings[level] ?? []).some(id => competencyMatches(other, id)) &&
      skillBelongsToCompetency(skill, other))
  })
  return { ...role, levelCompetencies: mappings, competencyIds: [...new Set(Object.values(mappings).flat())], skillTargets: targets, updatedAt: new Date().toISOString() }
}

export interface ConfigurationNode {
  id: string
  kind: 'role' | 'level' | 'competency' | 'skill' | 'prerequisite'
  name: string
  code?: string
  meta: string
  level?: string
  competencyId?: string
  skillId?: string
  knowledge?: string[]
  requiredBy?: string[]
}
export interface ConfigurationEdge { from: string; to: string; prerequisite?: boolean }
export interface ConfigurationGraph { nodes: ConfigurationNode[]; edges: ConfigurationEdge[]; unclassified: boolean; cycle: boolean }

/** Read-only projection. Exact Skill IDs keep catalog versions separate; knowledge pairs are not ranked/inherited. */
export function buildConfigurationGraph(
  role: TargetRoleModel, competencies: CompetencyDto[], relations: PrerequisiteEdgeDto[],
): ConfigurationGraph {
  const levels = configurationLevels(role)
  const nodes: ConfigurationNode[] = [{ id: 'role', kind: 'role', name: role.title, code: role.code, meta: `${role.code} · v${role.version}` }]
  const edges: ConfigurationEdge[] = []
  let unclassified = false, cycle = false
  const active = relations.filter(edge => edge.status.toUpperCase() === 'ACTIVE')
  const outgoing = new Map<string, PrerequisiteEdgeDto[]>()
  for (const edge of active) outgoing.set(edge.sourceSkillId, [...(outgoing.get(edge.sourceSkillId) ?? []), edge])
  levels.forEach(level => {
    const levelId = configurationKey('level', level)
    const compIds = role.levelCompetencies?.[level] ?? []
    const targets = role.skillTargets.filter(target => (target.level || levels[0]) === level)
    nodes.push({ id: levelId, kind: 'level', name: level, meta: `${compIds.length} · ${targets.length}`, level })
    edges.push({ from: 'role', to: levelId })
    const direct = new Map<string, string>()
    const placed = new Set<SkillTargetConfig>()
    const addTarget = (target: SkillTargetConfig, parent: string, competencyId?: string) => {
      const id = configurationKey('skill', level, target.skillId)
      edges.push({ from: parent, to: id })
      if (placed.has(target)) return
      placed.add(target)
      for (const knowledge of target.requiredKnowledgeLevels ?? []) direct.set(configurationKey(target.skillId, knowledge.toUpperCase()), id)
      nodes.push({ id, kind: 'skill', name: target.skillName || target.skillCode || target.skillId, code: target.skillCode, meta: target.skillCode, knowledge: target.requiredKnowledgeLevels, level, competencyId, skillId: target.skillId })
    }
    for (const compId of compIds) {
      const comp = competencies.find(item => competencyMatches(item, compId))
      const id = configurationKey('competency', level, compId)
      nodes.push({ id, kind: 'competency', name: comp?.name ?? compId, code: comp?.code, meta: comp?.code ?? compId, level, competencyId: compId })
      edges.push({ from: levelId, to: id })
      for (const target of targets) {
        if (comp && skillBelongsToCompetency({ id: target.skillId, code: target.skillCode }, comp)) addTarget(target, id, compId)
      }
    }
    // Existing targets without a resolvable membership remain visible/editable; never auto-assign a Competency.
    targets.filter(target => !placed.has(target)).forEach(target => addTarget(target, levelId))
    const derived = new Map<string, ConfigurationNode>()
    const visited = new Set<string>()
    const walk = (skillId: string, knowledge: string, from: string, path: Set<string>) => {
      const pair = configurationKey(skillId, knowledge)
      if (visited.has(pair)) return
      const nextPath = new Set(path).add(pair)
      for (const relation of outgoing.get(skillId) ?? []) {
        const dependent = relation.dependentKnowledgeLevel?.toUpperCase()
        const required = relation.prerequisiteKnowledgeLevel?.toUpperCase()
        if (dependent && dependent !== knowledge) continue
        if (!dependent || !required) unclassified = true
        const targetKnowledge = dependent && required ? required : ''
        const targetPair = configurationKey(relation.targetSkillId, targetKnowledge)
        if (nextPath.has(targetPair)) { cycle = true; continue }
        const directId = direct.get(targetPair)
        const id = directId ?? configurationKey('prerequisite', level, relation.targetSkillId, targetKnowledge)
        if (from === id) continue
        edges.push({ from, to: id, prerequisite: true })
        if (!directId) {
          const existing = derived.get(id)
          const requiredBy = nodes.find(node => node.id === from)?.name ?? skillId
          if (existing) existing.requiredBy = [...new Set([...(existing.requiredBy ?? []), requiredBy])]
          else {
            const node: ConfigurationNode = { id, kind: 'prerequisite', name: relation.targetSkillName || relation.targetSkillCode || relation.targetSkillId, code: relation.targetSkillCode, meta: relation.targetSkillCode ?? relation.targetSkillId, skillId: relation.targetSkillId, knowledge: targetKnowledge ? [targetKnowledge] : [], requiredBy: [requiredBy], level }
            nodes.push(node); derived.set(id, node)
          }
        }
        // A legacy unclassified edge has no knowledge pair to follow safely.
        if (targetKnowledge) walk(relation.targetSkillId, targetKnowledge, id, nextPath)
      }
      visited.add(pair)
    }
    for (const target of targets) for (const knowledge of target.requiredKnowledgeLevels ?? []) {
      walk(target.skillId, knowledge.toUpperCase(), configurationKey('skill', level, target.skillId), new Set())
    }
  })
  const seen = new Set<string>()
  return { nodes, edges: edges.filter(edge => {
    const key = configurationKey(edge.from, edge.to, String(edge.prerequisite ?? false))
    if (seen.has(key)) return false
    seen.add(key); return true
  }), unclassified, cycle }
}
