import { extractCleanRoleCode } from '../../../manager/target-roles/components/TargetRoleGraphModal.helpers'
import { formatRequiredKnowledge } from '../../../manager/target-roles/roleKnowledgePresentation'
import type { ConfigurationNode } from './roleConfigurationModel'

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

// This canvas parser does not reliably decode entities. Zero-width separators keep
// catalog text literal (including & and <) without letting it become a markup tag.
const canvasText = (text: string) => text.replace(/&/g, '\u200b&').replace(/</g, '<\u200b')

export function roleGraphNodeLabel(node: ConfigurationNode, t: (key: string) => string) {
  const caption = roleGraphNodeCaption(node, t)
  return [
    `<b>${canvasText(caption.heading)}</b>`,
    caption.name ? canvasText(caption.name) : undefined,
    caption.knowledge ? `<code>${canvasText(caption.knowledge)}</code>` : undefined,
  ].filter(Boolean).join('\n')
}
