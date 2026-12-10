import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Award, BookOpen, CheckCircle2, ChevronDown, LocateFixed, Lock, Flag, Crosshair, ZoomIn, ZoomOut } from 'lucide-react'
import type { RuleModuleOption, RulePathway, RuleStep } from '../../../shared/api/requirementPathway'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { AssessmentStatus } from '../baseline-assessment/SkillAssessmentEntry'
import type { usePathwayAssessmentStates } from '../baseline-assessment/usePathwayAssessmentStates'
import { cn } from '../../../shared/lib/utils'
import { RequirementDetails } from './RequirementDetails'
import { certificateReviewLabel, requirementResolved } from './certificateLearningStatus'
import './EmployeeRequirementGraph.css'

type Selection = { stepId: string; optionKey?: string; certificateOnly?: boolean }
const moduleKey = (option: RuleModuleOption) => option.moduleId + ':' + option.moduleRevision
const nodeKey = (selection: Selection) => JSON.stringify([selection.stepId, selection.optionKey ?? (selection.certificateOnly ? 'certificate' : 'requirement')])


type SkillBranch = { key: string; steps: RuleStep[]; total: number; met: number }
const skillNodeKey = (key: string) => JSON.stringify(['skill', key])

/** Group presentation only; exact requirement IDs, versions and admission remain unchanged. */
function groupSkillBranches(steps: RuleStep[]): SkillBranch[] {
  const grouped = new Map<string, RuleStep[]>()
  for (const step of steps) {
    const key = JSON.stringify([step.kind, step.requirement.skillId, step.requirement.skillVersion ?? step.id])
    grouped.set(key, [...(grouped.get(key) ?? []), step])
  }
  return [...grouped].map(([key, members]) => {
    const levels = new Map<string, RuleStep[]>()
    for (const step of members.filter(item => item.state !== 'BYPASSED')) {
      const level = step.requirement.knowledgeLevel
      levels.set(level, [...(levels.get(level) ?? []), step])
    }
    return { key, steps: members, total: levels.size,
      met: [...levels.values()].filter(requirements => requirements.every(step => step.state === 'FULFILLED')).length }
  })
}

/** Resolve persisted step identity before choosing a source; old module-only links still work. */
function linkedSelection(steps: RuleStep[], params: URLSearchParams): Selection | null {
  const stepId = params.get('assessmentStep')
  const module = steps.flatMap(step => step.options.map(option => ({ step, option }))).find(({ step, option }) =>
    (!stepId || step.id === stepId) && option.moduleId === params.get('assessmentModule') && String(option.moduleRevision) === params.get('assessmentRevision'))
  if (module) return { stepId: module.step.id, optionKey: moduleKey(module.option) }
  const step = steps.find(item => item.id === stepId)
  if (!step) return null
  return { stepId: step.id, ...(step.requirement.provision === 'CERTIFICATE_ONLY' && step.certificate ? { certificateOnly: true } : {}) }
}

export function EmployeeRequirementGraph({ pathway, steps, preview, assessmentState, onCertificate, onInteractionLockChange }: {
  pathway: RulePathway; steps: RuleStep[]; preview: boolean
  assessmentState: ReturnType<typeof usePathwayAssessmentStates>; onCertificate?: (step: RuleStep) => void; onInteractionLockChange?: (locked: boolean) => void
}) {
  const { t, language } = useTranslation(), vi = language === 'vi', tr = (key: string) => t('rulePathway.' + key)
  const [params] = useSearchParams(), id = useId()
  const deepLink = linkedSelection(steps, params)
  const groups = groupSkillBranches(steps)
  const current = steps.flatMap(step => step.options.map(option => ({ step, option })))
    .find(({ step, option }) => assessmentState(step, option) === 'inProgress')
    ?? steps.flatMap(step => step.options.map(option => ({ step, option })))
      .find(({ step, option }) => !['FULFILLED', 'ASSESSED_SATISFIED', 'BYPASSED'].includes(step.state) && option.startedAt && !option.completedAt)
    ?? steps.flatMap(step => step.options.map(option => ({ step, option })))
      .find(({ step, option }) => step.state === 'IN_PROGRESS' && option.startedAt)
  const [selection, setSelection] = useState<Selection>(() => {
    if (deepLink) return deepLink
    const initial = current
    return initial ? { stepId: initial.step.id, optionKey: moduleKey(initial.option) } : { stepId: (steps.find(step => !['FULFILLED', 'ASSESSED_SATISFIED', 'BYPASSED'].includes(step.state)) ?? steps[0]).id }
  })
  const [expandedSkill, setExpandedSkill] = useState<string | null>(() => {
    const initial = deepLink?.stepId ?? current?.step.id
    return groups.find(group => group.steps.some(step => step.id === initial))?.key ?? null
  })
  const [showAll, setShowAll] = useState(false), [detailsOpen, setDetailsOpen] = useState(Boolean(deepLink)), [locked, setLocked] = useState(false)
  const updateLock = useCallback((value: boolean) => { setLocked(value); onInteractionLockChange?.(value) }, [onInteractionLockChange])
  // A refreshed plan can remove a branch; fall back without inventing learning state.
  const selectedStep = steps.find(step => step.id === selection.stepId) ?? steps[0]
  const selected: Selection = { stepId: selectedStep.id, optionKey: selectedStep.options.some(option => moduleKey(option) === selection.optionKey) ? selection.optionKey : undefined, certificateOnly: Boolean(selection.certificateOnly && selectedStep.certificate) }
  const selectedGroup = groups.find(group => group.steps.some(step => step.id === selectedStep.id))!
  const canvas = useRef<HTMLDivElement>(null), viewport = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLElement>()), paths = useRef(new Map<string, SVGPathElement>())
  const clips = useRef(new Map<string, SVGRectElement>()), skillClips = useRef(new Map<string, SVGRectElement>())
  const anchor = useRef<{ key: string; top: number } | null>(null)
  const locate = useRef<{ key: string; focused: boolean } | null>(deepLink ? { key: nodeKey(deepLink), focused: false } : null)
  const [zoom, setZoom] = useState(0.8)
  const zoomLayout = useRef<HTMLDivElement>(null), zoomSpace = useRef<HTMLDivElement>(null)
  function changeZoom(next: number) {
    locate.current = null
    const box = viewport.current?.getBoundingClientRect()
    if (box) {
      const keys = [...groups.map(group => skillNodeKey(group.key)), ...steps.map(step => nodeKey({ stepId: step.id }))]
      const visible = keys.map(key => ({ key, node: nodes.current.get(key) }))
        .filter(entry => !entry.node?.closest('.employee-graph-levels[data-open="false"]'))
        .filter((entry): entry is { key: string; node: HTMLElement } => Boolean(entry.node && entry.node.getBoundingClientRect().bottom > box.top && entry.node.getBoundingClientRect().top < box.bottom))
        .sort((a, b) => Math.abs(a.node.getBoundingClientRect().top - box.top - box.height / 2) - Math.abs(b.node.getBoundingClientRect().top - box.top - box.height / 2))
      const nearest = visible[0]
      anchor.current = nearest ? { key: nearest.key, top: nearest.node.getBoundingClientRect().top - box.top } : null
    }
    setZoom(Math.max(0.65, Math.min(1.5, Math.round(next * 100) / 100)))
  }

  function holdNode(key: string) {
    const node = nodes.current.get(key), box = viewport.current?.getBoundingClientRect()
    anchor.current = node && box && node.getBoundingClientRect().bottom > box.top && node.getBoundingClientRect().top < box.bottom
      ? { key, top: node.getBoundingClientRect().top - box.top } : null
  }
  function preferredStep(group: SkillBranch) {
    return group.steps.find(step => step.id === current?.step.id)
      ?? group.steps.find(step => !requirementResolved(step)) ?? group.steps[0]
  }
  function toggleSkill(group: SkillBranch) {
    if (locked) return
    const open = showAll || expandedSkill === group.key
    holdNode(skillNodeKey(group.key))
    setShowAll(false)
    setExpandedSkill(open ? null : group.key)
    if (!open) {
      if (!group.steps.some(step => step.id === selectedStep.id)) setSelection({ stepId: preferredStep(group).id })
      locate.current = { key: skillNodeKey(group.key), focused: false }
      anchor.current = null
    }
  }
  function select(next: Selection, reveal = false, openDetails = false) {
    if (locked) return
    holdNode(nodeKey({ stepId: next.stepId }))
    const group = groups.find(item => item.steps.some(step => step.id === next.stepId))
    if (group) setExpandedSkill(group.key)
    if (reveal) { locate.current = { key: nodeKey(next), focused: false }; anchor.current = null }
    setSelection(next); setDetailsOpen(openDetails); setShowAll(false)
  }

  // Follow real bounds through group/option transitions; the scaled scroll extent
  // includes every visible node instead of clipping an absolute world at an old height.
  useLayoutEffect(() => {
    const surface = canvas.current, scroller = viewport.current
    if (!surface || !scroller) return
    function draw() {
      if (!surface || !scroller) return
      if (zoomLayout.current) {
        zoomLayout.current.style.width = scroller.clientWidth / zoom + 'px'
        zoomLayout.current.style.transform = 'translateX(-50%) scale(' + zoom + ')'
      }
      const bounds = surface.getBoundingClientRect()
      const visible = (node: HTMLElement) => !node.closest('.employee-graph-levels[data-open="false"],.employee-graph-options[data-open="false"]')
      const rect = (key: string) => {
        const node = nodes.current.get(key)
        if (!node || !visible(node)) return null
        const box = node.getBoundingClientRect()
        return { x: (box.left - bounds.left) / zoom, y: (box.top - bounds.top) / zoom, w: box.width / zoom, h: box.height / zoom }
      }
      let bottom = surface.offsetHeight * zoom
      nodes.current.forEach(node => { if (visible(node)) bottom = Math.max(bottom, node.getBoundingClientRect().bottom - bounds.top) })
      if (zoomSpace.current) zoomSpace.current.style.height = Math.ceil(Math.max(scroller.clientHeight, bottom + 24)) + 'px'
      const role = rect('role')
      if (!role) return
      type Box = NonNullable<ReturnType<typeof rect>>
      const single = getComputedStyle(surface).getPropertyValue('--employee-graph-single').trim() === '1'
      const stacked = getComputedStyle(surface).getPropertyValue('--employee-graph-stacked').trim() === '1'
      function trail(key: string, from: Box, to: Box, previousRow: Box | null) {
        const x1 = from.x + from.w / 2, y1 = from.y + from.h, x2 = to.x + to.w / 2, y2 = to.y
        const exitY = previousRow ? previousRow.y + previousRow.h + 12 : y1
        const mid = exitY + (y2 - exitY) / 2, lane = single && previousRow ? surface!.offsetWidth - 10 : x1
        const corner = Math.min(12, Math.max(0, (exitY - y1) / 2))
        const lead = single && previousRow ? 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + (y1 + corner) + ', ' + lane + ' ' + (y1 + corner) + ', ' + lane + ' ' + (y1 + corner * 2) + ' L ' + lane + ' ' + exitY : 'M ' + x1 + ' ' + y1 + ' L ' + x1 + ' ' + exitY
        paths.current.get(key)?.setAttribute('d', lead + ' C ' + lane + ' ' + mid + ', ' + x2 + ' ' + mid + ', ' + x2 + ' ' + y2)
      }
      let previous = role, previousRow: Box | null = null
      for (const group of groups) {
        const skill = rect(skillNodeKey(group.key)), groupBox = rect('group:' + group.key)
        if (!skill || !groupBox) continue
        trail(skillNodeKey(group.key), previous, skill, previousRow)
        const levelBox = rect('levels:' + group.key), groupClip = skillClips.current.get(group.key)
        if (groupClip) {
          groupClip.setAttribute('x', '0'); groupClip.setAttribute('y', String(levelBox?.y ?? 0))
          groupClip.setAttribute('width', String(surface.offsetWidth)); groupClip.setAttribute('height', String(levelBox?.h ?? 0))
        }
        let source = skill, sourceRow: Box | null = null
        if (showAll || expandedSkill === group.key) for (const step of group.steps) {
          const requirement = rect(nodeKey({ stepId: step.id })), row = rect('row:' + step.id)
          if (!requirement || !row) continue
          trail(nodeKey({ stepId: step.id }), source, requirement, sourceRow)
          const clip = clips.current.get(step.id)
          if (clip) {
            clip.setAttribute('x', '0'); clip.setAttribute('y', String(row.y))
            clip.setAttribute('width', String(surface.offsetWidth)); clip.setAttribute('height', String(row.h + 8))
          }
          const choices: Selection[] = [...step.options.map(option => ({ stepId: step.id, optionKey: moduleKey(option) })), ...(step.certificate ? [{ stepId: step.id, certificateOnly: true }] : [])]
          const x = requirement.x + requirement.w / 2
          for (const choice of choices) {
            const key = nodeKey(choice), target = rect(key), path = paths.current.get(key)
            if (!target || !path) continue
            if (stacked) {
              const left = target.x + target.w / 2 < x, x1 = requirement.x + requirement.w * (left ? .25 : .75), y1 = requirement.y + requirement.h
              const x2 = left ? target.x : target.x + target.w, y2 = target.y + target.h / 2, lane = x2 + (left ? -8 : 8)
              path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + (y1 + 12) + ', ' + lane + ' ' + (y1 + 12) + ', ' + lane + ' ' + (y1 + 24) + ' L ' + lane + ' ' + (y2 - 8) + ' Q ' + lane + ' ' + y2 + ', ' + x2 + ' ' + y2)
            } else {
              const left = target.x < requirement.x, x1 = left ? requirement.x : requirement.x + requirement.w, y1 = requirement.y + requirement.h / 2
              const x2 = left ? target.x + target.w : target.x, y2 = target.y + target.h / 2, mid = (x1 + x2) / 2
              path.setAttribute('d', 'M ' + x1 + ' ' + y1 + ' C ' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2)
            }
          }
          source = requirement; sourceRow = row
        }
        previous = source; previousRow = groupBox
      }
      if (locate.current) {
        const node = nodes.current.get(locate.current.key)
        if (node && visible(node)) {
          scroller.scrollTop += node.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 24
          if (!detailsOpen && !locate.current.focused) { node.focus({ preventScroll: true }); locate.current.focused = true }
        }
      } else if (anchor.current) {
        const node = nodes.current.get(anchor.current.key)
        if (node && visible(node)) scroller.scrollTop += node.getBoundingClientRect().top - scroller.getBoundingClientRect().top - anchor.current.top
      }
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(scroller); observer.observe(surface)
    nodes.current.forEach(node => observer.observe(node))
    surface.querySelectorAll('.employee-graph-options,.employee-graph-levels').forEach(node => observer.observe(node))
    const cancelAnchor = () => { anchor.current = null; locate.current = null }
    const settle = window.setTimeout(cancelAnchor, 360)
    scroller.addEventListener('wheel', cancelAnchor, { passive: true })
    scroller.addEventListener('touchstart', cancelAnchor, { passive: true })
    scroller.addEventListener('pointerdown', cancelAnchor, { passive: true })
    scroller.addEventListener('keydown', cancelAnchor)
    return () => {
      window.clearTimeout(settle); observer.disconnect()
      scroller.removeEventListener('wheel', cancelAnchor); scroller.removeEventListener('touchstart', cancelAnchor)
      scroller.removeEventListener('pointerdown', cancelAnchor); scroller.removeEventListener('keydown', cancelAnchor)
    }
  })

  function closeDetails() {
    setDetailsOpen(false)
    const node = nodes.current.get(nodeKey(selected))
    const target = node && !node.closest('.employee-graph-levels[data-open="false"],.employee-graph-options[data-open="false"]') ? node : nodes.current.get(skillNodeKey(selectedGroup.key))
    target?.focus({ preventScroll: true })
  }
  const registerNode = (key: string) => (node: HTMLElement | null) => { if (node) nodes.current.set(key, node); else nodes.current.delete(key) }
  const registerPath = (key: string) => (path: SVGPathElement | null) => { if (path) paths.current.set(key, path); else paths.current.delete(key) }
  function choiceNode(step: RuleStep, option?: RuleModuleOption) {
    const choice: Selection = { stepId: step.id, ...(option ? { optionKey: moduleKey(option) } : { certificateOnly: true }) }, active = nodeKey(selected) === nodeKey(choice)
    const state = assessmentState(step, option)
    return <Button key={nodeKey(choice)} ref={registerNode(nodeKey(choice))} variant="outline" disabled={locked} aria-pressed={active} aria-haspopup="dialog" onClick={() => select(choice, false, true)} className={cn('employee-graph-node employee-graph-choice', !option && 'is-certificate', active && 'is-selected', state === 'failed' && 'is-failed', option && (option.completedAt || option.startedAt) && 'is-started')}>
      <span className="space-y-2"><span className="employee-graph-type">{option ? <BookOpen className="size-4 shrink-0" aria-hidden="true" /> : <Award className="size-4 shrink-0" aria-hidden="true" />}{tr(option ? 'graph.module' : 'graph.certificate')}</span><span className="block font-semibold">{option?.title ?? step.certificate?.name}</span>
        <span className="block">{option ? <Badge variant={option.completedAt ? 'success' : option.startedAt ? 'warning' : 'outline'}>{tr(option.completedAt ? 'contentComplete' : option.startedAt ? 'started' : 'notStarted')}</Badge> : <Badge variant={step.certificateProgress?.status === 'APPROVED' ? 'success' : step.certificateProgress?.status === 'REJECTED' ? 'destructive' : step.certificateProgress?.status === 'PENDING' ? 'warning' : 'outline'}>{certificateReviewLabel(step, language) ?? tr('notStarted')}</Badge>}</span>
        <span className="block"><AssessmentStatus state={state} partialLabel={tr('employeeLabels.partiallyPassed')} /></span>
      </span>
    </Button>
  }
  function progressLabel(group: SkillBranch) {
    return group.total ? group.met + '/' + group.total + ' ' + (vi ? 'mức đã đạt' : group.total === 1 ? 'level met' : 'levels met') : tr('employeeLabels.state.BYPASSED')
  }
  function progressMeter(group: SkillBranch) {
    return <span className="employee-graph-skill-meter" aria-hidden="true"><span style={{ width: (group.total ? group.met / group.total * 100 : 0) + '%' }} /></span>
  }
  function levelBranch(step: RuleStep) {
    const open = showAll || selectedStep.id === step.id, active = selectedStep.id === step.id
    const choices = [...step.options.map(option => ({ key: moduleKey(option), option })), ...(step.certificate ? [{ key: 'certificate', option: undefined }] : [])]
    const split = Math.ceil(choices.length / 2)
    return <div key={step.id} ref={registerNode('row:' + step.id)} className={cn('employee-graph-branch', active && 'is-active')}>
      <Button ref={registerNode(nodeKey({ stepId: step.id }))} disabled={locked} aria-expanded={open} aria-controls={id + '-choices-' + step.id}
        aria-pressed={active && !selected.optionKey && !selected.certificateOnly} variant="outline"
        className={cn('employee-graph-node employee-graph-requirement', active && 'is-selected', step.state === 'FULFILLED' && 'is-fulfilled')}
        onClick={() => select({ stepId: step.id })}>
        <span className="space-y-2">
          <span className="employee-graph-type"><Crosshair className="size-5 shrink-0" aria-hidden="true" /><span>{tr('detail.knowledge')}</span><ChevronDown className={cn('ml-auto size-4 shrink-0', open && 'rotate-180')} aria-hidden="true" /></span>
          <span className="block font-semibold">{t('knowledgeLevel.' + step.requirement.knowledgeLevel)}</span>
          <span className="flex flex-wrap items-center gap-2">{step.state === 'FULFILLED' && <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}
            <Badge variant={step.state === 'FULFILLED' ? 'success' : 'warning'}>{tr('employeeLabels.state.' + step.state)}</Badge>
            {!requirementResolved(step) && step.learningLocked && <Lock className="size-4 shrink-0" aria-label={tr('employeeLabels.locked')} />}
          </span>
          <span className="block text-caption">{tr('graph.options')}: {choices.length}</span>
        </span>
      </Button>
      <div id={id + '-choices-' + step.id} className="employee-graph-options" data-open={open} inert={!open} aria-hidden={!open}>
        <div className="employee-graph-options-inner">{[0, 1].map(side => <div key={side} className={cn('employee-graph-wing', side === 0 ? 'is-left' : 'is-right')}>{choices.slice(side === 0 ? 0 : split, side === 0 ? split : choices.length).map(choice => choiceNode(step, choice.option))}</div>)}</div>
      </div>
    </div>
  }
  const required = steps.filter(step => step.kind === 'REQUIRED' && step.state !== 'BYPASSED'), tracked = required, achieved = tracked.filter(step => step.state === 'FULFILLED').length
  return <div className="employee-requirement-graph"><div className="employee-pathway-layout"><div className="employee-pathway-graph-pane space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><Text variant="body-sm">{vi ? 'Chọn kỹ năng để mở các mức kiến thức.' : 'Select a Skill to show its knowledge levels.'}</Text><div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={locked} aria-pressed={showAll} onClick={() => { holdNode(skillNodeKey(selectedGroup.key)); setExpandedSkill(selectedGroup.key); setShowAll(value => !value) }}>{tr(showAll ? 'graph.focus' : 'graph.expandAll')}</Button>
      <Button variant="outline" disabled={locked || !current || pathway.archived} onClick={() => { if (current) select({ stepId: current.step.id, optionKey: moduleKey(current.option) }, true) }}><LocateFixed className="mr-2 size-4" aria-hidden="true" />{tr('graph.current')}</Button>
      <Button variant="secondary" disabled={locked} aria-haspopup="dialog" onClick={() => { setExpandedSkill(selectedGroup.key); setDetailsOpen(true) }}>{tr('graph.details')}</Button>
    </div></div>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tr('employeeLabels.zoom')}>
      <Button variant="outline" size="icon" disabled={zoom <= 0.65} aria-label={tr('employeeLabels.zoomOut')} onClick={() => changeZoom(zoom - 0.1)}><ZoomOut className="size-4" aria-hidden="true" /></Button>
      <Button variant="outline" aria-label={tr('employeeLabels.resetZoom')} onClick={() => changeZoom(1)}>{Math.round(zoom * 100)}%</Button>
      <Button variant="outline" size="icon" disabled={zoom >= 1.5} aria-label={tr('employeeLabels.zoomIn')} onClick={() => changeZoom(zoom + 0.1)}><ZoomIn className="size-4" aria-hidden="true" /></Button>
    </div>
    <div ref={viewport} className="employee-graph-viewport" role="region" aria-label={t('pathway.interactiveRoadmap')} tabIndex={0}>
      <div ref={zoomSpace} className="employee-graph-zoom-space"><div ref={zoomLayout} className="employee-graph-zoom-layout"><div ref={canvas} className="employee-graph-canvas">
        <svg className="employee-graph-wires" aria-hidden="true">
          <defs>
            {steps.map((step, index) => <clipPath key={step.id} id={id + '-clip-' + index}><rect ref={node => { if (node) clips.current.set(step.id, node); else clips.current.delete(step.id) }} /></clipPath>)}
            {groups.map((group, index) => <clipPath key={group.key} id={id + '-skill-clip-' + index}><rect ref={node => { if (node) skillClips.current.set(group.key, node); else skillClips.current.delete(group.key) }} /></clipPath>)}
          </defs>
          {groups.map(group => <path key={skillNodeKey(group.key)} ref={registerPath(skillNodeKey(group.key))} />)}
          {groups.map((group, groupIndex) => {
            const skillOpen = showAll || expandedSkill === group.key
            return <g key={group.key} clipPath={'url(#' + id + '-skill-clip-' + groupIndex + ')'}>
              {group.steps.map(step => <path key={step.id} ref={registerPath(nodeKey({ stepId: step.id }))} className={cn('is-level', skillOpen && 'is-visible')} />)}
              {group.steps.flatMap(step => {
                const index = steps.findIndex(item => item.id === step.id)
                return [...step.options.map(option => ({ stepId: step.id, optionKey: moduleKey(option) })), ...(step.certificate ? [{ stepId: step.id, certificateOnly: true }] : [])]
                  .map(choice => <path key={nodeKey(choice)} ref={registerPath(nodeKey(choice))} clipPath={'url(#' + id + '-clip-' + index + ')'}
                    className={cn('is-alternative', skillOpen && (showAll || selectedStep.id === step.id) && 'is-visible')} />)
              })}
            </g>
          })}
        </svg>
        <div ref={registerNode('role')} className="employee-graph-role"><Text variant="eyebrow" className="employee-graph-type justify-center"><Flag className="size-5" aria-hidden="true" />{t('initialPathway.targetRole')}</Text><Heading level={2} size="subsection">{pathway.roleName}</Heading><Text variant="body-sm">{pathway.levelName}</Text></div>
        {groups.map((group, index) => {
          const first = group.steps[0], open = showAll || expandedSkill === group.key, active = selectedGroup.key === group.key
          const full = group.total > 0 && group.met === group.total
          const supplement = first.kind === 'PARALLEL_SUPPLEMENT' && groups.find(item => item.steps[0].kind === 'PARALLEL_SUPPLEMENT')?.key === group.key
          return <div key={group.key} ref={registerNode('group:' + group.key)} id={supplement ? 'pathway-supplementary-learning' : undefined} className={cn('employee-graph-skill', active && 'is-active')}>
            {supplement && <div className="mb-5 rounded-lg border border-primary/25 bg-card p-3"><Heading level={3} size="card">{vi ? 'Học bổ sung' : 'Supplementary learning'}</Heading><Text variant="caption">{vi ? 'Không khóa mục tiêu hiện tại hoặc thay đổi hoàn thành cũ.' : 'Keeps your current target available and earlier completion unchanged.'}</Text></div>}
            <div className="employee-graph-skill-top">
              <Button id={id + '-skill-' + index} ref={registerNode(skillNodeKey(group.key))} disabled={locked} aria-expanded={open} aria-controls={id + '-levels-' + index}
                aria-label={first.requirement.skillName + ' · ' + progressLabel(group)} variant="outline"
                className={cn('employee-graph-node employee-graph-requirement employee-graph-skill-node', open && active && 'is-selected', full && 'is-fulfilled')}
                onClick={() => toggleSkill(group)}>
                <span className="space-y-2"><span className="employee-graph-type"><Crosshair className="size-5 shrink-0" aria-hidden="true" /><span>{vi ? 'Kỹ năng' : 'Skill'}</span><ChevronDown className={cn('ml-auto size-4 shrink-0', open && 'rotate-180')} aria-hidden="true" /></span>
                  <span className="block text-caption text-muted-foreground">{tr(first.kind === 'REQUIRED' ? 'employeeLabels.required' : 'employeeLabels.parallel')}</span>
                  <span className="block font-semibold">{first.requirement.skillName}</span>
                  <span className="employee-graph-skill-count">{full && <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />}{progressLabel(group)}</span>
                  {progressMeter(group)}
                </span>
              </Button>
            </div>
            <div ref={registerNode('levels:' + group.key)} id={id + '-levels-' + index} className="employee-graph-levels" data-open={open} inert={!open} aria-hidden={!open}
              role="group" aria-labelledby={id + '-skill-' + index}>
              <div className="employee-graph-levels-inner"><div className="employee-graph-level-content">{group.steps.map(levelBranch)}</div></div>
            </div>
          </div>
        })}
      </div>
    </div>
    </div></div>
    <div className="flex flex-wrap gap-x-5 gap-y-2"><Text variant="caption">{tr('graph.roleEdges')}</Text><Text variant="caption">{tr('graph.optionEdges')}</Text></div>
    <Text variant="caption" role="status" aria-live="polite">{tr('graph.selected')}: {selectedStep.requirement.skillName}{selected.optionKey ? ' · ' + selectedStep.options.find(option => moduleKey(option) === selected.optionKey)?.title : selected.certificateOnly ? ' · ' + selectedStep.certificate?.name : ''}</Text>
    </div>
    <aside tabIndex={0} className="employee-pathway-timeline" aria-label={t('pathway.adaptiveTimeline')}>
      <section className="rounded-xl border border-border bg-card p-4" aria-labelledby={id + '-timeline'}><div className="flex flex-wrap items-center justify-between gap-2"><Heading id={id + '-timeline'} level={2} size="card">{t('pathway.adaptiveTimeline')}</Heading><Text as="span" variant="caption" tone="foreground" className="ml-auto font-semibold">{tr('employeeLabels.requirementsMet')}: {achieved}/{tracked.length}</Text></div><Text variant="caption" className="mt-2">{tr('graph.timelineHelp')}</Text><ol className="employee-pathway-mini-timeline mt-4">{groups.map((group, index) => {
        const first = group.steps[0], open = showAll || expandedSkill === group.key, full = group.total > 0 && group.met === group.total
        return <li key={group.key}>
          <Button variant="ghost" disabled={locked} aria-expanded={open} aria-controls={id + '-levels-' + index}
            className={cn('h-auto w-full justify-start whitespace-normal p-2 text-left [&>span]:block [&>span]:w-full [&>span]:whitespace-normal', selectedGroup.key === group.key && 'bg-secondary')}
            onClick={() => { if (open) { toggleSkill(group) } else select({ stepId: preferredStep(group).id }, true) }}>
            <span className="block font-semibold">{first.requirement.skillName}</span>
            <span className={cn('my-1 flex items-center gap-2 text-caption', full ? 'text-success' : 'text-muted-foreground')}>{full && <CheckCircle2 className="size-3.5" aria-hidden="true" />}{progressLabel(group)}</span>
            {progressMeter(group)}
          </Button>
          {open && <ol className="employee-pathway-level-timeline">{group.steps.map(step => <li key={step.id}>
            <Button variant="ghost" disabled={locked} className={cn('h-auto w-full justify-start whitespace-normal p-2 text-left [&>span]:block [&>span]:w-full [&>span]:whitespace-normal', step.id === selectedStep.id && 'bg-secondary')}
              aria-current={step.id === selectedStep.id ? 'step' : undefined} onClick={() => select({ stepId: step.id }, true)}>
              <span className="mb-1 block text-caption">{t('knowledgeLevel.' + step.requirement.knowledgeLevel)}</span>
              <Badge variant={step.state === 'FULFILLED' ? 'success' : 'warning'}>{tr('employeeLabels.state.' + step.state)}</Badge>
            </Button>
          </li>)}</ol>}
        </li>
      })}</ol></section>
    </aside></div>
    {detailsOpen && <RequirementDetails key={nodeKey(selected)} pathway={pathway} step={selectedStep} assessmentState={assessmentState} preview={preview} optionKey={selected.optionKey} certificateOnly={selected.certificateOnly} onClose={closeDetails} onCertificate={onCertificate} onLockChange={updateLock} onSelectStep={step => select({ stepId: step.id }, true)} />}
  </div>
}
