import type { PrerequisiteEdgeDto, TargetRoleGraphSkillDto } from '../../../shared/api/prerequisiteApi'

type RoleSkill = Pick<TargetRoleGraphSkillDto, 'skillId' | 'skillCode' | 'skillName' | 'requiredKnowledgeLevels'>

export interface PrerequisiteSkill extends RoleSkill {
  requiredBy: string[]
}

/** Display-only expansion. Never changes configured targets or infers knowledge satisfaction. */
export function projectRolePrerequisites(targets: RoleSkill[], relations: PrerequisiteEdgeDto[]) {
  const directIds = new Set(targets.map(target => target.skillId))
  const names = new Map(targets.map(target => [target.skillId, target.skillName || target.skillCode || target.skillId]))
  const outgoing = new Map<string, PrerequisiteEdgeDto[]>()
  for (const relation of relations) {
    if (relation.status.toUpperCase() !== 'ACTIVE') continue
    const group = outgoing.get(relation.sourceSkillId) ?? []
    group.push(relation)
    outgoing.set(relation.sourceSkillId, group)
  }
  const derived = new Map<string, PrerequisiteSkill>()
  const edges = new Map<string, PrerequisiteEdgeDto>()
  const visited = new Set<string>()
  let unclassified = false, cycle = false

  const walk = (skillId: string, knowledge: string, path: Set<string>) => {
    const pair = JSON.stringify([skillId, knowledge])
    if (visited.has(pair)) return
    const nextPath = new Set(path).add(pair)
    for (const relation of outgoing.get(skillId) ?? []) {
      const dependent = relation.dependentKnowledgeLevel?.toUpperCase()
      const required = relation.prerequisiteKnowledgeLevel?.toUpperCase()
      if (dependent && dependent !== knowledge) continue
      if (!dependent || !required) unclassified = true
      const targetKnowledge = dependent && required ? required : ''
      const targetPair = JSON.stringify([relation.targetSkillId, targetKnowledge])
      if (nextPath.has(targetPair) || skillId === relation.targetSkillId) { cycle = true; continue }
      edges.set(JSON.stringify([skillId, relation.targetSkillId, dependent, required]), relation)

      // Reuse the exact Skill ID, even for unclassified relations. The edge retains
      // its own knowledge pair; the direct node retains its configured knowledge.
      if (!directIds.has(relation.targetSkillId)) {
        const node: PrerequisiteSkill = derived.get(relation.targetSkillId) ?? {
          skillId: relation.targetSkillId,
          skillCode: relation.targetSkillCode || relation.targetSkillId,
          skillName: relation.targetSkillName || relation.targetSkillCode || relation.targetSkillId,
          requiredKnowledgeLevels: [],
          requiredBy: [],
        }
        if (targetKnowledge && !node.requiredKnowledgeLevels.includes(targetKnowledge)) node.requiredKnowledgeLevels.push(targetKnowledge)
        const parent = names.get(skillId) || relation.sourceSkillName || relation.sourceSkillCode || skillId
        if (!node.requiredBy.includes(parent)) node.requiredBy.push(parent)
        derived.set(node.skillId, node)
        names.set(node.skillId, node.skillName)
      }
      // A legacy unclassified edge supplies no knowledge pair for further traversal.
      if (targetKnowledge) walk(relation.targetSkillId, targetKnowledge, nextPath)
    }
    visited.add(pair)
  }
  for (const target of targets) {
    const knowledge = target.requiredKnowledgeLevels.length ? target.requiredKnowledgeLevels : ['']
    for (const level of knowledge) walk(target.skillId, level.toUpperCase(), new Set())
  }
  return { derivedSkills: [...derived.values()], relations: [...edges.values()], unclassified, cycle }
}
