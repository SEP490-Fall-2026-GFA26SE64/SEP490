import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Award, ChevronRight, Grid3x3, Layers, Maximize2, Minus, Network, Plus, Target, UserRound, Users } from 'lucide-react'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Heading } from '../../../shared/components/typography/Heading'
import { StackedBar } from '../../../shared/components/charts/Charts'
import { percentOf } from '../../../shared/components/charts/chartMath'
import type { KnowledgeLevel } from '../../../shared/api/requirementPathway'
import type { DevelopmentEmployee, TeamCompetencyReport, TeamSkill } from './developmentApi'
import { competencyTree, coverageOf, highestLevel, IDENTITY, MAX_ZOOM, MIN_ZOOM, UNGROUPED, zoomAround, type TreeBranch, type Zoom } from './competencyTree'

type Copy = (en: string, vi: string) => string
type Selection = { kind: 'competency' | 'skill'; id: string } | null
type Props = { data: TeamCompetencyReport; employees: DevelopmentEmployee[]; copy: Copy; scopeLabel?: string }

const SIZE = 760, CENTER = SIZE / 2, INNER = 135, OUTER = 245, PAD = 56, VIEW = SIZE + 2 * PAD
const LEVELS: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']
const levelTone: Record<KnowledgeLevel, string> = { FOUNDATION: '--secondary-foreground', INTERMEDIATE: '--primary', ADVANCED: '--success' }
const levelBadge = { FOUNDATION: 'secondary', INTERMEDIATE: 'primary', ADVANCED: 'success' } as const
const fill = (coverage: number, holders: number) => holders ? `hsl(var(--primary) / ${(.14 + .86 * coverage).toFixed(2)})` : 'hsl(var(--muted))'
const rank = (level: KnowledgeLevel | null) => level ? LEVELS.indexOf(level) : -1
const short = (text: string, max = 22) => text.length > max ? text.slice(0, max - 1) + '…' : text
const activate = (action: () => void) => (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); action() } }

export function TeamCompetency({ data, employees, copy, scopeLabel }: Props) {
  const reduceMotion = useReducedMotion()
  const [view, setView] = useState<'map' | 'heatmap'>('map')
  const [selected, setSelected] = useState<Selection>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [sort, setSort] = useState('common')
  const [zoom, setZoom] = useState<Zoom>(IDENTITY)
  const [panning, setPanning] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragged = useRef(false)
  const toView = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect?.width) return { px: CENTER, py: CENTER, scale: 1 }
    const scale = VIEW / rect.width
    return { px: -PAD + (clientX - rect.left) * scale, py: -PAD + (clientY - rect.top) * scale, scale }
  }
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { px, py } = toView(event.clientX, event.clientY)
      setZoom(current => zoomAround(current, event.deltaY < 0 ? 1.2 : 1 / 1.2, px, py))
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  })
  const startPan = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || zoom.k === 1) return
    const origin = { clientX: event.clientX, clientY: event.clientY, x: zoom.x, y: zoom.y, scale: toView(event.clientX, event.clientY).scale }
    dragged.current = false
    const move = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - origin.clientX, dy = moveEvent.clientY - origin.clientY
      if (!dragged.current && Math.hypot(dx, dy) < 4) return
      dragged.current = true
      setPanning(true)
      setZoom(current => ({ ...current, x: origin.x + dx * origin.scale, y: origin.y + dy * origin.scale }))
    }
    const end = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); setPanning(false) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
  }
  const levelLabel: Record<KnowledgeLevel, string> = { FOUNDATION: copy('Foundation', 'Cơ bản'), INTERMEDIATE: copy('Intermediate', 'Trung cấp'), ADVANCED: copy('Advanced', 'Nâng cao') }
  const ungroupedName = copy('Not in a competency', 'Chưa thuộc competency')
  const branches = useMemo(() => competencyTree(data, ungroupedName, CENTER, INNER, OUTER), [data, ungroupedName])
  const single = branches.length === 1
  const people = useMemo(() => new Map(employees.map(employee => [employee.accountId, employee])), [employees])
  const skill = selected?.kind === 'skill' ? data.skills.find(item => item.id === selected.id) : undefined
  const branch = selected?.kind === 'competency' ? branches.find(item => item.id === selected.id)
    : skill ? branches.find(item => item.skills.some(leaf => leaf.skill.id === skill.id)) : undefined
  const focus = hovered ?? selected?.id ?? null
  const branchLit = (item: TreeBranch) => !focus || focus === item.id || item.skills.some(leaf => leaf.skill.id === focus)
  const leafLit = (item: TreeBranch, skillId: string) => !focus || focus === item.id || focus === skillId
  const held = data.skills.filter(item => item.holders > 0).length
  const mapped = branches.filter(item => item.id !== UNGROUPED).length
  const gaps = data.skills.filter(item => item.missing > 0).length
  const average = data.skills.length && data.employees ? Math.round(100 * data.skills.reduce((sum, item) => sum + coverageOf(item.holders, data.employees), 0) / data.skills.length) : null
  const searchOptions = [
    ...(single ? [] : branches.map(item => ({ value: `competency:${item.id}`, label: item.name,
      description: `${copy('Competency', 'Competency')} · ${item.skills.length} ${copy('skills', 'kỹ năng')}` }))),
    ...branches.flatMap(item => item.skills.map(leaf => ({ value: `skill:${leaf.skill.id}`, label: leaf.skill.name,
      description: `${copy('Skill', 'Kỹ năng')} · ${item.name}` }))),
  ]
  const search = (value: string) => {
    const split = value.indexOf(':')
    if (!value || split < 0) { setSelected(null); setZoom(IDENTITY); return }
    const kind = value.slice(0, split) as 'competency' | 'skill', id = value.slice(split + 1)
    setSelected({ kind, id })
    const point = kind === 'competency' ? branches.find(item => item.id === id)
      : branches.flatMap(item => item.skills).find(leaf => leaf.skill.id === id)
    if (point) { const k = kind === 'skill' ? 2.4 : 1.8; setZoom({ k, x: CENTER - k * point.x, y: CENTER - k * point.y }) }
  }
  const fullLabels = zoom.k >= 1.6
  const label = (text: string, max: number) => fullLabels ? text : short(text, max)

  const kpis = <div className="ld-skills-kpis grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard title={copy('Recognized skills', 'Kỹ năng được công nhận')} value={`${held} / ${data.skills.length}`} icon={<Award size={16} />}
      description={copy('Held by at least one employee', 'Có ít nhất một nhân viên đạt')} />
    <StatCard title={copy('Average skill coverage', 'Độ phủ kỹ năng trung bình')} value={average === null ? '—' : `${average}%`} icon={<Users size={16} />}
      description={`${data.employees} ${copy('employees in scope', 'nhân viên trong phạm vi')}`} />
    <StatCard title={copy('Target coverage', 'Mức đáp ứng mục tiêu')} value={data.requirements ? `${percentOf(data.fulfilled, data.requirements)}%` : '—'} icon={<Target size={16} />}
      description={`${data.fulfilled}/${data.requirements} ${copy('requirements met', 'yêu cầu đã đạt')} · ${data.withoutTargetData} ${copy('without target data', 'người chưa có dữ liệu mục tiêu')}`} />
    <StatCard title={copy('Skills with target gaps', 'Kỹ năng còn thiếu so với mục tiêu')} value={gaps} icon={<Layers size={16} />}
      valueClassName={gaps ? 'text-destructive' : undefined} description={`${mapped} ${copy('competencies mapped', 'competency được ánh xạ')}`} />
  </div>

  if (!data.skills.length) return <div className="grid gap-3">{kpis}<section className="ld-panel"><p className="ld-chart-empty">{!data.employees
    ? copy('No employees match the filters.', 'Không có nhân viên phù hợp bộ lọc.') : copy('No recognized skills or target requirements yet.', 'Chưa có kỹ năng được công nhận hoặc yêu cầu mục tiêu.')}</p></section></div>

  const holderRows = (target: TeamSkill) => target.holderList.map(holder => ({ holder, level: highestLevel(holder.levels), person: people.get(holder.accountId) }))
    .sort((a, b) => rank(b.level) - rank(a.level) || (a.person?.fullName ?? '').localeCompare(b.person?.fullName ?? ''))
  const personLink = (accountId: string, extra?: ReactNode) => {
    const person = people.get(accountId)
    return <li key={accountId}><Link to={`/ld-manager/employees/${encodeURIComponent(accountId)}`} className="ld-person">
      <span className="ld-person-avatar" aria-hidden="true"><UserRound size={14} /></span>
      <span className="ld-person-text"><strong>{person?.fullName ?? copy('Unknown employee', 'Nhân viên không xác định')}</strong>
        <small>{person?.departmentName ?? copy('No department', 'Chưa có phòng ban')}{person?.jobPositionName ? ` · ${person.jobPositionName}` : ''}</small></span>
      {extra}<ChevronRight size={14} className="ld-person-go" aria-hidden="true" /></Link></li>
  }
  const coverageBar = (value: number) => <span className="ld-holder-track ld-holder-track-inline" aria-hidden="true"><span style={{ width: `${Math.round(100 * value)}%` }} /></span>
  const allButton = <Button size="sm" variant="ghost" className="justify-self-start" leftIcon={<ArrowLeft size={14} />} onClick={() => setSelected(null)}>{copy('All competencies', 'Tất cả competency')}</Button>

  const detail = skill ? <div className="ld-comp-detail-body" key={`skill:${skill.id}`}>
    {branch ? <Button size="sm" variant="ghost" className="justify-self-start" leftIcon={<ArrowLeft size={14} />} onClick={() => setSelected({ kind: 'competency', id: branch.id })}>{branch.name}</Button> : allButton}
    <div><Heading level={3} size="card">{skill.name}</Heading>
      <p className="text-muted-foreground text-sm">{skill.holders}/{data.employees} {copy('employees hold this skill', 'nhân viên có kỹ năng này')} · {percentOf(skill.holders, data.employees)}%</p></div>
    <StackedBar height={10} ariaLabel={copy('Holders by level', 'Người có theo cấp độ')} segments={LEVELS.map((level, index) => ({ key: level, label: levelLabel[level], value: skill.levels[index] ?? 0, tone: levelTone[level] }))} />
    <div className="ld-level-chips">{LEVELS.map((level, index) => <span key={level}><i style={{ background: `hsl(var(${levelTone[level]}))` }} />{levelLabel[level]} <strong>{skill.levels[index] ?? 0}</strong></span>)}</div>
    <section aria-label={copy('Employees with this skill', 'Nhân viên có kỹ năng này')}>
      <h4 className="ld-detail-title">{copy('Employees with this skill', 'Nhân viên có kỹ năng này')} <span>{skill.holderList.length}</span></h4>
      {skill.holderList.length ? <ul className="ld-person-list">{holderRows(skill).map(({ holder, level }) => personLink(holder.accountId,
        level && <Badge variant={levelBadge[level]}>{levelLabel[level]}</Badge>))}</ul>
        : <p className="ld-chart-empty">{copy('Nobody has official evidence for this skill yet.', 'Chưa ai có minh chứng chính thức cho kỹ năng này.')}</p>}
    </section>
    {skill.belowTarget.length > 0 && <section aria-label={copy('Below their target level', 'Chưa đạt cấp độ mục tiêu')}>
      <h4 className="ld-detail-title ld-detail-title-gap">{copy('Below their target level', 'Chưa đạt cấp độ mục tiêu')} <span>{skill.belowTarget.length}</span></h4>
      <ul className="ld-person-list">{skill.belowTarget.map(id => personLink(id))}</ul></section>}
  </div> : branch ? <div className="ld-comp-detail-body" key={`branch:${branch.id}`}>
    {allButton}
    <div><Heading level={3} size="card">{branch.name}</Heading>
      <p className="text-muted-foreground text-sm">{branch.skills.length} {copy('skills', 'kỹ năng')} · {copy('average coverage', 'độ phủ trung bình')} {Math.round(100 * branch.coverage)}%</p></div>
    <ul className="ld-comp-list">{branch.skills.map(item => <li key={item.skill.id}><button type="button" onClick={() => setSelected({ kind: 'skill', id: item.skill.id })}
      onMouseEnter={() => setHovered(item.skill.id)} onMouseLeave={() => setHovered(null)}>
      <span className="ld-comp-name">{item.skill.name}</span>{coverageBar(item.coverage)}
      <span className="ld-comp-value">{item.skill.holders}/{data.employees}{item.skill.missing > 0 && <em> · {item.skill.missing} {copy('below', 'chưa đạt')}</em>}</span></button></li>)}</ul>
  </div> : <div className="ld-comp-detail-body" key="all">
    <div><Heading level={3} size="card">{copy('Competencies', 'Competency')}</Heading>
      <p className="text-muted-foreground text-sm">{copy('Select a competency or skill to see who holds it.', 'Chọn một competency hoặc kỹ năng để xem ai đang có.')}</p></div>
    <ul className="ld-comp-list">{branches.map(item => <li key={item.id}><button type="button" onClick={() => setSelected({ kind: 'competency', id: item.id })}
      onMouseEnter={() => setHovered(item.id)} onMouseLeave={() => setHovered(null)}>
      <span className="ld-comp-name">{item.name}</span>{coverageBar(item.coverage)}
      <span className="ld-comp-value">{item.skills.length} {copy('skills', 'kỹ năng')} · {Math.round(100 * item.coverage)}%</span></button></li>)}</ul>
  </div>

  const mid = (INNER + OUTER) / 2
  const ring = (angle: number) => `${CENTER + mid * Math.cos(angle)} ${CENTER + mid * Math.sin(angle)}`
  const enter = (index: number, x: number, y: number) => reduceMotion ? {} : {
    initial: { opacity: 0, x: CENTER - x, y: CENTER - y }, animate: { opacity: 1, x: 0, y: 0 },
    transition: { duration: .45, delay: Math.min(.5, index * .012), ease: [0.22, 1, 0.36, 1] as const },
  }
  const draw = reduceMotion ? {} : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: .5, delay: .1 } }
  const map = <svg ref={svgRef} className="ld-comp-map" viewBox={`${-PAD} ${-PAD} ${VIEW} ${VIEW}`} role="group" data-zoomed={zoom.k > 1} data-panning={panning}
    aria-label={copy('Competency and skill coverage map', 'Bản đồ độ phủ competency và kỹ năng')} onPointerDown={startPan}
    onClickCapture={event => { if (dragged.current) { event.stopPropagation(); dragged.current = false } }}>
    <g className="ld-comp-zoom" style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.k})` }} data-full-labels={fullLabels}>
    <circle cx={CENTER} cy={CENTER} r={OUTER} className="ld-comp-orbit" />{!single && <circle cx={CENTER} cy={CENTER} r={INNER} className="ld-comp-orbit" />}
    {branches.map(item => <g key={item.id}>
      {!single && <motion.path className="ld-comp-edge ld-comp-edge-root" data-muted={!branchLit(item)} d={`M ${CENTER} ${CENTER} L ${item.x} ${item.y}`} {...draw} />}
      {item.skills.map(leaf => <motion.path key={leaf.skill.id} className="ld-comp-edge" data-muted={!leafLit(item, leaf.skill.id)}
        d={single ? `M ${CENTER} ${CENTER} L ${leaf.x} ${leaf.y}` : `M ${item.x} ${item.y} C ${ring(item.angle)} ${ring(leaf.angle)} ${leaf.x} ${leaf.y}`} {...draw} />)}
    </g>)}
    {branches.flatMap((item, b) => item.skills.map((leaf, index) => {
      const deg = leaf.angle * 180 / Math.PI, flip = Math.cos(leaf.angle) < 0, r = 5 + 8 * leaf.coverage
      const active = skill?.id === leaf.skill.id
      const choose = () => setSelected({ kind: 'skill', id: leaf.skill.id })
      return <motion.g key={leaf.skill.id} {...enter(b * 3 + index, leaf.x, leaf.y)}>
        <g className="ld-comp-skill" data-active={active} data-gap={leaf.skill.missing > 0} data-muted={!leafLit(item, leaf.skill.id)} transform={`translate(${leaf.x} ${leaf.y})`}
          role="button" tabIndex={0} aria-pressed={active}
          aria-label={`${leaf.skill.name}: ${leaf.skill.holders}/${data.employees} ${copy('employees', 'nhân viên')}${leaf.skill.missing ? `, ${leaf.skill.missing} ${copy('below target', 'chưa đạt mục tiêu')}` : ''}`}
          onClick={choose} onKeyDown={activate(choose)}
          onMouseEnter={() => setHovered(leaf.skill.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(leaf.skill.id)} onBlur={() => setHovered(null)}>
          <title>{`${leaf.skill.name} · ${leaf.skill.holders}/${data.employees} (${percentOf(leaf.skill.holders, data.employees)}%)`}</title>
          <circle r={r + 7} className="ld-comp-hit" />
          <circle r={r} className="ld-comp-dot" style={{ fill: fill(leaf.coverage, leaf.skill.holders) }} />
          <text transform={`rotate(${flip ? deg + 180 : deg})`} x={flip ? -(r + 6) : r + 6} dy=".32em" textAnchor={flip ? 'end' : 'start'}>{label(leaf.skill.name, 22)}</text>
        </g></motion.g>
    }))}
    {!single && branches.map((item, index) => {
      const active = selected?.kind === 'competency' && selected.id === item.id
      const choose = () => setSelected({ kind: 'competency', id: item.id })
      return <motion.g key={item.id} {...enter(index, item.x, item.y)}>
        <g className="ld-comp-branch" data-active={active} data-ungrouped={item.id === UNGROUPED} data-muted={!branchLit(item)} transform={`translate(${item.x} ${item.y})`}
          role="button" tabIndex={0} aria-pressed={active} aria-label={`${item.name}: ${item.skills.length} ${copy('skills', 'kỹ năng')}, ${Math.round(100 * item.coverage)}%`}
          onClick={choose} onKeyDown={activate(choose)}
          onMouseEnter={() => setHovered(item.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(item.id)} onBlur={() => setHovered(null)}>
          <title>{item.name}</title>
          <circle r={21} /><text className="ld-comp-branch-value" dy=".35em">{Math.round(100 * item.coverage)}%</text>
          <text className="ld-comp-branch-name" y={36}>{label(item.name, 18)}</text>
        </g></motion.g>
    })}
    <g className="ld-comp-root" transform={`translate(${CENTER} ${CENTER})`}>
      <circle r={single ? 34 : 40} /><text dy="-.15em">{data.employees}</text><text className="ld-comp-root-label" dy="1.35em">{short(scopeLabel ?? copy('employees', 'nhân viên'), 14)}</text>
    </g>
          </g>
  </svg>

  const ranked = (list: TreeBranch['skills']) => [...list].filter(item => sort !== 'gap' || item.skill.missing > 0).sort((a, b) =>
    (sort === 'gap' ? b.skill.missing - a.skill.missing : sort === 'rare' ? a.skill.holders - b.skill.holders : b.skill.holders - a.skill.holders) || a.skill.name.localeCompare(b.skill.name))
  const headers = [copy('Skill', 'Kỹ năng'), copy('Holders', 'Số người có'), levelLabel.FOUNDATION, levelLabel.INTERMEDIATE, levelLabel.ADVANCED, copy('Below target', 'Chưa đạt mục tiêu')]
  const heat = (value: number, tone: string) => ({ background: value ? `hsl(var(${tone}) / ${(.08 + .37 * coverageOf(value, data.employees)).toFixed(2)})` : undefined })
  const heatGroups = branches.map(item => ({ item, list: ranked(item.skills) })).filter(group => group.list.length)
  const heatmap = heatGroups.length ? <div className="ld-heat-scroll"><table className="ld-skill-table ld-heat-table"><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{heatGroups.flatMap(({ item, list }) => [
      <tr key={`g:${item.id}`} className="ld-heat-group"><th colSpan={6} scope="rowgroup">{item.name} <span>· {Math.round(100 * item.coverage)}%</span></th></tr>,
      ...list.map(leaf => <tr key={leaf.skill.id} data-active={skill?.id === leaf.skill.id}>
        <th scope="row"><button type="button" className="ld-heat-skill" onClick={() => setSelected({ kind: 'skill', id: leaf.skill.id })}>{leaf.skill.name}</button></th>
        <td data-label={headers[1]}>{leaf.skill.holders}/{data.employees} · {percentOf(leaf.skill.holders, data.employees)}%{coverageBar(leaf.coverage)}</td>
        {LEVELS.map((level, index) => <td data-label={headers[index + 2]} key={level} className="ld-heat-cell" style={heat(leaf.skill.levels[index] ?? 0, levelTone[level])}>{leaf.skill.levels[index] ?? 0}</td>)}
        <td data-label={headers[5]} className="ld-heat-cell" style={heat(leaf.skill.missing, '--destructive')}>{leaf.skill.missing}</td></tr>)])}</tbody></table></div>
    : <p className="ld-chart-empty">{copy('No gaps in available targets.', 'Không có khoảng cách trong các mục tiêu có dữ liệu.')}</p>

  return <div className="grid gap-3">
    {kpis}
    <section className="ld-panel ld-comp-panel">
      <div className="ld-panel-head"><div><Heading level={2} size="card">{copy('Competency & skill coverage', 'Độ phủ competency & kỹ năng')}</Heading>
        <p className="text-muted-foreground text-sm">{copy('Share of employees with official evidence, grouped by competency. Click a skill to see who holds it.', 'Tỉ lệ nhân viên có minh chứng chính thức, nhóm theo competency. Nhấn vào kỹ năng để xem ai đang có.')}</p></div>
        <div className="ld-panel-tools">
          <Combobox className="ld-comp-search" role="combobox" size="sm" options={searchOptions} value={selected ? `${selected.kind}:${selected.id}` : ''} onChange={search}
            placeholder={copy('Find a competency or skill', 'Tìm competency hoặc kỹ năng')} searchPlaceholder={copy('Type a name...', 'Nhập tên...')}
            emptyMessage={copy('No matching competency or skill', 'Không có competency hoặc kỹ năng phù hợp')} clearLabel={copy('Clear search', 'Xóa tìm kiếm')}
            aria-label={copy('Find a competency or skill', 'Tìm competency hoặc kỹ năng')} />
          {view === 'heatmap' && <Combobox className="ld-comp-sort" role="combobox" size="sm" clearable={false} value={sort} onChange={value => setSort(value || 'common')}
            aria-label={copy('Rank skills by', 'Xếp hạng kỹ năng theo')} options={[
              { value: 'common', label: copy('Most widely held', 'Nhiều người có nhất') },
              { value: 'rare', label: copy('Least widely held', 'Ít người có nhất') },
              { value: 'gap', label: copy('Most people below target', 'Nhiều người chưa đạt mục tiêu nhất') }]} />}
          <div className="ld-segmented" role="group" aria-label={copy('Coverage view', 'Chế độ xem độ phủ')}>
            <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><Network size={14} aria-hidden="true" />{copy('Map', 'Sơ đồ')}</button>
            <button type="button" aria-pressed={view === 'heatmap'} onClick={() => setView('heatmap')}><Grid3x3 size={14} aria-hidden="true" />{copy('Heatmap', 'Bản đồ nhiệt')}</button>
          </div>
        </div>
      </div>
      <div className="ld-comp-layout">
        <div className="ld-comp-stage">{view === 'map' ? <><div className="ld-comp-canvas">{map}
          <div className="ld-comp-zoom-tools" role="group" aria-label={copy('Zoom', 'Thu phóng')}>
            <Button size="sm" variant="outline" aria-label={copy('Zoom in', 'Phóng to')} disabled={zoom.k >= MAX_ZOOM} onClick={() => setZoom(current => zoomAround(current, 1.4, CENTER, CENTER))}><Plus size={14} aria-hidden="true" /></Button>
            <Button size="sm" variant="outline" aria-label={copy('Zoom out', 'Thu nhỏ')} disabled={zoom.k <= MIN_ZOOM} onClick={() => setZoom(current => zoomAround(current, 1 / 1.4, CENTER, CENTER))}><Minus size={14} aria-hidden="true" /></Button>
            <Button size="sm" variant="outline" aria-label={copy('Reset zoom', 'Đặt lại thu phóng')} disabled={zoom.k === 1} onClick={() => setZoom(IDENTITY)}><Maximize2 size={14} aria-hidden="true" /></Button>
            <span className="ld-comp-zoom-value" aria-live="polite">{Math.round(zoom.k * 100)}%</span>
          </div></div>
          <div className="ld-comp-legend" aria-hidden="true"><span className="ld-comp-scale">0%<i />100% {copy('coverage', 'độ phủ')}</span><span><i className="ld-comp-gap-dot" />{copy('Employees below target', 'Có người chưa đạt mục tiêu')}</span></div></> : heatmap}</div>
        <aside className="ld-comp-detail" aria-live="polite" aria-label={copy('Coverage details', 'Chi tiết độ phủ')}>{detail}</aside>
      </div>
    </section>
  </div>
}
