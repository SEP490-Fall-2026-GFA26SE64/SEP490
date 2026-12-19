import type { SkillTargetConfig } from '../data/ldManagerMockData'

export function validRequiredKnowledge(levels: string[] | undefined): boolean {
  return (
    levels?.length === 1 &&
    ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'].includes(levels[0].toUpperCase())
  )
}
export function missingRoleLevelRequirements(
  levels: string[] | undefined,
  targets: SkillTargetConfig[]
): string[] {
  return (levels ?? []).filter(
    (level) =>
      !targets.some(
        (target) =>
          target.level === level &&
          !!target.skillId &&
          validRequiredKnowledge(target.requiredKnowledgeLevels)
      )
  )
}
export function missingRoleLevelCompetencies(
  levels: string[] | undefined,
  levelCompetencies: Record<string, string[]> | undefined
): string[] {
  const map = levelCompetencies ?? {}
  return (levels ?? []).filter((level) => {
    const normalized = level.trim().toLowerCase()
    const matchedEntry = Object.entries(map).find(
      ([k]) => k.trim().toLowerCase() === normalized
    )
    const comps = matchedEntry?.[1] ?? []
    return !comps.some((c) => Boolean(c && c.trim()))
  })
}
/** No conversion from historical percentages, no implicit member-level or knowledge-level inheritance. */
export function roleRequirements(targets: SkillTargetConfig[]) {
  return targets.map((target) => {
    if (
      !target.skillId ||
      !target.level ||
      !validRequiredKnowledge(target.requiredKnowledgeLevels)
    )
      throw new Error(
        'Select explicit knowledge levels for every skill and Role level before saving.'
      )
    return {
      skillId: target.skillId,
      skillCode: target.skillCode,
      skillName: target.skillName,
      level: target.level,
      requiredKnowledgeLevels: [
        ...target.requiredKnowledgeLevels!,
      ]
        .map((k) => k.toUpperCase())
        .sort(),
    }
  })
}
