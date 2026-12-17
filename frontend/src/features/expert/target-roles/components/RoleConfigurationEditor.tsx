import * as React from 'react'
import { Boxes, Check, Layers, Wrench } from 'lucide-react'
import type { CompetencyDto } from '../../../../shared/api/competencyApi'
import type { DepartmentDto } from '../../../../shared/api/departmentApi'
import type { JobPositionDto } from '../../../../shared/api/jobPositionApi'
import { fetchPrerequisites, type PrerequisiteEdgeDto } from '../../../../shared/api/prerequisiteApi'
import { Button } from '../../../../shared/components/ui/Button'
import { PageLoader } from '../../../../shared/components/ui/PageLoader'
import { SlidingTabsList, Tabs, TabsContent, TabsTrigger } from '../../../../shared/components/ui/Tabs'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import type { MicroSkillModel, SkillTargetConfig, TargetRoleModel } from '../../../manager/data/ldManagerMockData'
import { formatRequiredKnowledge } from '../../../manager/target-roles/roleKnowledgePresentation'
import { validRequiredKnowledge } from '../../../manager/target-roles/roleRequirements'
import { RoleConfigurationCatalog } from './RoleConfigurationCatalog'
import { RoleConfigurationGraph } from './RoleConfigurationGraph'
import { buildConfigurationGraph, changeCompetency, competencyMatches, configurationKey, configurationLevels, targetMatches, type ConfigurationNode } from './roleConfigurationModel'

interface Props {
  organizationId: string
  role: TargetRoleModel
  competencies: CompetencyDto[]
  skills: MicroSkillModel[]
  departments: DepartmentDto[]
  jobPositions: JobPositionDto[]
  catalogLoading: boolean
  catalogError: boolean
  busy: boolean
  hidden: boolean
  onRetryCatalog: () => void
  onChange: (role: TargetRoleModel) => void
  onOverview: () => void
}

export function RoleConfigurationEditor({ organizationId, role, competencies, skills, departments, jobPositions, catalogLoading, catalogError, busy, hidden, onRetryCatalog, onChange, onOverview }: Props) {
  const { language, t } = useTranslation()
  const vi = language === 'vi'
  const roleLevels = React.useMemo(() => configurationLevels(role), [role])
  const [selectedLevels, setSelectedLevels] = React.useState(() => roleLevels.slice(0, 1))
  const levels = React.useMemo(() => selectedLevels.filter(level => roleLevels.includes(level)), [selectedLevels, roleLevels])
  const [multi, setMulti] = React.useState(false)
  const [step, setStep] = React.useState<1 | 2>(1)
  const [parentId, setParentId] = React.useState('')
  const [selection, setSelection] = React.useState(() => roleLevels[0] ? configurationKey('level', roleLevels[0]) : 'role')
  const [focus, setFocus] = React.useState<string[]>()
  const [graphContext, setGraphContext] = React.useState(0)
  const [relations, setRelations] = React.useState<PrerequisiteEdgeDto[]>([])
  const [relationState, setRelationState] = React.useState<'loading' | 'ready' | 'error'>('loading')
  const [retry, setRetry] = React.useState(0)
  React.useEffect(() => {
    let cancelled = false
    fetchPrerequisites(organizationId).then(data => {
      if (!cancelled) { setRelations(data); setRelationState('ready') }
    }).catch(() => { if (!cancelled) { setRelations([]); setRelationState('error') } })
    return () => { cancelled = true }
  }, [organizationId, retry])
  const graph = React.useMemo(() => buildConfigurationGraph(role, competencies, relations), [role, competencies, relations])
  const selected = graph.nodes.find(node => node.id === selection)
  const effectiveSelection = selected?.id ?? (levels[0] ? configurationKey('level', levels[0]) : 'role')
  const common = competencies.filter(comp => levels.length > 0 && levels.every(level => (role.levelCompetencies?.[level] ?? []).some(id => competencyMatches(comp, id))))
  const effectiveParent = parentId === '__all__' ? '__all__' : common.find(comp => competencyMatches(comp, parentId))?.id ?? common[0]?.id ?? ''
  const disabled = busy || catalogLoading || catalogError
  const editable = !disabled && role.status !== 'published' && role.status !== 'submitted'
  const allLevelsSelected = roleLevels.length > 0 && levels.length === roleLevels.length
  const activeTab = step === 1 ? 'competencies' : 'skills'
  const focusNodes = (ids: string[]) => {
    if (!ids.length) return
    setSelection(ids[0])
    setFocus(ids)
  }
  const nodesFor = (kind: 'competency' | 'skill', id: string, scope: string[]) => graph.nodes.filter(node => {
    if (node.kind !== kind || !node.level || !scope.includes(node.level)) return false
    if (kind === 'skill') return node.skillId === id
    const comp = competencies.find(item => item.id === id)
    return node.competencyId === id || Boolean(comp && node.competencyId && competencyMatches(comp, node.competencyId))
  }).map(node => node.id)
  const selectParent = (id: string) => {
    setParentId(id)
    if (id === '__all__') focusNodes(levels.map(level => configurationKey('level', level)))
    else focusNodes(nodesFor('competency', id, levels))
  }
  const selectNode = (node: ConfigurationNode, requestFocus = false) => {
    setSelection(node.id)
    setFocus(requestFocus ? [node.id] : undefined)
    if (node.kind === 'role') { onOverview(); return }
    if (node.level) { setSelectedLevels([node.level]); setMulti(false) }
    if (node.kind === 'level') { setStep(1); setParentId('') }
    if (node.kind === 'competency' || node.kind === 'skill') {
      setStep(2); setParentId(node.competencyId ?? '__all__')
      setGraphContext(value => value + 1)
    }
  }
  const changeLevels = (next: string[]) => {
    setSelectedLevels(next)
    focusNodes(next.length ? next.map(level => configurationKey('level', level)) : ['role'])
  }
  const change = (next: TargetRoleModel) => onChange({ ...next, updatedAt: new Date().toISOString() })
  const addSkill = (skill: { id: string; code: string; name: string }, knowledge: string[]) => {
    if (!editable || !levels.length || !common.some(comp => comp.id === effectiveParent) || !validRequiredKnowledge(knowledge)) return
    const additions: SkillTargetConfig[] = levels.filter(level => !role.skillTargets.some(target => (target.level || roleLevels[0]) === level && targetMatches(target, skill))).map(level => ({
      skillId: skill.id, skillCode: skill.code, skillName: skill.name, threshold: 0, level, requiredKnowledgeLevels: [...knowledge],
    }))
    if (!additions.length) return
    change({ ...role, skillTargets: [...role.skillTargets, ...additions] })
    focusNodes(additions.map(target => configurationKey('skill', target.level || roleLevels[0], skill.id)))
  }
  const editSkill = (target: SkillTargetConfig, knowledge: string[]) => {
    if (!editable || !validRequiredKnowledge(knowledge)) return
    change({ ...role, skillTargets: role.skillTargets.map(item => item === target ? { ...item, requiredKnowledgeLevels: [...knowledge] } : item) })
  }
  const removeSkill = (target: SkillTargetConfig) => {
    if (editable) change({ ...role, skillTargets: role.skillTargets.filter(item => item !== target) })
  }

  return <div className="role-config-workbench" hidden={hidden}>
    <RoleConfigurationGraph graph={graph} selection={effectiveSelection} focus={focus} levels={levels} onSelect={selectNode} hidden={hidden} />
    <Tabs value={activeTab} onValueChange={value => setStep(value === 'competencies' ? 1 : 2)}
      className="role-config-panel scrollbar-hidden" role="complementary" aria-label={vi ? 'Cấu hình yêu cầu' : 'Configure requirements'} tabIndex={0}>
      <div className="role-config-context space-y-2 border-b border-border bg-card p-3">
        <SlidingTabsList className="role-match-step-tabs" aria-label={vi ? 'Nội dung cấu hình' : 'Configuration section'}>
          <TabsTrigger value="competencies" className="gap-2">
            <Boxes size={16} className="shrink-0" aria-hidden="true" />
            {vi ? 'Năng lực' : 'Competencies'}
          </TabsTrigger>
          <TabsTrigger value="skills" className="gap-2">
            <Wrench size={16} className="shrink-0" aria-hidden="true" />
            {vi ? 'Kỹ năng' : 'Skills'}
          </TabsTrigger>
        </SlidingTabsList>
        <section className="role-match-level-picker space-y-2.5" aria-label={vi ? 'Cấp bậc nghề nghiệp' : 'Career Levels'}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <strong className="inline-flex items-center gap-1.5"><Layers size={16} aria-hidden="true" />{vi ? 'Cấp bậc nghề nghiệp' : 'Career Levels'}</strong>
            <label className="flex items-center gap-1.5 text-xs font-medium">
              <input type="checkbox" checked={multi} onChange={event => {
                setMulti(event.target.checked)
                if (!event.target.checked && levels.length > 1) changeLevels(levels.slice(0, 1))
              }} />
              {vi ? 'Chỉnh nhiều Level' : 'Multi-level edit'}
            </label>
          </div>
          <div className="role-match-level-options" role="group" aria-label={vi ? 'Level được áp dụng' : 'Levels to apply'}>
            <Button variant="outline" size="sm" className="role-match-level-all" disabled={!roleLevels.length} aria-pressed={allLevelsSelected}
              onClick={() => { setMulti(true); changeLevels([...roleLevels]) }}>
              {vi ? 'Mọi Level' : 'All Levels'} ({roleLevels.length})
            </Button>
            {roleLevels.map(level => {
              const active = levels.includes(level)
              return <Button key={level} variant="outline" size="sm" aria-pressed={active}
                leftIcon={active ? <Check size={14} aria-hidden="true" /> : undefined}
                onClick={() => {
                  if (!multi) changeLevels([level])
                  else if (!active) changeLevels([...levels, level])
                  else if (levels.length > 1) changeLevels(levels.filter(item => item !== level))
                }}>{level}</Button>
            })}
          </div>
          {levels.length > 1 && <p className="text-xs text-muted-foreground" aria-live="polite">{vi ? 'Thêm vào các Level đang chọn. Sửa/gỡ áp dụng cho từng Level.' : 'Add to selected Levels. Edit and remove apply per Level.'}</p>}
        </section>
        {relationState === 'loading' && <div className="shrink-0 p-2"><PageLoader size="sm" /></div>}
        {relationState === 'error' && <div role="alert" className="shrink-0 rounded-md border border-destructive/25 p-2 text-xs">
          <p>{vi ? 'Không tải được prerequisite. Graph hiện chỉ có target trực tiếp.' : 'Prerequisites could not load. The graph currently shows direct targets only.'}</p>
          <Button size="sm" variant="ghost" onClick={() => { setRelationState('loading'); setRetry(value => value + 1) }}>{vi ? 'Thử lại' : 'Retry'}</Button>
        </div>}
        {graph.cycle && <p role="status" className="text-xs text-muted-foreground">{vi ? 'Đã dừng hiển thị nhánh prerequisite bị lặp.' : 'Repeated prerequisite traversal was stopped.'}</p>}
        {selected?.kind === 'prerequisite' && <div className="shrink-0 space-y-1 rounded-md border border-dashed border-border bg-muted/30 p-3 text-xs" role="status">
          <strong>{selected.name} · {formatRequiredKnowledge(selected.knowledge, t)}</strong>
          <p>{vi ? 'Được yêu cầu bởi: ' : 'Required by: '}{selected.requiredBy?.join(', ')}</p>
        </div>}
      </div>
      <TabsContent value={activeTab} className="flex flex-[1_0_auto] flex-col animate-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      {catalogLoading ? <div className="flex-1 p-3"><PageLoader /></div> : catalogError ? <div role="alert" className="flex-1 space-y-2 p-3 text-sm"><p>{vi ? 'Không tải được danh mục cấu hình.' : 'The configuration catalog could not load.'}</p><Button variant="outline" size="sm" onClick={onRetryCatalog}>{vi ? 'Thử lại' : 'Retry'}</Button></div> :
        <RoleConfigurationCatalog key={graphContext} role={role} levels={levels} firstLevel={roleLevels[0]} competencies={competencies} skills={skills} departments={departments} jobPositions={jobPositions} step={step} onStep={setStep} parentId={effectiveParent} onParent={selectParent}
          onInspect={(kind, id, level) => focusNodes(nodesFor(kind, id, level ? [level] : levels))}
          selectedSkill={selected?.kind === 'skill' ? selected.skillId : undefined}
          selectedCompetency={selected?.competencyId ? competencies.find(comp => competencyMatches(comp, selected.competencyId!))?.id : undefined} disabled={disabled}
          onCompetency={(id, add, level) => {
            if (!editable || add && role.status === 'unpublished') return
            const targets = level ? [level] : levels
            if (!targets.length) return
            const comp = competencies.find(item => item.id === id)
            const addedLevels = add ? targets.filter(item => !(role.levelCompetencies?.[item] ?? []).some(value => value === id || Boolean(comp && competencyMatches(comp, value)))) : []
            onChange(changeCompetency(role, competencies, id, targets, add))
            focusNodes(addedLevels.map(item => configurationKey('competency', item, id)))
          }} onAddSkill={addSkill} onEditSkill={editSkill} onRemoveSkill={removeSkill} />}
      </TabsContent>
    </Tabs>
  </div>
}
