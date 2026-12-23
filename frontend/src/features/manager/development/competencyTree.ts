import type { KnowledgeLevel } from '../../../shared/api/requirementPathway'
import type { TeamCompetencyReport, TeamSkill } from './developmentApi'

export const UNGROUPED = '__ungrouped__'
const LEVEL_ORDER: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']

export interface TreeSkill { skill: TeamSkill; coverage: number; angle: number; x: number; y: number }
export interface TreeBranch { id: string; name: string; coverage: number; angle: number; x: number; y: number; skills: TreeSkill[] }

export const coverageOf = (holders: number, employees: number) => employees > 0 ? Math.min(1, Math.max(0, holders / employees)) : 0

export function highestLevel(levels: KnowledgeLevel[]): KnowledgeLevel | null {
  return LEVEL_ORDER.reduce<KnowledgeLevel | null>((best, level) => levels.includes(level) ? level : best, null)
}

/** Groups skills by competency (first match wins) and lays them out on two concentric rings. */
export function competencyTree(data: TeamCompetencyReport, ungroupedName: string, center: number, inner: number, outer: number): TreeBranch[] {
  const byId = new Map(data.skills.map(skill => [skill.id, skill]))
  const placed = new Set<string>()
  const groups = data.competencies.map(group => {
    const skills = group.skillIds.filter(id => byId.has(id) && !placed.has(id)).map(id => { placed.add(id); return byId.get(id)! })
    return { id: group.id, name: group.name, skills }
  }).filter(group => group.skills.length)
  const rest = data.skills.filter(skill => !placed.has(skill.id))
  if (rest.length) groups.push({ id: UNGROUPED, name: ungroupedName, skills: rest })
  const total = groups.reduce((sum, group) => sum + group.skills.length, 0)
  // Gap slots between branches keep neighbouring competencies visually apart.
  const slots = total + (groups.length > 1 ? groups.length : 0)
  const step = slots ? 2 * Math.PI / slots : 0
  let cursor = groups.length > 1 ? .5 : 0
  const point = (angle: number, radius: number) => ({ x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) })
  return groups.map(group => {
    const sorted = [...group.skills].sort((a, b) => b.holders - a.holders || a.name.localeCompare(b.name))
    const skills = sorted.map(skill => {
      const angle = -Math.PI / 2 + step * cursor++
      return { skill, coverage: coverageOf(skill.holders, data.employees), angle, ...point(angle, outer) }
    })
    if (groups.length > 1) cursor++
    const angle = skills.length ? (skills[0].angle + skills[skills.length - 1].angle) / 2 : 0
    const coverage = skills.reduce((sum, item) => sum + item.coverage, 0) / Math.max(1, skills.length)
    return { id: group.id, name: group.name, coverage, angle, ...point(angle, groups.length > 1 ? inner : 0), skills }
  })
}

export const MIN_ZOOM = 1, MAX_ZOOM = 4
export type Zoom = { k: number; x: number; y: number }
export const IDENTITY: Zoom = { k: 1, x: 0, y: 0 }
/** Scales by `factor` around the view point (px, py) so the content under it stays in place. */
export function zoomAround(zoom: Zoom, factor: number, px: number, py: number): Zoom {
  const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom.k * factor))
  if (k === MIN_ZOOM) return IDENTITY
  const ratio = k / zoom.k
  return { k, x: px - (px - zoom.x) * ratio, y: py - (py - zoom.y) * ratio }
}
