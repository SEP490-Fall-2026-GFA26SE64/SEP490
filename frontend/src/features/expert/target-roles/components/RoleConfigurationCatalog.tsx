import * as React from 'react'
import { ArrowLeft, ArrowRight, Check, Edit3, Plus, Search, Trash2 } from 'lucide-react'
import type { CompetencyDto } from '../../../../shared/api/competencyApi'
import type { DepartmentDto } from '../../../../shared/api/departmentApi'
import type { JobPositionDto } from '../../../../shared/api/jobPositionApi'
import { Button } from '../../../../shared/components/ui/Button'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import type { MicroSkillModel, SkillTargetConfig, TargetRoleModel } from '../../../manager/data/ldManagerMockData'
import { cleanJobPositionTitle } from '../../../manager/ontology/CompetencyOntologyPage.helpers'
import { formatRequiredKnowledge } from '../../../manager/target-roles/roleKnowledgePresentation'
import { competencyMatches, configurationKey, skillBelongsToCompetency, targetMatches } from './roleConfigurationModel'
import { QuickMatchDetails, QuickMatchFilters, QuickMatchKnowledge, QuickMatchPreviews, QuickMatchRowName, type MatchDetails, type MatchFilters } from './RoleConfigurationQuickMatchControls'

type CatalogSkill = Pick<MicroSkillModel, 'id' | 'code' | 'name' | 'description'>
const emptyMatchFilters: MatchFilters = { query: '', department: 'all', job: 'all', availability: 'all' }

interface Props {
  role: TargetRoleModel
  levels: string[]
  firstLevel: string
  competencies: CompetencyDto[]
  skills: MicroSkillModel[]
  departments: DepartmentDto[]
  jobPositions: JobPositionDto[]
  step: 1 | 2
  onStep: (step: 1 | 2) => void
  parentId: string
  onParent: (id: string) => void
  onInspect: (kind: 'competency' | 'skill', id: string, level?: string) => void
  selectedSkill?: string
  selectedCompetency?: string
  disabled: boolean
  onCompetency: (id: string, add: boolean, level?: string) => void
  onAddSkill: (skill: { id: string; code: string; name: string }, knowledge: string[]) => void
  onEditSkill: (target: SkillTargetConfig, knowledge: string[]) => void
  onRemoveSkill: (target: SkillTargetConfig) => void
}

export function RoleConfigurationCatalog(props: Props) {
  const { role, levels, firstLevel, competencies, skills, departments, jobPositions, step, onStep, parentId, onParent, onInspect, selectedSkill, selectedCompetency, disabled, onCompetency, onAddSkill, onEditSkill, onRemoveSkill } = props
  const { language, t } = useTranslation()
  const vi = language === 'vi'
  const filterScope = configurationKey(String(step), step === 2 ? parentId : '', ...levels)
  const [filters, setFilters] = React.useState<{ scope: string; value: MatchFilters }>()
  const applied = filters?.scope === filterScope ? filters.value : emptyMatchFilters
  const { query, department, job, availability } = applied
  const [filterOpen, setFilterOpen] = React.useState(false)
  const [details, setDetails] = React.useState<{ display: MatchDetails; compId?: string; assigned?: string[] }>()
  const closeDetails = React.useCallback(() => setDetails(undefined), [])
  const [knowledgeAction, setKnowledgeAction] = React.useState<{ skill: CatalogSkill; target?: SkillTargetConfig; levels: string[]; competency?: string }>()
  const editable = !disabled && role.status !== 'published' && role.status !== 'submitted'
  const canAddCompetency = editable && role.status !== 'unpublished'
  const common = competencies.filter(comp => levels.length > 0 && levels.every(level => (role.levelCompetencies?.[level] ?? []).some(id => competencyMatches(comp, id))))
  const parent = common.find(comp => competencyMatches(comp, parentId))
  const normalized = (value?: string | null) => (value ?? '').trim().toLowerCase()
  const compDepartment = (comp: CompetencyDto) => comp.departmentName || departments.find(item => item.id === comp.departmentId || item.code === comp.departmentId)?.name || ''
  const compJob = (comp: CompetencyDto) => cleanJobPositionTitle(comp.jobPositionTitle || jobPositions.find(item => normalized(item.code) === normalized(comp.jobPositionCode) || normalized(item.id) === normalized(comp.jobPositionCode))?.name || comp.jobPositionCode || '')
  const departmentByValue = (value: string) => departments.find(item => [item.id, item.code, item.name].includes(value))
  const matchesDepartment = (comp: CompetencyDto, value = department) => {
    const selected = departmentByValue(value)
    return value === 'all' || [comp.departmentId, comp.departmentName, compDepartment(comp)].includes(value) ||
      Boolean(selected && normalized(compDepartment(comp)) === normalized(selected.name))
  }
  const selectedJob = jobPositions.find(item => item.code === job || item.id === job || item.name === job)
  const matchesJob = (comp: CompetencyDto) => job === 'all' || [comp.jobPositionCode, comp.jobPositionTitle, compJob(comp)].some(value => normalized(value) === normalized(job)) || Boolean(selectedJob && normalized(compJob(comp)) === normalized(cleanJobPositionTitle(selectedJob.name)))
  const deptOptions = new Map<string, string>()
  departments.filter(item => item.status.toUpperCase() !== 'INACTIVE').forEach(item => deptOptions.set(item.id, item.name || item.code))
  competencies.forEach(comp => {
    const name = compDepartment(comp)
    if (name && ![...deptOptions.values()].some(value => normalized(value) === normalized(name))) deptOptions.set(comp.departmentId || name, name)
  })
  const jobOptions = (departmentValue: string) => {
    const options = new Map<string, { value: string; label: string }>()
    const allowed = departmentByValue(departmentValue)?.jobPositionCodes ?? []
    jobPositions.filter(item => item.status.toUpperCase() !== 'INACTIVE').forEach(item => {
      if (allowed.length && !allowed.some(code => normalized(code).replace(/\.00$/, '') === normalized(item.code).replace(/\.00$/, ''))) return
      const name = cleanJobPositionTitle(item.name || item.code)
      options.set(normalized(name), { value: item.code, label: name })
    })
    competencies.filter(comp => matchesDepartment(comp, departmentValue)).forEach(comp => {
      const name = compJob(comp)
      if (name && !options.has(normalized(name))) options.set(normalized(name), { value: comp.jobPositionCode || name, label: name })
    })
    return [{ value: 'all', label: vi ? 'Mọi chức danh' : 'All Job Positions' }, ...options.values()]
  }
  const assignedCount = (comp: CompetencyDto) => levels.filter(level => (role.levelCompetencies?.[level] ?? []).some(id => competencyMatches(comp, id))).length
  const matchesQuery = (...values: (string | undefined)[]) => !query.trim() || values.some(value => normalized(value).includes(normalized(query)))
  const candidates = new Map<string, CatalogSkill>()
  for (const skill of parent?.memberSkills ?? []) if (skill.id || skill.code) candidates.set(skill.id || skill.code, { ...skill, id: skill.id || skill.code })
  for (const skill of skills) if (parent && skillBelongsToCompetency(skill, parent)) candidates.set(skill.id, skill)
  const selectedTargets = role.skillTargets.filter(target => levels.includes(target.level || firstLevel))
  const skillTargets = selectedTargets.filter(target => !parent || target.skillId === selectedSkill || skillBelongsToCompetency({ id: target.skillId, code: target.skillCode }, parent))
  const missingSkillLevels = (skill: CatalogSkill) => levels.filter(level => !selectedTargets.some(target => (target.level || firstLevel) === level && targetMatches(target, skill)))
  const catalogSkills = [...candidates.values()].filter(skill =>
    parent && matchesDepartment(parent) && matchesJob(parent) && matchesQuery(skill.code, skill.name, skill.description) &&
    availability !== 'added' && missingSkillLevels(skill).length > 0)
  const catalogCompetencies = competencies.filter(comp => matchesDepartment(comp) && matchesJob(comp) && matchesQuery(comp.code, comp.name, comp.description, ...(comp.memberSkills ?? []).map(skill => skill.name)) &&
    (availability === 'all' || (availability === 'added' ? assignedCount(comp) > 0 : assignedCount(comp) < levels.length)))


  const openCompetency = (display: MatchDetails, compId: string, assigned: string[]) => {
    if (assigned.length) onInspect('competency', compId, assigned[0])
    setDetails({ display, compId, assigned })
  }
  const requestCompetencyRemoval = (display: MatchDetails, compId: string, assigned: string[]) => {
    if (!editable || !assigned.length) return
    if (assigned.length === 1) onCompetency(compId, false, assigned[0])
    else openCompetency(display, compId, assigned)
  }
  const activeFilters = Number(!!query.trim()) + [department, job, availability].filter(value => value !== 'all').length
  const parentOptions = [
    { value: '__all__', label: vi ? 'Tất cả Skill đã cấu hình' : 'All configured Skills' },
    ...common.map(comp => ({ value: comp.id, label: `${comp.code || comp.id} — ${comp.name}` })),
  ]
  const buttonText = {
    add: vi ? 'Thêm' : 'Add',
    added: vi ? 'Đã thêm' : 'Added',
    config: vi ? 'Cấu hình' : 'Configure',
    remove: vi ? 'Gỡ' : 'Remove',
  }
  const configured = skillTargets.filter(target => target.skillId === selectedSkill ||
    (availability !== 'available' && (!parent || matchesDepartment(parent) && matchesJob(parent)) && matchesQuery(target.skillCode, target.skillName)))
  const skillDetails = (skill: CatalogSkill, metadata?: string): MatchDetails => ({
    ...skill, kind: 'skill', metadata,
  })
  const noMatches = vi ? 'Không có kết quả khớp bộ lọc.' : 'No results match these filters.'

  return (
    <QuickMatchPreviews suspended={filterOpen || !!knowledgeAction || !!details}>
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="role-match-toolbar">
        <Button variant="outline" size="sm" aria-haspopup="dialog" onClick={() => setFilterOpen(true)} leftIcon={<Search size={15} />}>
          {vi ? 'Tìm và lọc' : 'Search & filter'}{activeFilters ? ` (${activeFilters})` : ''}
        </Button>
        {step === 2 && (
          <button type="button" className="role-match-chip min-w-0 truncate" data-kind="competency" aria-haspopup="dialog"
            onClick={() => setFilterOpen(true)} title={parent?.name}>
            {parent?.name || (vi ? 'Tất cả Skill đã cấu hình' : 'All configured Skills')}
          </button>
        )}
      </div>
      <div className="role-config-list p-2">
        {step === 1 ? <>
          {!levels.length && <p className="p-2 text-sm text-muted-foreground">{vi ? 'Vị trí chưa có Level.' : 'This Role has no Levels.'}</p>}
          {catalogCompetencies.map(comp => {
            const assigned = levels.filter(level => (role.levelCompetencies?.[level] ?? []).some(id => competencyMatches(comp, id)))
            const added = levels.length > 0 && assigned.length === levels.length
            const display: MatchDetails = {
              kind: 'competency', name: comp.name, code: comp.code || comp.id, description: comp.description,
              metadata: [compDepartment(comp), compJob(comp)].filter(Boolean).join(' · '),
              members: comp.memberSkills?.map(skill => skill.name),
            }
            return (
              <article key={comp.id} className="role-match-row" data-kind="competency" data-active={selectedCompetency === comp.id}>
                <QuickMatchRowName details={display} onOpen={() => openCompetency(display, comp.id, assigned)} />
                <Button size="sm" variant={added ? 'ghost' : 'secondary'} disabled={!canAddCompetency || !levels.length || added}
                  aria-label={`${added ? buttonText.added : buttonText.add} ${comp.name}`} onClick={() => onCompetency(comp.id, true)}
                  leftIcon={added ? <Check size={14} /> : <Plus size={14} />}>
                  {added ? buttonText.added : buttonText.add}{assigned.length > 0 && levels.length > 1 && ` ${assigned.length}/${levels.length}`}
                </Button>
                {assigned.length > 0 && (
                  <>
                    <Button size="sm" variant="outline" disabled={!added} aria-label={`${buttonText.config} ${comp.name}`}
                      onClick={() => { onParent(comp.id); onStep(2) }}>
                      {buttonText.config}
                    </Button>
                    <Button size="sm" variant="ghost" className="role-match-remove text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={!editable} aria-haspopup={assigned.length > 1 ? 'dialog' : undefined}
                      aria-label={`${buttonText.remove} ${comp.name}`}
                      title={assigned.length === 1 ? `${buttonText.remove} · ${assigned[0]}` : (vi ? 'Chọn Level để gỡ' : 'Select a Level to remove')}
                      onClick={() => requestCompetencyRemoval(display, comp.id, assigned)}>
                      <Trash2 size={15} aria-hidden="true" />
                      <span className="role-match-remove-label">{buttonText.remove}</span>
                    </Button>
                  </>
                )}
              </article>
            )
          })}
          {!catalogCompetencies.length && levels.length > 0 && <p className="p-2 text-sm text-muted-foreground">{noMatches}</p>}
          {levels.flatMap(level => (role.levelCompetencies?.[level] ?? []).filter(id => !competencies.some(comp => competencyMatches(comp, id))).map(id => (
            <article className="role-match-row" data-kind="competency" key={configurationKey(level, id)}>
              <QuickMatchRowName details={{ kind: 'competency', code: id, name: level }}
                onOpen={() => openCompetency({ kind: 'competency', code: id, name: level }, id, [level])} />
            </article>
          )))}
        </> : <>
          {!parent && !configured.length && (
            <p className="p-2 text-sm text-muted-foreground">{vi ? 'Chọn Competency trên graph hoặc trong bộ lọc để xem Skill.' : 'Select a Competency on the graph or in the filters to see its Skills.'}</p>
          )}
          {catalogSkills.map(skill => (
            <article key={skill.id} className="role-match-row" data-kind="skill">
              <QuickMatchRowName details={skillDetails(skill, parent?.name)} onOpen={() => setDetails({ display: skillDetails(skill, parent?.name) })} />
              <Button size="sm" variant="secondary" disabled={!editable} leftIcon={<Plus size={14} />} aria-label={`${buttonText.add} ${skill.name}`}
                onClick={() => setKnowledgeAction({ skill, levels: missingSkillLevels(skill), competency: parent?.name })}>
                {buttonText.add}
              </Button>
            </article>
          ))}
          {configured.length > 0 && <h3 className="role-match-list-label">{vi ? 'Skill đã cấu hình' : 'Configured Skills'}</h3>}
          {configured.map(target => {
            const level = target.level || firstLevel
            const skill = skills.find(item => targetMatches(target, item)) ??
              { id: target.skillId, name: target.skillName || target.skillCode || target.skillId, code: target.skillCode || target.skillId }
            const knowledge = formatRequiredKnowledge(target.requiredKnowledgeLevels, t)
            const competency = parent && skillBelongsToCompetency(skill, parent) ? parent : competencies.find(comp =>
              (role.levelCompetencies?.[level] ?? []).some(id => competencyMatches(comp, id)) && skillBelongsToCompetency(skill, comp))
            const display = skillDetails(skill, [level, competency?.name, knowledge].filter(Boolean).join(' · '))
            return (
              <article key={configurationKey(level, target.skillId)} className="role-match-row" data-kind="skill" data-active={target.skillId === selectedSkill}>
                <QuickMatchRowName details={display}
                  onOpen={() => { onInspect('skill', target.skillId, level); setDetails({ display }) }} />
                <span className="role-match-chip role-match-knowledge truncate" data-kind="skill" title={display.metadata}>{levels.length > 1 ? `${level} · ` : ''}{knowledge}</span>
                <Button size="sm" variant="ghost" disabled={!editable} aria-label={`${vi ? 'Sửa knowledge' : 'Edit knowledge'} · ${skill.name} · ${level}`}
                  onClick={() => { onInspect('skill', target.skillId, level); setKnowledgeAction({ skill, target, levels: [level], competency: competency?.name }) }}>
                  <Edit3 size={14} />
                </Button>
                <Button size="sm" variant="ghost" disabled={!editable} aria-label={`${buttonText.remove} ${skill.name} · ${level}`} onClick={() => onRemoveSkill(target)}>
                  <Trash2 size={14} />
                </Button>
              </article>
            )
          })}
          {parent && !catalogSkills.length && !configured.length && <p className="p-2 text-sm text-muted-foreground">{noMatches}</p>}
        </>}
      </div>
      <div className="role-config-panel-footer shrink-0 border-t border-border bg-card p-2">
        <Button variant={step === 1 ? 'primary' : 'outline'} size="sm" className="w-full" onClick={() => onStep(step === 1 ? 2 : 1)}
          leftIcon={step === 2 ? <ArrowLeft size={15} /> : undefined} rightIcon={step === 1 ? <ArrowRight size={15} /> : undefined}>
          {step === 1 ? (vi ? 'Cấu hình Skill' : 'Skill configuration') : (vi ? 'Quay lại Competency' : 'Back to Competencies')}
        </Button>
      </div>
      {filterOpen && (
        <QuickMatchFilters initial={applied} defaults={emptyMatchFilters} departmentOptions={[
          { value: 'all', label: vi ? 'Mọi phòng ban' : 'All Departments' },
          ...[...deptOptions].map(([value, label]) => ({ value, label })),
        ]} jobOptions={jobOptions} parent={step === 2 ? { value: parent?.id ?? '__all__', options: parentOptions } : undefined}
          onClose={() => setFilterOpen(false)} onApply={(value, nextParent) => {
            if (nextParent && nextParent !== parentId) onParent(nextParent)
            setFilters({ scope: configurationKey(String(step), step === 2 ? nextParent ?? parentId : '', ...levels), value })
            setFilterOpen(false)
          }} />
      )}
      {knowledgeAction && (
        <QuickMatchKnowledge role={role.title} levels={knowledgeAction.levels} competency={knowledgeAction.competency}
          skill={knowledgeAction.skill.name} initial={knowledgeAction.target?.requiredKnowledgeLevels}
          editing={!!knowledgeAction.target} disabled={!editable} onClose={() => setKnowledgeAction(undefined)}
          onApply={knowledge => {
            if (knowledgeAction.target) onEditSkill(knowledgeAction.target, knowledge)
            else onAddSkill(knowledgeAction.skill, knowledge)
            setKnowledgeAction(undefined)
          }} />
      )}
      {details && (
        <QuickMatchDetails details={details.display} assigned={details.assigned} editable={editable} onClose={closeDetails}
          onRemove={level => { if (details.compId) onCompetency(details.compId, false, level) }} />
      )}
    </div>
    </QuickMatchPreviews>
  )
}
