import type { Network } from 'vis-network'
import { extractCleanRoleCode } from '../../../manager/target-roles/components/TargetRoleGraphModal.helpers'
import { formatRequiredKnowledge } from '../../../manager/target-roles/roleKnowledgePresentation'
import type { ConfigurationNode } from './roleConfigurationModel'

export interface RoleGraphNodeLabel {
  id: string
  kind: ConfigurationNode['kind']
  heading: string
  name?: string
  knowledge?: string
  active: boolean
}

export function roleGraphNodeCaption(node: ConfigurationNode, t: (key: string) => string) {
  if (node.kind === 'role') return { heading: extractCleanRoleCode(node.code) || node.name }
  if (node.kind === 'level') return { heading: node.name }
  const code = node.code?.trim()
  return {
    heading: code || node.name,
    name: code && code !== node.name ? node.name : undefined,
    // An unclassified prerequisite stays unclassified even when it belongs to a career Level.
    knowledge: node.kind === 'skill' || node.kind === 'prerequisite' ? formatRequiredKnowledge(node.knowledge, t) : undefined,
  }
}

export interface RoleGraphRelationLabel {
  from: string
  to: string
  text: string
  kind: ConfigurationNode['kind']
}

/** Render text at screen resolution, independently of the transform used to paint the graph. */
export function mountRoleGraphLabels(
  graph: Network,
  layer: HTMLDivElement,
  nodes: RoleGraphNodeLabel[],
  relations: RoleGraphRelationLabel[],
) {
  const content = document.createDocumentFragment()
  const nodeLabels = nodes.map(node => {
    const element = document.createElement('div')
    element.className = 'role-tree-caption'
    element.dataset.kind = node.kind
    element.dataset.active = String(node.active)
    const heading = document.createElement('span')
    heading.className = 'role-tree-caption-heading'
    heading.textContent = node.heading
    element.append(heading)
    if (node.name) {
      const name = document.createElement('span')
      name.className = 'role-tree-caption-name'
      name.textContent = node.name
      element.append(name)
    }
    if (node.knowledge) {
      const knowledge = document.createElement('span')
      knowledge.className = 'role-tree-caption-detail'
      knowledge.textContent = node.knowledge
      element.append(knowledge)
    }
    content.append(element)
    return { ...node, element }
  })
  const relationshipLabels = relations.map(relation => {
    const element = document.createElement('span')
    element.className = 'role-tree-relation'
    element.dataset.kind = relation.kind
    element.textContent = relation.text
    content.append(element)
    return { ...relation, element }
  })
  layer.replaceChildren(content)

  const draw = () => {
    const scale = graph.getScale()
    const { clientWidth, clientHeight } = layer
    const centers = new Map<string, { x: number; y: number }>()
    for (const { id, kind, heading, name, knowledge, element } of nodeLabels) {
      const box = graph.getBoundingBox(id)
      const upper = graph.canvasToDOM({ x: box.left, y: box.top })
      const lower = graph.canvasToDOM({ x: box.right, y: box.bottom })
      const width = Math.round(lower.x) - Math.round(upper.x)
      const height = Math.round(lower.y) - Math.round(upper.y)
      element.hidden = width < 24 || height < 12 ||
        upper.x > clientWidth || lower.x < 0 || upper.y > clientHeight || lower.y < 0
      centers.set(id, { x: (upper.x + lower.x) / 2, y: (upper.y + lower.y) / 2 })
      if (element.hidden) continue
      element.style.left = `${Math.round(upper.x)}px`
      element.style.top = `${Math.round(upper.y)}px`
      element.style.width = `${width}px`
      element.style.height = `${height}px`
      const padding = Math.max(2, Math.round(6 * scale))
      const headingSize = Math.max(7, Math.min(
        Math.max(9, Math.round((kind === 'level' ? 17 : 15) * scale)),
        Math.floor((width - padding * 2) / (Math.max(1, heading.length) * 0.6)),
      ))
      const nameSize = Math.max(8, Math.round(14 * scale))
      const detailSize = Math.max(7, Math.round(13 * scale))
      const minimumLinesHeight = Math.ceil((headingSize + (name ? nameSize : 0) + (knowledge ? detailSize : 0)) * 1.1) + 2
      element.style.fontSize = `${nameSize}px`
      element.style.setProperty('--caption-padding', `${padding}px`)
      element.style.setProperty('--caption-heading-size', `${headingSize}px`)
      element.style.setProperty('--caption-detail-size', `${detailSize}px`)
      element.dataset.compact = String(height < minimumLinesHeight + nameSize + 2)
      element.dataset.showName = String(height >= Math.ceil((headingSize + nameSize) * 1.1) + 1)
      element.dataset.showKnowledge = String(height >= minimumLinesHeight)
    }
    for (const { element, from, to } of relationshipLabels) {
      const start = centers.get(from), end = centers.get(to)
      element.hidden = scale < 0.75 || !start || !end
      if (element.hidden || !start || !end) continue
      element.style.left = `${Math.round((start.x + end.x) / 2)}px`
      element.style.top = `${Math.round((start.y + end.y) / 2)}px`
    }
  }
  graph.on('afterDrawing', draw)
  graph.redraw()
  return () => {
    graph.off('afterDrawing', draw)
    layer.replaceChildren()
  }
}
