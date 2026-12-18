import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card } from '../../../shared/components/ui/Card'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { dimensions, type Scores, type Dimension } from './riasecApi'
import { interestCopy } from './riasecContent'
import './RiasecScoreRadar.css'

const FULL_TURN = Math.PI * 2
const AXIS_ANGLE = Math.PI / 3
const CHART_WIDTH = 460
const CHART_RADIUS = 118
const CHART_HEIGHT = CHART_RADIUS * 2 + 124
type TooltipTarget = { dimension: Dimension; anchor: HTMLElement | { clientX: number; clientY: number } }

function AnimatedScore({ value, reduced }: { value: number; reduced: boolean }) {
  const count = useMotionValue(reduced ? value : 0)
  const display = useTransform(count, current => Math.round(current))
  useEffect(() => {
    const animation = animate(count, value, { duration: reduced ? 0 : 1.05, ease: 'easeOut' })
    return () => animation.stop()
  }, [count, reduced, value])
  return <motion.span aria-hidden="true">{display}</motion.span>
}

export function RiasecScoreRadar({ scores, comparison }: { scores: Scores; comparison?: { name: string; scores: Scores } }) {
  const { language } = useTranslation(), vi = language === 'vi', id = useId()
  const reduced = Boolean(useReducedMotion())
  const tooltipElement = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const legendButtons = useRef(new Map<Dimension, HTMLButtonElement>())
  const [entrance, setEntrance] = useState(0)
  const [isVisible, setIsVisible] = useState(true)
  const [selected, select] = useState<Dimension | null>(null)
  const [announced, announce] = useState<Dimension | null>(null)
  const [chartHovered, setChartHovered] = useState(false)
  const [hovered, setHovered] = useState<TooltipTarget | null>(null)
  const [focused, setFocused] = useState<TooltipTarget | null>(null)
  const [plotTooltip, setPlotTooltip] = useState<TooltipTarget | null>(null)
  const [pinned, setPinned] = useState<TooltipTarget | null>(null)
  const dwell = useRef<{ dimension: Dimension; clientX: number; clientY: number; timer: ReturnType<typeof setTimeout> } | null>(null)
  const target = isVisible ? hovered ?? (chartHovered ? plotTooltip : focused ?? pinned) : null
  const tooltip = target?.dimension
  const [tooltipPosition, setTooltipPosition] = useState({ left: 8, top: 8 })
  const sweepAngle = useMotionValue(0)

  useEffect(() => () => { if (dwell.current) clearTimeout(dwell.current.timer) }, [])

  useLayoutEffect(() => {
    if (!target || !tooltipElement.current) return
    const position = () => {
      const popup = tooltipElement.current
      if (!popup) return
      const anchor = target.anchor instanceof HTMLElement ? target.anchor.getBoundingClientRect() : null
      const x = anchor ? anchor.left + anchor.width / 2 : (target.anchor as { clientX: number }).clientX
      const y = anchor ? anchor.top : (target.anchor as { clientY: number }).clientY
      setTooltipPosition({
        left: Math.max(8, Math.min(document.documentElement.clientWidth - popup.offsetWidth - 8, x - popup.offsetWidth / 2)),
        top: Math.max(8, y - popup.offsetHeight - 10),
      })
    }
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true) }
  }, [target, comparison, language])

  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    let wasVisible = false
    const measure = () => {
      const visible = element.clientWidth > 0
      setIsVisible(visible)
      if (!visible) {
        if (dwell.current) clearTimeout(dwell.current.timer)
        dwell.current = null
        setPlotTooltip(null); setHovered(null); setFocused(null)
      }
      if (visible) {
        // A hidden chart becoming visible replays presentation without reloading its data.
        if (!wasVisible) setEntrance(value => value + 1)
      }
      wasVisible = visible
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // The SVG, label percentages and pointer projection share one logical coordinate space.
  // Only the stage's CSS size changes with its grid column; geometry never measures itself.
  const width = CHART_WIDTH, height = CHART_HEIGHT, radius = CHART_RADIUS
  const labelWidth = 66, labelGap = 14, cx = width / 2, cy = height / 2
  const point = (angle: number, distance: number) => ({ x: cx + Math.sin(angle) * distance, y: cy - Math.cos(angle) * distance })
  const pair = (p: { x: number; y: number }) => p.x + ',' + p.y
  const polygon = (values: number[]) => values.map((value, index) => pair(point(index * AXIS_ANGLE, radius * value / 40))).join(' ')
  const centerPoints = polygon(dimensions.map(() => 0))
  const selfPoints = polygon(dimensions.map(d => scores[d]))
  const outerPoints = polygon(dimensions.map(() => 40))
  const rayX = useTransform(sweepAngle, angle => cx + Math.sin(angle) * radius * 1.15)
  const rayY = useTransform(sweepAngle, angle => cy - Math.cos(angle) * radius * 1.15)
  const sector = useTransform(sweepAngle, angle => {
    const reach = radius * 1.15, start = point(angle - .3, reach), end = point(angle + .3, reach)
    return 'M ' + cx + ' ' + cy + ' L ' + pair(start) + ' A ' + reach + ' ' + reach + ' 0 0 1 ' + pair(end) + ' Z'
  })
  const describe = (d: Dimension) => interestCopy[d][vi ? 1 : 0] + ': ' + (vi ? 'Bạn' : 'You') + ' ' + scores[d] + '/40'
    + (comparison ? ' · ' + comparison.name + ': ' + comparison.scores[d] + '/40' : '')

  function choose(d: Dimension, spoken = false) {
    select(d)
    sweepAngle.set(dimensions.indexOf(d) * AXIS_ANGLE)
    if (spoken) announce(d)
  }

  function scan(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as Element).closest('.riasec-radar-axis')) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = (event.clientX - bounds.left) * width / bounds.width - cx
    const y = cy - (event.clientY - bounds.top) * height / bounds.height
    setChartHovered(true)
    if (Math.hypot(x, y) < 5) { cancelDwell(); return }
    const angle = (Math.atan2(x, y) + FULL_TURN) % FULL_TURN
    sweepAngle.set(angle)
    const dimension = dimensions[Math.round(angle / AXIS_ANGLE) % dimensions.length]
    select(dimension)
    const previous = dwell.current
    if (previous?.dimension === dimension && Math.hypot(event.clientX - previous.clientX, event.clientY - previous.clientY) < 6) return
    cancelDwell()
    const anchor = { clientX: event.clientX, clientY: event.clientY }
    dwell.current = { dimension, ...anchor, timer: setTimeout(() => setPlotTooltip({ dimension, anchor }), 1000) }
  }

  function cancelDwell() {
    if (dwell.current) clearTimeout(dwell.current.timer)
    dwell.current = null
    setPlotTooltip(null)
  }

  function inspect(dimension: Dimension, anchor: HTMLButtonElement, keyboard = false) {
    cancelDwell()
    setChartHovered(false)
    if (keyboard) setFocused({ dimension, anchor })
    else setHovered({ dimension, anchor })
    choose(dimension, keyboard)
  }

  function leaveChart() {
    cancelDwell()
    setChartHovered(false)
    setHovered(null)
    const restore = focused?.dimension ?? pinned?.dimension
    if (restore) choose(restore)
    else select(null)
  }

  function moveLegend(event: KeyboardEvent<HTMLButtonElement>, d: Dimension) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const index = dimensions.indexOf(d)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? dimensions.length - 1
      : (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : dimensions.length - 1)) % dimensions.length
    legendButtons.current.get(dimensions[next])?.focus()
  }

  function dismiss(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || !tooltip) return
    event.preventDefault()
    event.stopPropagation()
    cancelDwell()
    setHovered(null); setFocused(null); setPinned(null)
  }

  return <div className="riasec-score-radar" data-comparison={comparison?.name ?? ''} onKeyDown={dismiss}>
    <div className="riasec-radar-layout">
    <div className="riasec-radar-body">
      <div className="riasec-radar-series text-caption" aria-live="polite">
        <span><span className="riasec-radar-line" aria-hidden="true" />{vi ? 'Bạn' : 'You'}</span>
        {comparison && <span className="min-w-0 break-words"><span className="riasec-radar-line is-comparison" aria-hidden="true" />{comparison.name}</span>}
        <span className="riasec-radar-scale">{vi ? 'Thang điểm 0–40' : 'Scale 0–40'}</span>
      </div>
      <div ref={stage} className="riasec-radar-stage" style={{ aspectRatio: width + '/' + height }} onPointerMove={scan} onPointerLeave={leaveChart} onPointerCancel={leaveChart}>
        <svg key={entrance} width={width} height={height} viewBox={'0 0 ' + width + ' ' + height} role="img" aria-labelledby={id + '-title'} aria-describedby={id + '-scores'}>
          <title id={id + '-title'}>{vi ? 'Sáu nhóm sở thích RIASEC, thang 0–40.' : 'Six RIASEC interests, scale 0–40.'}</title>
          <desc id={id + '-scores'}>{dimensions.map(describe).join('. ')}</desc>
          <defs>
            <linearGradient id={id + '-fill'} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" className="riasec-radar-fill-start" /><stop offset="1" className="riasec-radar-fill-end" /></linearGradient>
            <radialGradient id={id + '-beam'}><stop offset="0" className="riasec-radar-beam-start" /><stop offset="1" className="riasec-radar-beam-end" /></radialGradient>
            <clipPath id={id + '-clip'}><polygon points={outerPoints} /></clipPath>
          </defs>
          {[10, 20, 30, 40].map((value, index) => <motion.polygon key={value} points={polygon(dimensions.map(() => value))} className="riasec-radar-ring"
            initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .35, delay: reduced ? 0 : index * .045 }} />)}
          {dimensions.map((d, index) => { const p = point(index * AXIS_ANGLE, radius); return <line key={d} x1={cx} y1={cy} x2={p.x} y2={p.y} className="riasec-radar-spoke" /> })}
          <motion.polygon initial={{ points: reduced ? selfPoints : centerPoints }} animate={{ points: selfPoints }} transition={{ duration: reduced ? 0 : 1.05, ease: 'easeOut' }} fill={'url(#' + id + '-fill)'} className="riasec-radar-self" />
          <AnimatePresence>
            {comparison && <motion.g key="comparison" initial={{ opacity: reduced ? 1 : 0, scale: reduced ? 1 : 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: reduced ? 0 : .5, opacity: { duration: reduced ? 0 : .28 } } }}
              style={{ transformOrigin: cx + 'px ' + cy + 'px' }}
              transition={{ duration: reduced ? 0 : 1.5, ease: [.22, 1, .36, 1], opacity: { duration: reduced ? 0 : .28 } }}>
              <motion.polygon initial={false} animate={{ points: polygon(dimensions.map(d => comparison.scores[d])) }}
                transition={{ duration: reduced ? 0 : .5, ease: [.22, 1, .36, 1] }}
                className="riasec-radar-comparison" data-testid="riasec-position-layer" />
            </motion.g>}
          </AnimatePresence>
          {selected && <g clipPath={'url(#' + id + '-clip)'} className="riasec-radar-sweep">
            <motion.path d={sector} fill={'url(#' + id + '-beam)'} />
            <motion.line x1={cx} y1={cy} x2={rayX} y2={rayY} />
          </g>}
          {[0, 10, 20, 30, 40].map(value => <text key={value} data-value={value} x={cx + 7} y={cy - radius * value / 40 - 5} className="riasec-radar-tick">{value}</text>)}
          {dimensions.map((d, index) => {
            const p = point(index * AXIS_ANGLE, radius * scores[d] / 40)
            return <g key={d} className="riasec-radar-vertex">
              {selected === d && <circle cx={p.x} cy={p.y} r={12} className="riasec-radar-halo" />}
              <motion.circle initial={{ cx, cy }} animate={{ cx: p.x, cy: p.y }} transition={{ duration: reduced ? 0 : 1.05, ease: 'easeOut' }} r={selected === d ? 5 : 4} className="riasec-radar-point" />
            </g>
          })}
        </svg>
        {dimensions.map((d, index) => {
          const side = index === 1 || index === 2 ? 1 : index === 4 || index === 5 ? -1 : 0
          const vertex = point(index * AXIS_ANGLE, radius)
          const left = side ? vertex.x + side * (labelGap + labelWidth / 2) : cx
          const top = side ? vertex.y : cy + (index === 0 ? -1 : 1) * (radius + 40)
          return <Button key={d} variant="ghost" className="riasec-radar-axis" data-active={selected === d} style={{ left: left / width * 100 + '%', top: top / height * 100 + '%', width: labelWidth / width * 100 + '%' }}
            aria-label={d + ' ' + scores[d] + '/40'} aria-describedby={tooltip === d ? id + '-tooltip' : undefined}
            onPointerEnter={event => inspect(d, event.currentTarget)} onPointerLeave={() => setHovered(null)}
            onFocus={event => inspect(d, event.currentTarget, true)} onBlur={() => setFocused(null)} onClick={() => choose(d, true)}>
            <span className="sr-only">{d} · {scores[d]}</span><span aria-hidden="true" className="riasec-radar-axis-letter">{d}</span><span className="riasec-radar-axis-score"><AnimatedScore key={entrance} value={scores[d]} reduced={reduced} /></span>
          </Button>
        })}
      </div>
      <Text variant="caption" className="riasec-radar-help">{vi ? 'Di chuột để quét. Dừng một giây hoặc chọn nhãn để xem giải thích.' : 'Move to scan. Pause for a second or select a label for details.'}</Text>
    </div>
    <div className="riasec-radar-legend">
      <Text variant="eyebrow" className="riasec-radar-legend-title">{vi ? 'Sáu nhóm sở thích' : 'Six interest groups'}</Text>
      <div role="group" aria-label="RIASEC" className="riasec-radar-interests">
        {dimensions.map(d => <Button key={d} ref={button => { if (button) legendButtons.current.set(d, button); else legendButtons.current.delete(d) }} variant="ghost" size="sm"
          className="riasec-radar-interest" data-active={selected === d} aria-pressed={pinned?.dimension === d} aria-label={d + ' ' + interestCopy[d][vi ? 1 : 0]}
          aria-describedby={tooltip === d ? id + '-tooltip' : undefined}
          onPointerEnter={event => inspect(d, event.currentTarget)}
          onPointerLeave={() => setHovered(null)}
          onFocus={event => inspect(d, event.currentTarget, true)}
          onBlur={() => setFocused(null)}
          onClick={event => { const anchor = event.currentTarget; setPinned(value => value?.dimension === d ? null : { dimension: d, anchor }); choose(d, true) }}
          onKeyDown={event => moveLegend(event, d)}>
          <span className="riasec-radar-interest-key" aria-hidden="true">{d}</span><span className="riasec-radar-interest-name">{interestCopy[d][vi ? 1 : 0]}</span>
        </Button>)}
      </div>
    </div>
    </div>
      {tooltip && createPortal(<motion.div ref={tooltipElement} className="riasec-radar-tooltip-position" style={tooltipPosition} initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .15 }}>
        <Card id={id + '-tooltip'} role="tooltip" className="riasec-radar-tooltip">
          <div className="flex items-center gap-2"><Badge variant="secondary">{tooltip}</Badge><Heading level={4} size="card" className="min-w-0 flex-1">{interestCopy[tooltip][vi ? 1 : 0]}</Heading><Text as="span" className="shrink-0 font-semibold tabular-nums" tone="primary">{scores[tooltip]}<span className="text-caption text-muted-foreground">/40</span></Text></div>
          <Text variant="body-sm" className="mt-2">{interestCopy[tooltip][vi ? 3 : 2]}</Text>
          {comparison && <Text variant="caption" className="mt-2 break-words">{comparison.name}: <span className="font-semibold tabular-nums">{comparison.scores[tooltip]}/40</span></Text>}
        </Card>
      </motion.div>, document.body)}
    <p role="status" className="sr-only">{announced ? describe(announced) : ''}</p>
  </div>
}
