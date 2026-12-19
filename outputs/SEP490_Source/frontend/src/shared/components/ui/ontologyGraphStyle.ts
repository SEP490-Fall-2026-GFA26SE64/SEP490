import type { Edge, Node } from 'vis-network'

export type OntologyNodeType = 'jobPosition' | 'targetRole' | 'level' | 'competency' | 'skill' | 'module'

export function graphToken(name: string, alpha = 1): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
  return `hsl(${value} / ${alpha})`
}

export function ontologyNodeStyle(type: OntologyNodeType, code: string, name: string, compact = false): Omit<Node, 'id'> {
  const palette: Record<
    OntologyNodeType,
    { bg: string; border: string; highlightBg: string; highlightBorder: string; hoverBg: string }
  > = {
    jobPosition: {
      bg: graphToken('secondary'),
      border: graphToken('primary'),
      highlightBg: graphToken('secondary-hover'),
      highlightBorder: graphToken('primary-hover'),
      hoverBg: graphToken('secondary-hover'),
    },
    targetRole: {
      bg: graphToken('secondary'),
      border: graphToken('primary'),
      highlightBg: graphToken('secondary-hover'),
      highlightBorder: graphToken('primary-hover'),
      hoverBg: graphToken('secondary-hover'),
    },
    level: {
      bg: 'hsl(239 84% 97%)',
      border: 'hsl(239 84% 62%)',
      highlightBg: 'hsl(239 84% 93%)',
      highlightBorder: 'hsl(239 84% 52%)',
      hoverBg: 'hsl(239 84% 95%)',
    },
    competency: {
      bg: 'hsl(263 85% 97%)',
      border: 'hsl(263 70% 56%)',
      highlightBg: 'hsl(263 85% 93%)',
      highlightBorder: 'hsl(263 70% 46%)',
      hoverBg: 'hsl(263 85% 95%)',
    },
    skill: {
      bg: 'hsl(142 76% 96%)',
      border: graphToken('success'),
      highlightBg: 'hsl(142 76% 91%)',
      highlightBorder: 'hsl(142 72% 28%)',
      hoverBg: 'hsl(142 76% 94%)',
    },
    module: {
      bg: 'hsl(189 92% 96%)',
      border: 'hsl(191 91% 37%)',
      highlightBg: 'hsl(189 92% 91%)',
      highlightBorder: 'hsl(191 91% 30%)',
      hoverBg: 'hsl(189 92% 93%)',
    },
  }

  const theme = palette[type]
  return {
    shape: 'box',
    shapeProperties: { borderRadius: type === 'skill' ? 16 : 10 },
    label: compact || code === name ? code : `${code}\n${name}`,
    margin: compact ? { top: 7, right: 11, bottom: 7, left: 11 } : { top: 11, right: 16, bottom: 11, left: 16 },
    widthConstraint: { maximum: compact ? 135 : 220 },
    color: {
      background: theme.bg,
      border: theme.border,
      highlight: { background: theme.highlightBg, border: theme.highlightBorder },
      hover: { background: theme.hoverBg, border: theme.highlightBorder },
    },
    font: { color: graphToken('foreground'), size: compact ? 10 : 13, face: 'IBM Plex Sans', multi: false },
    borderWidth: type === 'targetRole' || type === 'jobPosition' ? 2 : 1.75,
  }
}

export function ontologyEdgeStyle(type: string): Edge {
  const prerequisite = type === 'HAS_SKILL_PREREQUISITE'
  return {
    arrows: { to: { enabled: true, scaleFactor: prerequisite ? 0.7 : 0.5 } },
    color: { color: graphToken(prerequisite ? 'destructive' : 'muted-foreground', 0.65),
      highlight: graphToken('primary'), hover: graphToken('primary') },
    font: { color: graphToken('muted-foreground'), size: 10, strokeWidth: 0 },
    width: prerequisite ? 2 : 1.2,
    dashes: prerequisite || type === 'REQUIRES_SKILL',
    smooth: { enabled: true, type: 'continuous', roundness: 0.15 },
  }
}
