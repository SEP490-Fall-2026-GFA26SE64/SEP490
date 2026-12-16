import * as React from 'react'
import { DataSet } from 'vis-data'
import { Network, type Node, type Edge } from 'vis-network'
import { Focus, Maximize2, Minus, Plus } from 'lucide-react'
import { Button } from '../../../../shared/components/ui/Button'
import { Combobox } from '../../../../shared/components/ui/Combobox'
import { graphToken, ontologyNodeStyle } from '../../../../shared/components/ui/ontologyGraphStyle'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import { formatRequiredKnowledge } from '../../../manager/target-roles/roleKnowledgePresentation'
import type { ConfigurationEdge, ConfigurationGraph, ConfigurationNode } from './roleConfigurationModel'
import { mountRoleGraphLabels, roleGraphNodeCaption, type RoleGraphNodeLabel, type RoleGraphRelationLabel } from './roleConfigurationLabels'
import { layoutConfigurationTree, type TreePosition } from './roleConfigurationTree'

interface Props {
  graph: ConfigurationGraph
  selection: string
  focus?: string[]
  levels: string[]
  hidden?: boolean
  onSelect: (node: ConfigurationNode, requestFocus?: boolean) => void
}

const focusAnimation = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ? false as const
  : { duration: 320, easingFunction: 'easeInOutCubic' as const }

const ontologyKinds = { role: 'targetRole', level: 'level', competency: 'competency', skill: 'skill' } as const
const mixColor = (color: string, base: string, amount: number) => `color-mix(in oklab, ${color} ${amount}%, ${base})`

// vis-network 10 supports this option at runtime but omits it from EdgeOptions.
type QuickMatchEdge = Edge & { id: string; endPointOffset: { from: number; to: number } }
type QuickMatchNode = Node & { id: string }
interface GraphHint { id: string; topLeft: TreePosition; bottomRight: TreePosition; open: boolean }

function removeMissingItems<T extends { id: string }>(dataset: DataSet<T>, items: T[]) {
  const nextIds = new Set<string | number>(items.map(item => item.id))
  const removed = dataset.getIds().filter(id => !nextIds.has(id))
  if (removed.length) dataset.remove(removed)
}

function fitTree(instance: Network, stage: HTMLDivElement, points: TreePosition[], animate: boolean) {
  if (!points.length) return
  const xs = points.map(point => point.x)
  const ys = points.map(point => point.y)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...ys), bottom = Math.max(...ys)
  const scale = Math.min(1.15, stage.clientWidth / (right - left + 280), stage.clientHeight / (bottom - top + 120))
  if (scale <= 0) return
  instance.moveTo({
    position: { x: (left + right) / 2, y: (top + bottom) / 2 },
    scale,
    animation: animate ? focusAnimation() : false,
  })
}

function branchEdges(edges: ConfigurationEdge[], selections: string[]) {
  const active = new Set<ConfigurationEdge>()
  for (const reverse of [true, false]) {
    const byNode = new Map<string, ConfigurationEdge[]>()
    for (const edge of edges) {
      if (reverse && edge.prerequisite) continue
      const node = reverse ? edge.to : edge.from
      const connected = byNode.get(node)
      if (connected) connected.push(edge)
      else byNode.set(node, [edge])
    }
    const visited = new Set(selections)
    const pending = [...selections]
    for (let index = 0; index < pending.length; index++) {
      for (const edge of byNode.get(pending[index]) ?? []) {
        active.add(edge)
        const id = reverse ? edge.from : edge.to
        if (!visited.has(id)) { visited.add(id); pending.push(id) }
      }
    }
  }
  return active
}

export function RoleConfigurationGraph({ graph, selection, focus, levels, hidden, onSelect }: Props) {
  const { language, t } = useTranslation()
  const vi = language === 'vi'
  const container = React.useRef<HTMLDivElement>(null)
  const labelLayer = React.useRef<HTMLDivElement>(null)
  const network = React.useRef<Network | null>(null)
  const datasets = React.useRef<{ nodes: DataSet<QuickMatchNode, 'id'>; edges: DataSet<QuickMatchEdge, 'id'> } | null>(null)
  const current = React.useRef({ graph, onSelect })
  const appliedView = React.useRef<string | undefined>(undefined)
  const [view, setView] = React.useState<'branch' | 'all'>('branch')
  const [fitRequest, setFitRequest] = React.useState(0)
  const appliedFocus = React.useRef<string[] | undefined>(undefined)
  const [zoom, setZoom] = React.useState(100)
  const [showPrerequisites, setShowPrerequisites] = React.useState(true)
  const [hint, setHint] = React.useState<GraphHint>()
  const hintPanel = React.useRef<HTMLDivElement>(null)
  const visible = React.useMemo(() => graph.nodes.filter(node => {
    if (!showPrerequisites && node.kind === 'prerequisite') return false
    return view === 'all' || node.kind === 'role' || !levels.length ||
      Boolean(node.level && levels.includes(node.level))
  }), [graph.nodes, levels, showPrerequisites, view])
  const viewKey = JSON.stringify([view, view === 'branch' ? levels : [], fitRequest])
  const hintNode = visible.find(node => node.id === hint?.id)
  const label = React.useCallback((kind: ConfigurationNode['kind']) => ({
    role: vi ? 'Vị trí' : 'Role',
    level: vi ? 'Cấp bậc nghề nghiệp' : 'Proficiency Level',
    competency: vi ? 'Năng lực' : 'Competency',
    skill: vi ? 'Kỹ năng yêu cầu' : 'Required Skill',
    prerequisite: vi ? 'Điều kiện tiên quyết' : 'Prerequisite',
  })[kind], [vi])

  React.useLayoutEffect(() => { current.current = { graph, onSelect } }, [graph, onSelect])
  React.useLayoutEffect(() => {
    const stage = container.current, panel = hintPanel.current
    if (!hint || !hint.open || !stage || !panel) return
    const gap = 12, inset = 8
    const right = stage.clientWidth - inset, bottom = stage.clientHeight - inset
    const width = panel.offsetWidth, height = panel.offsetHeight
    const { topLeft, bottomRight } = hint
    const nextToNode = bottomRight.x + gap + width <= right || topLeft.x - gap - width >= inset
    let x = topLeft.x
    let y = bottomRight.y + gap
    if (nextToNode) {
      x = bottomRight.x + gap + width <= right ? bottomRight.x + gap : topLeft.x - gap - width
      y = (topLeft.y + bottomRight.y - height) / 2
    } else if (y + height > bottom) {
      y = topLeft.y - height - gap
    }
    panel.style.translate = `${Math.max(inset, Math.min(x, right - width))}px ${Math.max(inset, Math.min(y, bottom - height))}px`
  }, [hint])

  React.useEffect(() => {
    if (!container.current) return
    const data = { nodes: new DataSet<QuickMatchNode>(), edges: new DataSet<QuickMatchEdge>() }
    const instance = new Network(container.current, data, {
      autoResize: true, physics: false,
      layout: { improvedLayout: false },
      interaction: { dragNodes: false, dragView: true, zoomView: true, hover: true, keyboard: { enabled: true, bindToWindow: false } },
      nodes: { shape: 'box', margin: { top: 10, bottom: 10, left: 11, right: 11 }, widthConstraint: { minimum: 148, maximum: 190 }, shapeProperties: { borderRadius: 10 }, font: { face: 'IBM Plex Sans', size: 14 }, borderWidth: 1.5 },
      edges: { width: 1.5, smooth: { enabled: true, type: 'cubicBezier', forceDirection: 'vertical', roundness: 0.45 } },
    })
    datasets.current = data
    network.current = instance
    let hintTimer: number | undefined
    const dismissHint = () => {
      window.clearTimeout(hintTimer)
      setHint(value => value?.open ? { ...value, open: false } : value)
    }
    const select = (event: { nodes: (string | number)[] }) => {
      dismissHint()
      const node = current.current.graph.nodes.find(item => item.id === event.nodes[0])
      if (node) current.current.onSelect(node, true)
    }
    instance.on('hoverNode', (event: { node: string }) => {
      window.clearTimeout(hintTimer)
      hintTimer = window.setTimeout(() => {
        if (!data.nodes.get(event.node)) return
        const box = instance.getBoundingBox(event.node)
        setHint({
          id: event.node,
          topLeft: instance.canvasToDOM({ x: box.left, y: box.top }),
          bottomRight: instance.canvasToDOM({ x: box.right, y: box.bottom }),
          open: true,
        })
      }, 220)
    })
    instance.on('blurNode', dismissHint)
    instance.on('dragStart', dismissHint)
    instance.on('resize', dismissHint)
    instance.on('click', select)
    instance.on('zoom', () => { dismissHint(); setZoom(Math.round(instance.getScale() * 100)) })
    instance.on('animationFinished', () => setZoom(Math.round(instance.getScale() * 100)))
    return () => {
      window.clearTimeout(hintTimer)
      instance.destroy()
      network.current = null
      datasets.current = null
      appliedView.current = undefined
      appliedFocus.current = undefined
    }
  }, [])

  React.useEffect(() => {
    const instance = network.current
    const data = datasets.current
    if (!instance || !data || !container.current || !labelLayer.current || hidden) return
    const surface = graphToken('card')
    const canvas = graphToken('background')
    const byId = new Map(visible.map(node => [node.id, node]))
    const treeEdges = graph.edges.filter(edge => byId.has(edge.from) && byId.has(edge.to) && (showPrerequisites || !edge.prerequisite))
    const positions = layoutConfigurationTree(visible, treeEdges)
    const levelNodes = new Map(visible.filter(node => node.kind === 'level').map(node => [node.level, node.id]))
    const linkedTargets = new Set(treeEdges.filter(edge => byId.get(edge.from)?.kind === 'level').map(edge => edge.to))
    // Ontology shows direct Level targets separately from Competency membership.
    // These display-only links do not affect the placement parent or the draft.
    const levelTargets = visible.flatMap(node => {
      const levelId = levelNodes.get(node.level)
      return node.kind === 'skill' && levelId && !linkedTargets.has(node.id) ? [{ from: levelId, to: node.id }] : []
    })
    const visibleEdges: ConfigurationEdge[] = [...treeEdges, ...levelTargets]
    const selectedNode = byId.get(selection)
    const selectedIds = selectedNode?.kind === 'level'
      ? visible.filter(node => node.kind === 'level' && node.level && levels.includes(node.level)).map(node => node.id)
      : focus?.[0] === selection ? focus : [selection]
    const highlighted = branchEdges(visibleEdges, selectedIds)
    const branch = new Set([...highlighted].flatMap(edge => [edge.from, edge.to]))
    const selectedSet = new Set(selectedIds)
    const palette = (kind: ConfigurationNode['kind']) => {
      if (kind === 'prerequisite') {
        const border = graphToken('destructive')
        return { background: mixColor(border, surface, 8), border }
      }
      const { color } = ontologyNodeStyle(ontologyKinds[kind], '', '')
      if (typeof color === 'object' && color.border) {
        const background = mixColor(color.border, surface, kind === 'role' ? 10 : 8)
        return { background, border: color.border }
      }
      return { background: surface, border: graphToken('muted-foreground') }
    }
    const colors = new Map((['role', 'level', 'competency', 'skill', 'prerequisite'] as const).map(kind => [kind, palette(kind)]))
    const muted = graphToken('muted-foreground')
    const nodeLabels: RoleGraphNodeLabel[] = []
    const nodes: QuickMatchNode[] = visible.flatMap(node => {
      const point = positions.get(node.id)
      if (!point) return []
      const selected = selectedSet.has(node.id)
      const related = branch.has(node.id)
      const anchor = node.kind === 'role' || (node.kind === 'level' && Boolean(node.level && levels.includes(node.level)))
      const color = colors.get(node.kind)!
      const caption = roleGraphNodeCaption(node, t)
      nodeLabels.push({ id: node.id, kind: node.kind, ...caption, active: selected || anchor })
      return {
        id: node.id, ...point, fixed: true,
        label: [caption.heading, caption.name?.slice(0, 52), caption.knowledge].filter(Boolean).join('\n'),
        widthConstraint: node.kind === 'role' || node.kind === 'level' ? { minimum: 82, maximum: 130 } : undefined,
        borderWidth: selected || anchor ? 2.2 : related ? 1.55 : 1.05, borderWidthSelected: 2.6,
        shapeProperties: { borderDashes: node.kind === 'prerequisite' ? [5, 4] : false, borderRadius: 10 },
        color: {
          background: selected || anchor ? mixColor(color.border, surface, 15)
            : related ? color.background : mixColor(color.border, surface, 5),
          border: selected || anchor ? color.border
            : related ? mixColor(color.border, canvas, 75) : mixColor(color.border, canvas, 42),
          highlight: { background: mixColor(color.border, surface, 13), border: color.border },
          hover: { background: mixColor(color.border, surface, 13), border: color.border },
        },
        chosen: { label: false, node: (values, _id, isSelected, isHovered) => {
          if (isHovered && !isSelected) values.borderWidth = 2.5
        } },
        // The invisible canvas label sizes the card. The HTML caption paints its text.
        font: { color: 'transparent', face: 'IBM Plex Sans', size: node.kind === 'level' ? 17 : 16 },
      }
    })
    const relationLabels: RoleGraphRelationLabel[] = []
    const edges: QuickMatchEdge[] = visibleEdges.filter(edge => positions.has(edge.from) && positions.has(edge.to)).map(edge => {
      const active = highlighted.has(edge)
      const from = byId.get(edge.from)!
      const to = byId.get(edge.to)!
      const directLevelSkill = from.kind === 'level' && to.kind === 'skill'
      const tone = edge.prerequisite ? graphToken('destructive') : directLevelSkill ? muted : colors.get(to.kind)?.border ?? muted
      const color = mixColor(tone, canvas, directLevelSkill ? (active ? 45 : 22) : (active ? 82 : 32))
      const relationship = edge.prerequisite ? (vi ? 'Tiên quyết' : 'Prerequisite')
        : to.kind === 'level' ? (vi ? 'Có Level' : 'Has Level')
        : to.kind === 'competency' ? (vi ? 'Có Competency' : 'Has Competency')
        : directLevelSkill ? (vi ? 'Yêu cầu Skill' : 'Requires Skill') : (vi ? 'Có Skill' : 'Has Skill')
      // Label primary relationships next to the focused item. Secondary target links stay quiet.
      if (active && !directLevelSkill && (selectedSet.has(edge.from) || selectedSet.has(edge.to))) {
        relationLabels.push({ from: from.id, to: to.id, text: relationship, kind: edge.prerequisite ? 'prerequisite' : to.kind })
      }
      return {
        id: JSON.stringify([edge.from, edge.to, !!edge.prerequisite]),
        from: edge.from, to: edge.to,
        dashes: edge.prerequisite ? [6, 5] : directLevelSkill ? [4, 4] : false,
        arrows: { to: { enabled: true, scaleFactor: active ? 0.52 : 0.36 } },
        // The node fill masks the remaining shaft. The offset keeps the arrowhead clear of its border.
        arrowStrikethrough: true,
        endPointOffset: { from: 0, to: active ? 9 : 7 },
        width: directLevelSkill ? (active ? 1.3 : 0.85) : (active ? 2.2 : 1.1),
        hoverWidth: 0.6,
        selectionWidth: 0,
        color: { color, highlight: tone, hover: tone, inherit: false },
        smooth: edge.prerequisite
          ? { enabled: true, type: 'curvedCW', roundness: 0.22 }
          : { enabled: true, type: 'cubicBezier', forceDirection: 'vertical', roundness: 0.55 },
      }
    })
    removeMissingItems(data.edges, edges)
    removeMissingItems(data.nodes, nodes)
    data.nodes.update(nodes)
    data.edges.update(edges)
    const viewChanged = viewKey !== appliedView.current
    const focusChanged = focus && focus !== appliedFocus.current && focus.some(id => positions.has(id))
    if (viewChanged) {
      fitTree(instance, container.current, [...positions.values()], appliedView.current !== undefined)
      appliedView.current = viewKey
    } else if (focusChanged) {
      const focusedLevels = new Set(focus.flatMap(id => byId.get(id)?.level ?? []))
      const frame = visible.filter(node => node.kind === 'role' || !focusedLevels.size || (node.level && focusedLevels.has(node.level)))
      fitTree(instance, container.current, frame.flatMap(node => positions.get(node.id) ?? []), true)
    }
    if (focusChanged) appliedFocus.current = focus
    if (positions.has(selection) && instance.getSelectedNodes()[0] !== selection) instance.selectNodes([selection], false)
    setZoom(Math.round(instance.getScale() * 100))
    return mountRoleGraphLabels(instance, labelLayer.current, nodeLabels, relationLabels)
  }, [graph.edges, visible, selection, focus, levels, showPrerequisites, hidden, t, vi, viewKey])

  const changeZoom = (factor: number) => {
    const instance = network.current
    if (!instance) return
    const scale = Math.max(0.15, Math.min(2, instance.getScale() * factor))
    instance.moveTo({ scale, animation: focusAnimation() }); setZoom(Math.round(scale * 100))
  }
  const fit = (next: 'all' | 'branch') => {
    setView(next)
    setFitRequest(value => value + 1)
  }

  return <section className="role-config-graph" aria-label={vi ? 'Graph cấu hình vị trí' : 'Role configuration graph'}>
    <div className="role-match-graph-toolbar">
      <Combobox size="sm" clearable={false} wrapOptions placement="bottom" className="role-tree-node-picker min-w-0 flex-1" value={selection} aria-label={vi ? 'Tìm và chọn node trên graph' : 'Find and select a graph node'}
        placeholder={vi ? 'Tìm Level, Competency, Skill…' : 'Find Level, Competency, Skill…'}
        searchPlaceholder={vi ? 'Tìm node…' : 'Search nodes…'}
        options={graph.nodes.filter(node => showPrerequisites || node.kind !== 'prerequisite').map(node => ({ value: node.id, label: `${node.name}${node.level && node.kind !== 'level' ? ` · ${node.level}` : ''}`, description: `${label(node.kind)} · ${node.meta}${node.knowledge ? ` · ${formatRequiredKnowledge(node.knowledge, t)}` : ''}` }))}
        onChange={id => {
          const node = graph.nodes.find(item => item.id === id)
          if (node) onSelect(node, true)
        }} />
      <div className="flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" aria-label={vi ? 'Thu nhỏ' : 'Zoom out'} onClick={() => changeZoom(1 / 1.2)}><Minus size={15} /></Button>
        <span className="w-10 text-center text-xs tabular-nums">{zoom}%</span>
        <Button size="sm" variant="ghost" aria-label={vi ? 'Phóng to' : 'Zoom in'} onClick={() => changeZoom(1.2)}><Plus size={15} /></Button>
        <Button size="sm" variant={view === 'all' ? 'secondary' : 'ghost'} title={vi ? 'Xem toàn cây' : 'Show full tree'} aria-label={vi ? 'Xem toàn cây' : 'Show full tree'} aria-pressed={view === 'all'} onClick={() => fit('all')}><Maximize2 size={15} /></Button>
        <Button size="sm" variant={view === 'branch' ? 'secondary' : 'ghost'} title={vi ? 'Xem nhánh đang chọn' : 'Show selected branch'} aria-label={vi ? 'Xem nhánh đang chọn' : 'Show selected branch'} aria-pressed={view === 'branch'} disabled={!levels.length} onClick={() => fit('branch')}><Focus size={15} /></Button>
      </div>
    </div>
    <div className="role-match-canvas relative min-h-0 flex-1">
      <div ref={container} className="absolute inset-0" tabIndex={0} role="group" aria-label={vi ? 'Graph; dùng bộ chọn phía trên để điều hướng bàn phím' : 'Graph; use the selector above for keyboard node navigation'} />
      <div ref={labelLayer} className="role-tree-label-layer" aria-hidden="true" />
      {hintNode && <div ref={hintPanel} aria-hidden="true" className="role-tree-hover" data-open={hint?.open}>
        <span className="role-match-chip" data-kind={hintNode.kind}>{label(hintNode.kind)}</span>
        <p className="mt-1 font-semibold">{hintNode.name}</p>
        {hintNode.kind !== 'level' && <p className="text-muted-foreground">{hintNode.meta}{hintNode.knowledge ? ` · ${formatRequiredKnowledge(hintNode.knowledge, t)}` : ''}</p>}
      </div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card p-3 text-xs text-muted-foreground">
      <div className="flex flex-wrap gap-1.5">
        {(['role', 'level', 'competency', 'skill', 'prerequisite'] as const).map(kind => (
          <span key={kind} className="role-match-chip" data-kind={kind}>
            {label(kind)}
          </span>
        ))}
      </div>
      <button type="button" aria-pressed={showPrerequisites} onClick={() => setShowPrerequisites(value => !value)} className="rounded px-2 py-1 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {showPrerequisites ? (vi ? 'Ẩn prerequisite' : 'Hide prerequisites') : (vi ? 'Hiện prerequisite' : 'Show prerequisites')}
      </button>
    </div>
  </section>
}
