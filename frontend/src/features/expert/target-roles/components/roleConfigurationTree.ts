import type { ConfigurationEdge, ConfigurationNode } from './roleConfigurationModel'

const column = 230
const levelColumn = 162
const levelGap = 48
const tier = { role: 0, level: 104, competency: 216, skill: 332, prerequisite: 452 }

export interface TreePosition { x: number; y: number }

/** Place a shared Skill under its first parent while keeping every membership edge visible. */
export function layoutConfigurationTree(nodes: ConfigurationNode[], edges: ConfigurationEdge[]) {
  const byId = new Map(nodes.map(node => [node.id, node]))
  const children = new Map<string, ConfigurationNode[]>()
  const hasPositionParent = new Set<string>()
  const positions = new Map<string, TreePosition>()
  for (const edge of edges) {
    const child = byId.get(edge.to)
    if (edge.prerequisite || !child || hasPositionParent.has(child.id)) continue
    hasPositionParent.add(child.id)
    const siblings = children.get(edge.from) ?? []
    siblings.push(child)
    children.set(edge.from, siblings)
  }

  const prerequisites = new Map<string | undefined, ConfigurationNode[]>()
  for (const node of nodes) {
    if (node.kind !== 'prerequisite') continue
    const group = prerequisites.get(node.level) ?? []
    group.push(node)
    prerequisites.set(node.level, group)
  }

  let cursor = 0
  function place(node: ConfigurationNode) {
    const start = cursor
    const descendants = children.get(node.id) ?? []
    if (descendants.length) {
      for (const child of descendants) place(child)
    } else {
      cursor += node.kind === 'level' ? levelColumn : column
    }
    positions.set(node.id, { x: (start + cursor) / 2, y: tier[node.kind] })
  }

  const levels = nodes.filter(node => node.kind === 'level')
  for (const level of levels) {
    const start = cursor
    place(level)
    const columns = Math.max(1, Math.round((cursor - start) / column))
    const group = prerequisites.get(level.level) ?? []
    for (let index = 0; index < group.length; index++) {
      const row = Math.floor(index / columns)
      const itemsInRow = Math.min(columns, group.length - row * columns)
      positions.set(group[index].id, {
        x: (start + cursor) / 2 + (index % columns - (itemsInRow - 1) / 2) * column,
        y: tier.prerequisite + row * 100,
      })
    }
    cursor += levelGap
  }
  const role = nodes.find(node => node.kind === 'role')
  if (role) positions.set(role.id, { x: levels.length ? (cursor - levelGap) / 2 : 0, y: tier.role })

  return positions
}
