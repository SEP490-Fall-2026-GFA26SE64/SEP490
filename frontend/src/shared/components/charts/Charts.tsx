import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '../../lib/utils'
import './charts.css'

/** Tones are token names such as `--success`, so every chart stays inside the design system. */
export interface ChartSegment { key: string; label: string; value: number; tone: string; onSelect?: () => void }
const ease = [0.22, 1, 0.36, 1] as const
const clamp = (value: number) => Math.max(0, Math.min(100, value))
import { percentOf } from './chartMath'

export function DonutChart({ segments, total, centerLabel, centerValue, ariaLabel, size = 168 }: {
  segments: ChartSegment[]; total?: number; centerLabel: ReactNode; centerValue: ReactNode; ariaLabel: string; size?: number
}) {
  const reduced = useReducedMotion()
  const sum = total ?? segments.reduce((value, segment) => value + segment.value, 0)
  let offset = 0
  return <div className="ld-donut" style={{ width: size, height: size }}>
    <svg viewBox="0 0 120 120" role="img" aria-label={ariaLabel}>
      <circle cx="60" cy="60" r="48" fill="none" stroke="hsl(var(--muted))" strokeWidth="14" />
      {sum > 0 && segments.filter(segment => segment.value > 0).map((segment, index) => {
        const amount = segment.value / sum * 100, start = offset
        offset += amount
        return <motion.circle key={segment.key} cx="60" cy="60" r="48" fill="none" stroke={`hsl(var(${segment.tone}))`} strokeWidth="14" pathLength={100}
          strokeLinecap="butt" transform="rotate(-90 60 60)" strokeDashoffset={-start}
          initial={reduced ? false : { strokeDasharray: `0 100` }} animate={{ strokeDasharray: `${Math.max(amount - 0.6, 0.4)} ${100 - Math.max(amount - 0.6, 0.4)}` }}
          transition={{ duration: 0.9, delay: 0.08 * index, ease }}
          className={cn(segment.onSelect && 'ld-donut-segment')} onClick={segment.onSelect}>
          <title>{`${segment.label}: ${segment.value}`}</title>
        </motion.circle>
      })}
    </svg>
    <div className="ld-donut-center"><strong>{centerValue}</strong><span>{centerLabel}</span></div>
  </div>
}

export function ChartLegend({ segments, total }: { segments: ChartSegment[]; total: number }) {
  return <ul className="ld-legend">{segments.map(segment => {
    const content = <><i style={{ backgroundColor: `hsl(var(${segment.tone}))` }} aria-hidden="true" /><span>{segment.label}</span>
      <strong>{segment.value}</strong><em>{percentOf(segment.value, total)}%</em></>
    return <li key={segment.key}>{segment.onSelect ? <button type="button" onClick={segment.onSelect}>{content}</button> : <div>{content}</div>}</li>
  })}</ul>
}

/** Compact horizontal key for stacked charts. */
export function InlineLegend({ items }: { items: Pick<ChartSegment, 'key' | 'label' | 'tone'>[] }) {
  return <ul className="ld-legend-inline" aria-hidden="true">{items.map(item => <li key={item.key}><i style={{ backgroundColor: `hsl(var(${item.tone}))` }} />{item.label}</li>)}</ul>
}

export interface BarDatum { key: string; label: ReactNode; value: number | null; display?: ReactNode; hint?: ReactNode; tone?: string; onSelect?: () => void }
/** Horizontal bars grow from zero; `max` defaults to 100 for percentages. Unknown values render an explicit dash. */
export function BarList({ data, max = 100, emptyLabel }: { data: BarDatum[]; max?: number; emptyLabel: ReactNode }) {
  const reduced = useReducedMotion()
  if (!data.length) return <p className="ld-chart-empty">{emptyLabel}</p>
  return <ul className="ld-bars">{data.map((datum, index) => {
    const width = datum.value === null || max <= 0 ? 0 : clamp(datum.value / max * 100)
    const body = <>
      <div className="ld-bar-head"><span className="ld-bar-label">{datum.label}</span><span className="ld-bar-value">{datum.value === null ? '—' : datum.display ?? datum.value}</span></div>
      <div className="ld-bar-track"><motion.div className="ld-bar-fill" style={{ backgroundColor: `hsl(var(${datum.tone ?? '--primary'}))` }}
        initial={reduced ? false : { width: 0 }} animate={{ width: `${width}%` }} transition={{ duration: 0.8, delay: 0.05 * index, ease }} /></div>
      {datum.hint && <span className="ld-bar-hint">{datum.hint}</span>}
    </>
    return <li key={datum.key}>{datum.onSelect ? <button type="button" className="ld-bar-button" onClick={datum.onSelect}>{body}</button> : <div className="ld-bar-static">{body}</div>}</li>
  })}</ul>
}

/** One stacked bar for mutually exclusive counts (for example status mix of a department). */
export function StackedBar({ segments, ariaLabel, height }: { segments: ChartSegment[]; ariaLabel: string; height?: number }) {
  const reduced = useReducedMotion()
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  return <div className="ld-stacked" role="img" aria-label={ariaLabel} style={height ? { height } : undefined}>
    {total > 0 && segments.filter(segment => segment.value > 0).map((segment, index) => <motion.span key={segment.key} title={`${segment.label}: ${segment.value}`}
      style={{ backgroundColor: `hsl(var(${segment.tone}))` }} initial={reduced ? false : { flexGrow: 0 }} animate={{ flexGrow: segment.value }}
      transition={{ duration: 0.8, delay: 0.06 * index, ease }} />)}
  </div>
}

export interface StackedRow { key: string; label: string; segments: ChartSegment[]; total?: ReactNode; onSelect?: () => void }
/** Labelled rows of stacked bars on a shared scale, e.g. one row per department. */
export function StackedRows({ rows, emptyLabel, ariaLabel, relative = false }: { rows: StackedRow[]; emptyLabel: ReactNode; ariaLabel: string; relative?: boolean }) {
  const reduced = useReducedMotion()
  if (!rows.length) return <p className="ld-chart-empty">{emptyLabel}</p>
  const sums = rows.map(row => row.segments.reduce((sum, segment) => sum + segment.value, 0))
  const max = Math.max(1, ...sums)
  return <ul className="chart-rows" aria-label={ariaLabel}>{rows.map((row, index) => {
    const width = relative ? 100 : Math.max(sums[index] ? 6 : 0, sums[index] / max * 100)
    const body = <>
      <span className="chart-rows-label" title={row.label}>{row.label}</span>
      <span className="chart-rows-track"><motion.span className="chart-rows-bar" initial={reduced ? false : { width: 0 }} animate={{ width: `${width}%` }}
        transition={{ duration: 0.8, delay: 0.04 * index, ease }}><StackedBar ariaLabel={row.label} segments={row.segments} height={14} /></motion.span></span>
      <span className="chart-rows-total">{row.total ?? sums[index]}</span>
    </>
    return <li key={row.key}>{row.onSelect ? <button type="button" onClick={row.onSelect}>{body}</button> : <div>{body}</div>}</li>
  })}</ul>
}

export interface ColumnDatum { key: string; label: string; value: number; tone?: string; hint?: string; display?: ReactNode }
/** Vertical columns for ordered buckets such as weeks or progress ranges. */
export function ColumnChart({ data, ariaLabel, height = 140 }: { data: ColumnDatum[]; ariaLabel: string; height?: number }) {
  const reduced = useReducedMotion()
  const max = Math.max(1, ...data.map(datum => datum.value))
  return <div className="chart-columns" role="img" aria-label={ariaLabel}>
    {data.map((datum, index) => <div key={datum.key} className="chart-column" title={datum.hint ?? `${datum.label}: ${datum.value}`}>
      <span className="chart-column-value">{datum.display ?? datum.value}</span>
      <span className="chart-column-slot" style={{ height }}>
        <motion.span className="chart-column-fill" style={{ backgroundColor: `hsl(var(${datum.tone ?? '--primary'}))` }}
          initial={reduced ? false : { height: 0 }} animate={{ height: `${Math.max(datum.value ? 4 : 0, datum.value / max * 100)}%` }}
          transition={{ duration: 0.7, delay: 0.05 * index, ease }} />
      </span>
      <span className="chart-column-label">{datum.label}</span>
    </div>)}
  </div>
}

export interface AreaPoint { key: string; label: string; value: number; hint?: string }
/** Trend line with a filled area for an ordered time series; the hint of each point is its tooltip. */
export function AreaChart({ points, ariaLabel, tone = '--primary', height = 180, formatTick }: {
  points: AreaPoint[]; ariaLabel: string; tone?: string; height?: number; formatTick?: (value: number) => string
}) {
  const reduced = useReducedMotion()
  const width = 600, top = 12, bottom = height - 8
  const max = Math.max(1, ...points.map(point => point.value))
  const step = points.length > 1 ? width / (points.length - 1) : 0
  const xy = points.map((point, index) => [points.length > 1 ? index * step : width / 2, bottom - point.value / max * (bottom - top)] as const)
  const line = xy.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = xy.length ? `${line} L${xy[xy.length - 1][0].toFixed(1)} ${bottom} L${xy[0][0].toFixed(1)} ${bottom} Z` : ''
  const gradient = `area-${tone.replace(/[^a-z]/gi, '')}`
  return <div className="chart-area">
    {formatTick && <div className="chart-area-axis" aria-hidden="true" style={{ height }}><span>{formatTick(max)}</span><span>{formatTick(max / 2)}</span><span>0</span></div>}
    <div className="chart-area-plot">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={ariaLabel} style={{ height }}>
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={`hsl(var(${tone}))`} stopOpacity=".28" /><stop offset="100%" stopColor={`hsl(var(${tone}))`} stopOpacity="0" />
        </linearGradient></defs>
        {[top, (top + bottom) / 2, bottom].map(y => <line key={y} x1="0" x2={width} y1={y} y2={y} stroke="hsl(var(--border))" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />)}
        {area && <motion.path d={area} fill={`url(#${gradient})`} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, ease }} />}
        {line && <motion.path d={line} fill="none" stroke={`hsl(var(${tone}))`} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease }} />}
      </svg>
      <div className="chart-area-dots" style={{ height }}>
        {points.map((point, index) => <span key={point.key} className="chart-area-dot" title={point.hint ?? `${point.label}: ${point.value}`}
          style={{ left: `${xy[index][0] / width * 100}%`, top: `${xy[index][1] / height * 100}%`, borderColor: `hsl(var(${tone}))` }} />)}
      </div>
      <div className="chart-area-labels" aria-hidden="true">{points.map((point, index) => <span key={point.key}
        style={{ left: `${xy[index][0] / width * 100}%` }}>{point.label}</span>)}</div>
    </div>
  </div>
}

/** Semi-circular gauge for a bounded ratio such as seat usage. */
export function Gauge({ value, max, tone = '--primary', label, caption, ariaLabel }: { value: number; max: number; tone?: string; label: ReactNode; caption?: ReactNode; ariaLabel: string }) {
  const reduced = useReducedMotion()
  const amount = max > 0 ? clamp(value / max * 100) : 0
  return <div className="chart-gauge">
    <svg viewBox="0 0 120 68" role="img" aria-label={ariaLabel}>
      <path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke="hsl(var(--muted))" strokeWidth="12" strokeLinecap="round" />
      {amount > 0 && <motion.path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke={`hsl(var(${tone}))`} strokeWidth="12" strokeLinecap="round" pathLength={100}
        initial={reduced ? false : { strokeDasharray: '0 100' }} animate={{ strokeDasharray: `${amount} 100` }} transition={{ duration: 1, ease }} />}
    </svg>
    <div className="chart-gauge-center"><strong>{label}</strong>{caption && <span>{caption}</span>}</div>
  </div>
}

/** Small progress ring used inside tables and headers. */
export function ProgressRing({ value, size = 44, tone = '--success', label }: { value: number | null; size?: number; tone?: string; label: string }) {
  const reduced = useReducedMotion()
  const amount = value === null ? 0 : clamp(value)
  return <span className="ld-ring" style={{ width: size, height: size }} role="img" aria-label={label}>
    <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
      <motion.circle cx="20" cy="20" r="16" fill="none" stroke={`hsl(var(${tone}))`} strokeWidth="4" strokeLinecap="round" pathLength={100} transform="rotate(-90 20 20)"
        initial={reduced ? false : { strokeDasharray: '0 100' }} animate={{ strokeDasharray: `${amount} ${100 - amount}` }} transition={{ duration: 0.9, ease }} /></svg>
    <span>{value === null ? '—' : `${value}%`}</span>
  </span>
}

export interface FunnelStage { key: string; label: string; value: number; tone?: string; onSelect?: () => void }
/** Decreasing stages; each stage shows its share of the first stage. */
export function Funnel({ stages, ariaLabel }: { stages: FunnelStage[]; ariaLabel: string }) {
  const reduced = useReducedMotion()
  const first = stages[0]?.value ?? 0
  return <ol className="chart-funnel" aria-label={ariaLabel}>{stages.map((stage, index) => {
    const body = <>
      <span className="chart-funnel-label">{stage.label}</span>
      <span className="chart-funnel-track"><motion.span className="chart-funnel-fill" style={{ backgroundColor: `hsl(var(${stage.tone ?? '--primary'}))` }}
        initial={reduced ? false : { width: 0 }} animate={{ width: `${first ? Math.max(stage.value ? 3 : 0, stage.value / first * 100) : 0}%` }}
        transition={{ duration: 0.8, delay: 0.07 * index, ease }} /></span>
      <span className="chart-funnel-value"><strong>{stage.value}</strong><em>{percentOf(stage.value, first)}%</em></span>
    </>
    return <li key={stage.key}>{stage.onSelect ? <button type="button" onClick={stage.onSelect}>{body}</button> : <div>{body}</div>}</li>
  })}</ol>
}
