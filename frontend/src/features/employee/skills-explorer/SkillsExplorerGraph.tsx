import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Award, Briefcase, Circle, GitBranch, Layers, LocateFixed, Minus, Plus, Target } from 'lucide-react'
import { Button } from '../../../shared/components/ui/Button'
import { Text } from '../../../shared/components/typography/Text'
import { Heading } from '../../../shared/components/typography/Heading'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { SkillLevelsStatus } from './SkillLevelsStatus'
import { explorerNodeId, type ExplorerScene, type ExplorerNode, type ExplorerLevelStatus } from './skillsExplorerModel'

interface Point { x: number; y: number }
interface Camera extends Point { zoom: number }
type HighlightGroup = 'achieved' | 'unachieved' | 'pathway'
const icons = { job: Briefcase, role: Target, level: Layers, competency: GitBranch, skill: Award }
const names = { job: ['Job Position', 'Vị trí công việc'], role: ['Role', 'Vị trí'], level: ['Level', 'Cấp độ'], competency: ['Competency', 'Năng lực'], skill: ['Skill', 'Kỹ năng'] }
function motionOrigin(node: ExplorerNode, scene: ExplorerScene, positions: Map<string, Point>, visited = new Set<string>()): Point {
  const previous = positions.get(node.key)
  if (previous) return previous
  if (visited.has(node.key)) return node
  visited.add(node.key)
  const parentEdge = scene.edges.find(edge => !edge.prerequisite && edge.to === node.key)
  const parent = parentEdge ? scene.nodes.find(candidate => candidate.key === parentEdge.from) : undefined
  return parent ? motionOrigin(parent, scene, positions, visited) : node
}
function initialCamera(scene: ExplorerScene, width: number, height: number): Camera {
  const zoom = Math.max(.65, Math.min(1, (width - 32) / scene.width, (height - 48) / scene.height))
  return { zoom, x: Math.max(16, (width - scene.width * zoom) / 2), y: Math.min(24, (height - scene.height * zoom) / 2) }
}
function arrangeScene(source: ExplorerScene, heights: Map<string, number>): ExplorerScene {
  const nodes = source.nodes.map(node => ({ ...node }))
  const columns = [...new Set(nodes.map(node => node.x))].map(x => nodes.filter(node => node.x === x).sort((a, b) => a.y - b.y))
  const size = (node: ExplorerNode) => heights.get(node.key) ?? (node.type === 'skill' ? 190 : 120)
  const totals = columns.map(column => column.reduce((sum, node) => sum + size(node) + 28, 0))
  const height = Math.max(480, ...totals.map(total => total + 80))
  const hierarchy = source.edges.some(edge => !edge.prerequisite)
  columns.forEach((column, index) => {
    const gap = hierarchy ? Math.max(28, (height - 80 - totals[index] + column.length * 28) / (column.length + 1)) : 28
    let y = 40 + (hierarchy ? gap : 0)
    column.forEach(node => { node.y = y; y += size(node) + gap })
  })
  return { ...source, nodes, height }
}

function useNodeMotion(scene: ExplorerScene) {
  const previous = useRef(new Map<string, Point>())
  const [positions, setPositions] = useState(new Map<string, Point>())
  useEffect(() => {
    let frame = 0
    const before = previous.current, start = performance.now()
    const duration = before.size && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 0
    const origins = new Map(scene.nodes.map(node => [node.key, motionOrigin(node, scene, before)]))
    function tick(now: number) {
      const progress = duration ? Math.min(1, (now - start) / duration) : 1, eased = 1 - Math.pow(1 - progress, 3)
      const next = new Map(scene.nodes.map(node => {
        const origin = origins.get(node.key)!
        return [node.key, { x: origin.x + (node.x - origin.x) * eased, y: origin.y + (node.y - origin.y) * eased }] as const
      }))
      previous.current = next; setPositions(next)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [scene])
  return new Map(scene.nodes.map(node => [node.key, motionOrigin(node, scene, positions)]))
}

export function SkillsExplorerGraph({ scene: sourceScene, states, inPathway, onActivate, disabled = false }: {
  scene: ExplorerScene; states: Map<string, ExplorerLevelStatus[]>; inPathway: Set<string>
  onActivate: (node: ExplorerNode) => void; disabled?: boolean
}) {
  const { language } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
  const stage = useRef<HTMLDivElement>(null), nodeRefs = useRef(new Map<string, HTMLButtonElement>())
  const [nodeHeights, setNodeHeights] = useState(new Map<string, number>())
  const scene = useMemo(() => arrangeScene(sourceScene, nodeHeights), [sourceScene, nodeHeights])
  const [bounds, setBounds] = useState({ width: 900, height: 680 })
  const [camera, setCamera] = useState<Camera>({ x: 16, y: 24, zoom: 1 })
  const [dragging, setDragging] = useState(false), drag = useRef<{ x: number; y: number; camera: Camera } | null>(null)
  const cameraRef = useRef(camera)
  const [highlight, setHighlight] = useState<{ node?: string; group?: HighlightGroup } | null>(null)
  const [tip, setTip] = useState<ExplorerNode | null>(null), tipRef = useRef<HTMLDivElement>(null)
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null), tipPoint = useRef<Point>({ x: 0, y: 0 })
  const tooltipId = useId(), markerId = useId().replace(/:/g, '')
  const positions = useNodeMotion(scene)
  const nodes = new Map(scene.nodes.map(node => [node.key, node]))
  useLayoutEffect(() => { cameraRef.current = camera }, [camera])
  useLayoutEffect(() => {
    const measure = () => setNodeHeights(previous => {
      const next = new Map(previous); let changed = false
      nodeRefs.current.forEach((element, key) => { const height = Math.ceil(element.offsetHeight); if (height !== next.get(key)) { next.set(key, height); changed = true } })
      return changed ? next : previous
    })
    const observer = new ResizeObserver(measure)
    nodeRefs.current.forEach(element => observer.observe(element)); measure()
    return () => observer.disconnect()
  }, [sourceScene])
  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    const measure = () => setBounds({ width: element.clientWidth, height: element.clientHeight })
    const observer = new ResizeObserver(measure); observer.observe(element); measure()
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const frame = requestAnimationFrame(() => setCamera(initialCamera(scene, bounds.width, bounds.height)))
    return () => cancelAnimationFrame(frame)
  }, [scene, bounds])
  useEffect(() => {
    const element = stage.current
    if (!element || disabled) return
    function wheel(event: WheelEvent) {
      const previous = cameraRef.current
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        const rect = element!.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top
        const next = Math.max(.65, Math.min(1.5, previous.zoom + (event.deltaY > 0 ? -.06 : .06))), ratio = next / previous.zoom
        setCamera({ zoom: next, x: x - (x - previous.x) * ratio, y: y - (y - previous.y) * ratio })
      } else if (scene.height * previous.zoom > bounds.height) {
        const y = Math.max(bounds.height - scene.height * previous.zoom - 16, Math.min(24, previous.y - event.deltaY))
        if (y !== previous.y) { event.preventDefault(); setCamera({ ...previous, y }) }
      }
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => element.removeEventListener('wheel', wheel)
  }, [scene, bounds, disabled])
  useEffect(() => () => { if (tipTimer.current) clearTimeout(tipTimer.current) }, [])
  useEffect(() => {
    const clear = () => { if (tipTimer.current) clearTimeout(tipTimer.current); setTip(null); setHighlight(null) }
    window.addEventListener('scroll', clear, true)
    return () => window.removeEventListener('scroll', clear, true)
  }, [])
  function hideTip() { if (tipTimer.current) clearTimeout(tipTimer.current); setTip(null) }
  function placeTip() {
    const element = tipRef.current
    if (!element) return
    const rect = element.getBoundingClientRect(), point = tipPoint.current
    const x = point.x + 18 + rect.width > window.innerWidth - 12 ? point.x - rect.width - 16 : point.x + 18
    const y = point.y + 18 + rect.height > window.innerHeight - 12 ? point.y - rect.height - 16 : point.y + 18
    element.style.left = Math.max(12, x) + 'px'; element.style.top = Math.max(12, y) + 'px'
  }
  useLayoutEffect(() => { placeTip() }, [tip])
  function hover(node: ExplorerNode, x: number, y: number, keyboard = false) {
    hideTip(); setHighlight({ node: node.key }); tipPoint.current = { x, y }
    tipTimer.current = setTimeout(() => {
      if (keyboard) { const rect = nodeRefs.current.get(node.key)?.getBoundingClientRect(); if (rect) tipPoint.current = { x: rect.right, y: rect.top + 16 } }
      setTip(node)
    }, 320)
  }
  const connected = new Set<string>()
  if (!disabled && highlight) {
    if (highlight.node) {
      connected.add(highlight.node)
      scene.edges.forEach(edge => {
        if (edge.from === highlight.node) connected.add(edge.to)
        if (edge.to === highlight.node) connected.add(edge.from)
      })
    } else {
      for (const node of scene.nodes.filter(node => node.type === 'skill')) {
        const levels = states.get(node.id) ?? [], achieved = levels.some(level => level.achieved)
        if (highlight.group === 'achieved' && achieved || highlight.group === 'unachieved' && levels.every(level => level.known) && !achieved ||
          highlight.group === 'pathway' && inPathway.has(node.id)) connected.add(node.key)
      }
    }
    let changed = true
    while (changed) {
      changed = false
      scene.edges.forEach(edge => { if (!edge.prerequisite && connected.has(edge.to) && !connected.has(edge.from)) { connected.add(edge.from); changed = true } })
    }
  }
  const emphasized = !disabled && Boolean(highlight)
  function focusNode(key: string) {
    const node = nodes.get(key)
    if (!node) return
    nodeRefs.current.get(key)?.focus({ preventScroll: true })
    const point = positions.get(key) ?? node
    setCamera(previous => {
      let { x, y } = previous
      const left = point.x * previous.zoom + x, right = left + node.width * previous.zoom
      const top = point.y * previous.zoom + y, bottom = top + (nodeHeights.get(key) ?? 150) * previous.zoom
      if (left < 16) x += 16 - left; else if (right > bounds.width - 16) x -= right - bounds.width + 16
      if (top < 16) y += 16 - top; else if (bottom > bounds.height - 28) y -= bottom - bounds.height + 28
      return { ...previous, x, y }
    })
  }
  function keyNavigate(event: React.KeyboardEvent, node: ExplorerNode) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape'].includes(event.key)) return
    event.preventDefault()
    if (event.key === 'Escape') { hideTip(); setHighlight(null); return }
    const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key), positive = ['ArrowRight', 'ArrowDown'].includes(event.key)
    const nearest = event.key === 'Home' ? scene.nodes[0] : event.key === 'End' ? scene.nodes.at(-1) : scene.nodes
      .filter(candidate => candidate.key !== node.key && (horizontal ? candidate.x - node.x : candidate.y - node.y) * (positive ? 1 : -1) > 10)
      .sort((a, b) => {
        const distance = (n: ExplorerNode) => Math.abs(horizontal ? n.x - node.x : n.y - node.y) + 2 * Math.abs(horizontal ? n.y - node.y : n.x - node.x)
        return distance(a) - distance(b)
      })[0]
    if (nearest) focusNode(nearest.key)
  }
  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || (event.target as HTMLElement).closest('button')) return
    hideTip(); setHighlight(null); setDragging(true)
    drag.current = { x: event.clientX, y: event.clientY, camera }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function zoom(delta: number) {
    hideTip()
    setCamera(previous => {
      const next = Math.max(.65, Math.min(1.5, previous.zoom + delta)), ratio = next / previous.zoom
      return { zoom: next, x: bounds.width / 2 - (bounds.width / 2 - previous.x) * ratio, y: bounds.height / 2 - (bounds.height / 2 - previous.y) * ratio }
    })
  }
  return <div className="skills-explorer-graph">
    <div className="explorer-camera-tools" role="group" aria-label={copy('Graph view controls', 'Điều khiển sơ đồ')}>
      <Button variant="ghost" size="icon" disabled={disabled} aria-label={copy('Zoom out', 'Thu nhỏ')} onClick={() => zoom(-.1)}><Minus size={16} /></Button>
      <Text as="span" variant="caption" className="w-10 text-center tabular-nums">{Math.round(camera.zoom * 100)}%</Text>
      <Button variant="ghost" size="icon" disabled={disabled} aria-label={copy('Zoom in', 'Phóng to')} onClick={() => zoom(.1)}><Plus size={16} /></Button>
      <Button variant="ghost" size="icon" disabled={disabled} aria-label={copy('Reset view', 'Đặt lại khung nhìn')} onClick={() => { hideTip(); setCamera(initialCamera(scene, bounds.width, bounds.height)) }}><LocateFixed size={16} /></Button>
    </div>
    <div ref={stage} className="explorer-viewport" role="group" aria-label={copy('Drag to pan, scroll to explore, hover or focus for details', 'Kéo để di chuyển, cuộn để khám phá, di chuột hoặc focus để xem nhanh')} data-dragging={dragging} onPointerDown={pointerDown}
      onPointerMove={event => { if (drag.current) setCamera({ ...drag.current.camera, x: drag.current.camera.x + event.clientX - drag.current.x, y: drag.current.camera.y + event.clientY - drag.current.y }) }}
      onPointerUp={() => { drag.current = null; setDragging(false) }} onPointerCancel={() => { drag.current = null; setDragging(false) }}>
      <div className="explorer-world" data-moving={dragging} style={{ width: scene.width, height: scene.height, transform: 'translate(' + camera.x + 'px,' + camera.y + 'px) scale(' + camera.zoom + ')' }}>
        <svg className="explorer-edges" width={scene.width} height={scene.height} aria-hidden="true">
          <defs><marker id={markerId} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" /></marker></defs>
          {scene.edges.map((edge, index) => {
            const from = nodes.get(edge.from)!, to = nodes.get(edge.to)!, a = positions.get(from.key) ?? from, b = positions.get(to.key) ?? to
            const fromHeight = nodeHeights.get(from.key) ?? 120, toHeight = nodeHeights.get(to.key) ?? 120
            const x1 = edge.prerequisite ? a.x : a.x + from.width, x2 = b.x, y1 = a.y + fromHeight / 2, y2 = b.y + toHeight / 2
            const mid = edge.prerequisite ? Math.min(x1, x2) - 35 - index % 3 * 12 : (x1 + x2) / 2
            return <path key={edge.key} className={edge.prerequisite ? 'prerequisite' : ''} data-muted={emphasized && !(connected.has(edge.from) && connected.has(edge.to))} data-highlight={emphasized && connected.has(edge.from) && connected.has(edge.to)}
              markerEnd={edge.prerequisite ? 'url(#' + markerId + ')' : undefined} d={'M ' + x1 + ' ' + y1 + ' C ' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2} />
          })}
        </svg>
        {scene.nodes.map(node => {
          const Icon = icons[node.type], levels = states.get(node.id) ?? [], achieved = node.type === 'skill' && levels.some(level => level.achieved)
          const point = positions.get(node.key) ?? node
          return <Button key={node.key} ref={element => { if (element) nodeRefs.current.set(node.key, element); else nodeRefs.current.delete(node.key) }}
            id={node.type === 'skill' ? explorerNodeId(node.id) : undefined} variant="outline" disabled={disabled}
            className="explorer-node" data-type={node.type} data-achieved={achieved} data-highlight={emphasized && connected.has(node.key)} data-muted={emphasized && !connected.has(node.key)}
            style={{ width: node.width, transform: 'translate(' + point.x + 'px,' + point.y + 'px)' }}
            aria-label={node.name + ' · ' + names[node.type][vi ? 1 : 0]} aria-haspopup={node.type === 'skill' ? 'dialog' : undefined}
            aria-describedby={!disabled && tip?.key === node.key ? tooltipId : undefined}
            onPointerEnter={event => { if (event.pointerType !== 'touch') hover(node, event.clientX, event.clientY) }}
            onPointerMove={event => { tipPoint.current = { x: event.clientX, y: event.clientY }; placeTip() }}
            onPointerLeave={() => { hideTip(); setHighlight(null) }}
            onFocus={event => { const rect = event.currentTarget.getBoundingClientRect(); focusNode(node.key); hover(node, rect.right, rect.top + 16, true) }}
            onBlur={() => { hideTip(); setHighlight(null) }} onKeyDown={event => keyNavigate(event, node)}
            onClick={() => { hideTip(); setHighlight(null); onActivate(node) }}>
            <span className="explorer-node-content"><span className="explorer-node-kind"><Icon size={15} aria-hidden="true" /><Text as="span" variant="caption">{names[node.type][vi ? 1 : 0]}</Text></span>
              <Heading level={3} size="card" className="break-words">{node.name}</Heading>
              {node.type === 'skill' && <SkillLevelsStatus compact states={levels} />}
              {node.type === 'skill' && inPathway.has(node.id) && <Text as="span" variant="caption" className="explorer-pathway-label">{copy('In your current pathway', 'Có trong lộ trình hiện tại')}</Text>}
            </span>
          </Button>
        })}
      </div>
      {!scene.nodes.length && <div className="explorer-empty"><Text>{copy('No matching catalog items.', 'Không có mục catalog phù hợp.')}</Text></div>}
    </div>
    <div className="explorer-legend" aria-label={copy('Hover or focus a status to highlight matching skills', 'Di chuột hoặc focus trạng thái để làm nổi kỹ năng phù hợp')}>
      {(['achieved', 'unachieved', 'pathway'] as const).map(group => <Button key={group} variant="ghost" size="sm" disabled={disabled}
        onPointerEnter={() => { hideTip(); setHighlight({ group }) }} onPointerLeave={() => setHighlight(null)}
        onFocus={() => { hideTip(); setHighlight({ group }) }} onBlur={() => setHighlight(null)}>
        <Circle size={10} className={group === 'achieved' ? 'fill-success text-success' : group === 'pathway' ? 'fill-primary text-primary' : 'text-muted-foreground'} aria-hidden="true" />
        {group === 'achieved' ? copy('Official achievement', 'Có thành tựu chính thức') : group === 'unachieved' ? copy('Not achieved', 'Chưa đạt chính thức') : copy('In Pathway', 'Trong Pathway')}
      </Button>)}
      <Text as="span" variant="caption" className="ml-auto">{scene.nodes.filter(node => node.type === 'skill').length} Skills</Text>
      {scene.edges.some(edge => edge.prerequisite) && <Text as="span" variant="caption">{copy('Dashed arrow: prerequisite → dependent', 'Mũi tên nét đứt: tiên quyết → kỹ năng phụ thuộc')}</Text>}
    </div>
    {!disabled && tip && createPortal(<div id={tooltipId} ref={tipRef} role="tooltip" className="explorer-tooltip">
      <Text variant="eyebrow">{names[tip.type][vi ? 1 : 0]}</Text><Heading level={3} size="card">{tip.name}</Heading>
      {tip.description && <Text variant="body-sm" className="line-clamp-3">{tip.description}</Text>}
      {tip.type === 'skill' ? <SkillLevelsStatus states={states.get(tip.id) ?? []} /> : <Text variant="caption">{copy('Click to explore this branch.', 'Bấm để khám phá nhánh này.')}</Text>}
    </div>, document.body)}
  </div>
}
