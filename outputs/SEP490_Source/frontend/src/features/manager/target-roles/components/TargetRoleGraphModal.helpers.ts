
export const extractCleanRoleCode = (raw?: string | null): string => {
  if (!raw) return ''
  const trimmed = String(raw).trim()
  return trimmed.split('#')[0].trim() || trimmed
}

export interface RoleGraphConfigInput {
  roleCode: string
  roleTitle: string
  levels: string[]
  levelCompetencies?: Record<string, string[]>
  skillTargets?: Array<{ skillId: string; level?: string; requiredKnowledgeLevels?: string[] }>
  selectedLevel?: string
  searchQuery?: string
}

export interface RoleGraphSummaryResult {
  visibleLevels: string[]
  competencyIds: string[]
  skillIds: string[]
  matchedNodeIds: string[]
}

export function buildAndFilterRoleGraph(input: RoleGraphConfigInput): RoleGraphSummaryResult {
  const filterLevel = input.selectedLevel && input.selectedLevel !== 'ALL' ? input.selectedLevel : null
  const visibleLevels = filterLevel
    ? input.levels.filter((lvl) => lvl.toLowerCase() === filterLevel.toLowerCase())
    : [...input.levels]

  const compSet = new Set<string>()
  for (const lvl of visibleLevels) {
    for (const cid of input.levelCompetencies?.[lvl] || []) {
      compSet.add(cid)
    }
  }

  const visibleLevelSet = new Set(visibleLevels.map((l) => l.toLowerCase()))
  const skillSet = new Set<string>()
  for (const st of input.skillTargets || []) {
    if (!filterLevel || (st.level && visibleLevelSet.has(st.level.toLowerCase()))) {
      skillSet.add(st.skillId)
    }
  }

  const q = (input.searchQuery || '').trim().toLowerCase()
  const matchedNodeIds: string[] = []
  if (q) {
    if (input.roleCode.toLowerCase().includes(q) || input.roleTitle.toLowerCase().includes(q)) {
      matchedNodeIds.push(extractCleanRoleCode(input.roleCode))
    }
    for (const lvl of visibleLevels) {
      if (lvl.toLowerCase().includes(q)) matchedNodeIds.push(lvl)
    }
    for (const cid of compSet) {
      if (cid.toLowerCase().includes(q)) matchedNodeIds.push(cid)
    }
    for (const sid of skillSet) {
      if (sid.toLowerCase().includes(q)) matchedNodeIds.push(sid)
    }
  }

  return {
    visibleLevels,
    competencyIds: Array.from(compSet),
    skillIds: Array.from(skillSet),
    matchedNodeIds,
  }
}

