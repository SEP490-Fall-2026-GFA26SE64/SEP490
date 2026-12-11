import { useQuery } from '@tanstack/react-query'
import { ArrowRight,Info,LayoutGrid,List,Search } from 'lucide-react'
import { useContext,useEffect,useMemo,useRef,useState } from 'react'
import { useNavigate,useSearchParams } from 'react-router-dom'
import { fetchMicroSkills,type MicroSkillDto } from '../../../shared/api/microSkillApi'
import { readRulePathway, type KnowledgeLevel } from '../../../shared/api/requirementPathway'
import { readSkillModules,searchSkillModules,startSkillModule,type OptionalSkillModule } from '../../../shared/api/skillLearningApi'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { Heading } from '../../../shared/components/typography/Heading'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { Dialog,DialogBody,DialogFooter,DialogHeader } from '../../../shared/components/ui/Dialog'
import { Input } from '../../../shared/components/ui/Input'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '../../../shared/components/ui/Tabs'
import { useTranslation } from "../../../shared/i18n/LanguageContext"
import { readSkillKnowledgeProfile } from '../baseline-assessment/knowledgeProfileApi'
import { INDIVIDUAL_KNOWLEDGE_LEVELS,individualKnowledgeState } from './individualSkillKnowledge'
import { ModuleCatalogResults } from './ModuleCatalogResults'
import { SkillLevelAssessmentPanel } from './SkillLevelAssessmentPanel'
import { SkillsExplorer } from '../skills-explorer/SkillsExplorer'
import { ExplorerPathwayContext } from '../skills-explorer/ExplorerPathwayContext'
import { explorerSkillStates } from '../skills-explorer/skillsExplorerModel'

export function UpskillSkillsPanel() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  return <ScopedSkillsPanel key={`${identity?.organizationId}/${identity?.accountId}`} />
}

function ScopedSkillsPanel() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const { language } = useTranslation(), vi = language === 'vi'
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const scope = `${identity?.organizationId}/${identity?.accountId}`
  const [search, setSearch] = useState(() => searchParams.get('search') ?? new URLSearchParams(window.location.search).get('search') ?? '')
  const [resultType, setResultType] = useState('SKILL')
  const [view, setView] = useState<'list' | 'grid'>('grid')
  const [ownerSkill, setOwnerSkill] = useState('')
  const [moduleLevel, setModuleLevel] = useState('')
  const [modulePage, setModulePage] = useState(0), [skillPage, setSkillPage] = useState(0)
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(search), 300); return () => clearTimeout(timer) }, [search])
  function resetPages() { setModulePage(0); setSkillPage(0) }
  const showModules = resultType !== 'SKILL'
  const [selected, setSelected] = useState<MicroSkillDto | null>(null)
  const returnSkill = useRef('')
  const [restoredSkillId, setRestoredSkillId] = useState('')
  useEffect(() => {
    if (!selected && returnSkill.current) document.getElementById(returnSkill.current)?.focus()
  }, [selected])
  const urlSkillId = searchParams.get('skillId') ?? ''
  const urlLevel = searchParams.get('level')
  const [level, setLevel] = useState<KnowledgeLevel>(() =>
    urlLevel && INDIVIDUAL_KNOWLEDGE_LEVELS.includes(urlLevel as KnowledgeLevel) ? (urlLevel as KnowledgeLevel) : 'FOUNDATION'
  )
  const [busy, setBusy] = useState(''), [actionError, setActionError] = useState('')
  const [assessmentLocked, setAssessmentLocked] = useState(false)
  const locked = Boolean(busy) || assessmentLocked
  const pathwayScope = [identity?.organizationId, identity?.accountId, identity?.roles?.join(',')].join(':')
  const pathway = useQuery({ queryKey: ['initialPathway', pathwayScope, 'ruleEmployee', null],
    queryFn: ({ signal }) => readRulePathway(null, signal), enabled: Boolean(identity?.organizationId && identity?.accountId),
    retry: false, staleTime: 15_000, gcTime: 60_000, refetchOnWindowFocus: true, refetchInterval: query => query.state.error ? false : 30_000 })
  const currentPathway = pathway.isError || pathway.data?.archived ? undefined : pathway.data
  function closeSkill() {
    if (locked) return
    setSelected(null); setActionError('')
    setSearchParams(previous => { const next = new URLSearchParams(previous); next.delete('skillId'); next.delete('level'); return next }, { replace: true })
  }
  const catalog = useQuery({ queryKey: ['individualSkills', scope], queryFn: () => fetchMicroSkills(identity!.organizationId!), enabled: Boolean(identity?.organizationId), retry: false, gcTime: 0 })
  const activeSkills = useMemo(() => (catalog.data ?? []).filter(skill => skill.status === 'ACTIVE'), [catalog.data])
  if (!urlSkillId && restoredSkillId) setRestoredSkillId('')
  if (urlSkillId && !selected && restoredSkillId !== urlSkillId) {
    const match = (catalog.data ?? []).find(s => s.id === urlSkillId && s.status === 'ACTIVE')
    if (match) {
      setRestoredSkillId(urlSkillId)
      setSelected(match)
      if (urlLevel && INDIVIDUAL_KNOWLEDGE_LEVELS.includes(urlLevel as KnowledgeLevel)) setLevel(urlLevel as KnowledgeLevel)
    }
  }
  const moduleResults = useQuery({ queryKey: ['individualModuleSearch', scope, debouncedSearch, ownerSkill, moduleLevel, modulePage], queryFn: ({ signal }) => searchSkillModules(debouncedSearch, ownerSkill, moduleLevel, modulePage, signal), enabled: Boolean(identity?.organizationId) && showModules && !selected && search === debouncedSearch, retry: false, gcTime: 0 })
  const provision = useQuery({ queryKey: ['individualSkillModules', scope, selected?.id], queryFn: ({ signal }) => readSkillModules(selected!.id, signal), enabled: Boolean(selected), retry: false, gcTime: 0 })
  const profile = useQuery({ queryKey: ['individualSkillKnowledge', scope, selected?.id, selected?.version], queryFn: ({ signal }) => readSkillKnowledgeProfile(selected!.id, signal), enabled: Boolean(selected), retry: false, gcTime: 0, refetchInterval: selected ? 5000 : false })
  const modules = provision.isError ? [] : provision.data ?? []
  const entries = profile.isError ? null : profile.data ?? null
  const knowledgeStates = selected ? explorerSkillStates(selected, entries ?? [], !profile.isError && !profile.isPending) : []
  const visible = (catalog.data ?? []).filter(s => s.status === 'ACTIVE' && `${s.name} ${s.code} ${s.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()))
  const labels: Record<KnowledgeLevel, string> = { FOUNDATION: vi ? 'Nền tảng' : 'Foundation', INTERMEDIATE: vi ? 'Trung cấp' : 'Intermediate', ADVANCED: vi ? 'Nâng cao' : 'Advanced' }
  const statusLabels = { achieved: vi ? 'Đã đạt' : 'Achieved', review: vi ? 'Cần xem xét' : 'Needs review', notAchieved: vi ? 'Chưa đạt' : 'Not achieved', unavailable: vi ? 'Chưa có dữ liệu' : 'Unavailable' }
  const reasons: Record<string, string> = {
    PATHWAY_MODULE_LOCKED: vi ? 'Module đang bị khóa trong lộ trình.' : 'This module is locked in your pathway.',
    PREREQUISITE_NOT_MET: vi ? 'Chưa đạt kiến thức tiên quyết.' : 'Prerequisite knowledge has not been achieved.',
    SKILL_VERSION_CHANGED: vi ? 'Nội dung cần cập nhật theo phiên bản kỹ năng.' : 'Content needs to match the current skill version.',
  }
  function select(skill: MicroSkillDto, returnId = `skill-action-${encodeURIComponent(skill.id)}`) { returnSkill.current = returnId; setSelected(skill); setLevel('FOUNDATION'); setActionError('') }
  async function open(skillId: string, module: OptionalSkillModule) {
    if (locked || module.unavailableReason || !module.knowledgeLevel || !module.skillVersion) return
    setBusy(module.moduleId); setActionError('')
    try {
      await startSkillModule(skillId, module.moduleId)
      const query = new URLSearchParams({ from: 'upskilling', skillId, level: module.knowledgeLevel })
      const path = `/employee/modules/${encodeURIComponent(module.moduleId)}?${query.toString()}`
      void navigate(path)
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : (vi ? 'Không thể mở module.' : 'Cannot open module.')) }
    finally { setBusy('') }
  }
  const catalogControls = <div className="explorer-catalog-controls">
    <label htmlFor="skill-search" className="explorer-field-label">{vi ? 'Tìm kiếm' : 'Search'}</label>
    <div className="relative min-w-0"><Search aria-hidden="true" className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
      <Input id="skill-search" type="search" className="pl-9" disabled={Boolean(selected)} value={search} maxLength={100}
        onChange={e => { setSearch(e.target.value); resetPages() }} placeholder={showModules ? (vi ? 'Tìm kỹ năng hoặc module…' : 'Search skills or modules…') : (vi ? 'Tìm trong sơ đồ đang xem…' : 'Search this graph…')} />
    </div>
    <div className="explorer-field">
      <label htmlFor="explorer-content" className="explorer-field-label">{vi ? 'Nội dung' : 'Content'}</label>
      <Combobox id="explorer-content" value={resultType} clearable={false} inlineDropdown size="sm" disabled={Boolean(selected)}
        options={[{ value: 'SKILL', label: vi ? 'Sơ đồ kỹ năng' : 'Skills graph' }, { value: 'MODULE', label: 'Modules' }, { value: 'ALL', label: vi ? 'Tất cả nội dung' : 'All content' }]}
        onChange={value => { setResultType(value); resetPages() }} />
    </div>
    {showModules && <>
      <div className="explorer-field"><label htmlFor="module-skill" className="explorer-field-label">{vi ? 'Thuộc kỹ năng' : 'Belongs to skill'}</label>
        <Combobox id="module-skill" value={ownerSkill} inlineDropdown wrapOptions size="sm" disabled={Boolean(selected)} placeholder={vi ? 'Tất cả kỹ năng' : 'All skills'}
          searchPlaceholder={vi ? 'Tìm kỹ năng…' : 'Find skill…'} options={activeSkills.map(skill => ({ value: skill.id, label: skill.name, description: skill.code }))}
          onChange={value => { setOwnerSkill(value); resetPages() }} />
      </div>
      <div className="explorer-field"><label htmlFor="module-level" className="explorer-field-label">{vi ? 'Mức kiến thức' : 'Knowledge level'}</label>
        <Combobox id="module-level" value={moduleLevel} inlineDropdown size="sm" disabled={Boolean(selected)} placeholder={vi ? 'Tất cả mức kiến thức' : 'All knowledge levels'}
          options={INDIVIDUAL_KNOWLEDGE_LEVELS.map(value => ({ value, label: labels[value] }))}
          onChange={value => { setModuleLevel(value); resetPages() }} />
      </div>
    </>}
    {Boolean(search || ownerSkill || moduleLevel) && <Button variant="link" size="sm" disabled={Boolean(selected)} className="justify-start px-0"
      onClick={() => { setSearch(''); setOwnerSkill(''); setModuleLevel(''); resetPages() }}>{vi ? 'Xóa bộ lọc tìm kiếm' : 'Clear search filters'}</Button>}
  </div>
  const catalogContent = <div className="space-y-4">
    {!identity?.organizationId && <p role="alert">{vi ? 'Cần đăng nhập vào tổ chức.' : 'Sign in to your workspace.'}</p>}
    {catalog.isPending && identity?.organizationId && <PageLoader label={vi ? 'Đang tải kỹ năng…' : 'Loading skills…'} />}
    {catalog.isError && <div role="alert" className="space-y-2"><p>{vi ? 'Không tải được danh sách kỹ năng.' : 'Could not load skills.'}</p><Button variant="outline" onClick={() => void catalog.refetch()}>{vi ? 'Thử lại' : 'Retry'}</Button></div>}
    {resultType === 'ALL' && catalog.isSuccess && !visible.length && <p className="rounded-xl border border-border bg-card p-5 text-body-sm text-muted-foreground">{vi ? 'Không có kỹ năng phù hợp.' : 'No matching skills.'}</p>}
    {resultType === 'ALL' && visible.length > 0 && <section className="space-y-3" aria-label="Skills"><div className="overflow-hidden rounded-lg border border-border bg-card" role="list">{visible.slice(skillPage * 20, (skillPage + 1) * 20).map(skill => <div key={skill.id} role="listitem" className="flex min-w-0 flex-col gap-3 border-b border-border p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5">
      <div className="min-w-0 space-y-1.5"><div className="flex flex-wrap items-center gap-2"><Badge variant="secondary" className="max-w-full break-words whitespace-normal">{skill.code}</Badge><Heading level={3} size="card" className="break-words">{skill.name}</Heading></div>{skill.description && <p className="line-clamp-2 break-words text-body-sm text-muted-foreground">{skill.description}</p>}</div>
      <Button id={`skill-action-${encodeURIComponent(skill.id)}`} size="sm" variant="primary" className="shrink-0 self-start gap-2 sm:self-center" onClick={() => select(skill)}>{vi ? 'Xem modules' : 'View modules'}<ArrowRight size={14} aria-hidden="true" /></Button>
    </div>)}</div><Pagination currentPage={skillPage + 1} totalPages={Math.ceil(visible.length / 20)} totalItems={visible.length} pageSize={20} locale={vi ? 'vi' : 'en'} onPageChange={value => setSkillPage(value - 1)} /></section>}
    {actionError && !selected && <p role="alert" className="text-body-sm text-destructive">{actionError}</p>}
    {showModules && <section aria-label="Modules" className="space-y-3"><div className="flex items-center justify-between gap-3"><Heading level={2} size="card">{moduleResults.isSuccess && search === debouncedSearch ? `${moduleResults.data.totalItems} ${vi || moduleResults.data.totalItems === 1 ? 'module' : 'modules'}` : 'Modules'}</Heading><div role="group" aria-label={vi ? 'Kiểu hiển thị' : 'Display mode'} className="flex gap-0.5 rounded-md border border-border bg-card p-0.5"><Button size="sm" variant="ghost" className={`px-2 ${view === 'list' ? 'bg-muted' : 'text-muted-foreground'}`} aria-label={vi ? 'Hiển thị danh sách' : 'List view'} aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={17} aria-hidden="true" /></Button><Button size="sm" variant="ghost" className={`px-2 ${view === 'grid' ? 'bg-muted' : 'text-muted-foreground'}`} aria-label={vi ? 'Hiển thị thẻ' : 'Card view'} aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={17} aria-hidden="true" /></Button></div></div>
      {(moduleResults.isPending || search !== debouncedSearch) && <PageLoader label={vi ? 'Đang tìm module…' : 'Searching modules…'} />}
      {moduleResults.isError && search === debouncedSearch && <div role="alert" className="space-y-2"><p>{vi ? 'Không tải được module.' : 'Could not load module results.'}</p><Button variant="outline" onClick={() => void moduleResults.refetch()}>{vi ? 'Thử lại' : 'Retry module search'}</Button></div>}
      {moduleResults.isSuccess && search === debouncedSearch && <>
        {!moduleResults.data.items.length && <p className="rounded-lg border border-border bg-card p-4 text-body-sm text-muted-foreground">{vi ? 'Không có module phù hợp. Thử đổi từ khóa hoặc xóa bộ lọc.' : 'No matching modules. Try another search or reset the filters.'}</p>}
        {moduleResults.data.items.length > 0 && <ModuleCatalogResults items={moduleResults.data.items} view={view} vi={vi} busy={busy} labels={labels} reasons={reasons} onOpen={({ skillId, module }) => void open(skillId, module)} onViewSkill={item => { const skill = catalog.data?.find(s => s.id === item.skillId); if (skill) { select(skill, `module-skill-${encodeURIComponent(item.module.moduleId)}`); setLevel(item.module.knowledgeLevel ?? 'FOUNDATION') } }} />}
        <Pagination currentPage={modulePage + 1} totalPages={Math.ceil(moduleResults.data.totalItems / moduleResults.data.pageSize)} totalItems={moduleResults.data.totalItems} pageSize={moduleResults.data.pageSize} locale={vi ? 'vi' : 'en'} disabled={moduleResults.isFetching} onPageChange={value => setModulePage(value - 1)} />
      </>}
    </section>}
    <p hidden={resultType === 'SKILL'} className="flex items-start gap-2 text-caption text-muted-foreground"><Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{vi ? 'Hoàn thành nội dung trước khi làm Skill Assessment. Achievement được ghi nhận khi đánh giá đạt.' : 'Complete module content before the Skill Assessment. Official achievement is awarded after a passing assessment.'}</span></p>
  </div>
  return <section className="upskilling-skills-workspace" aria-label={vi ? 'Học kỹ năng độc lập' : 'Individual skills'}>
    {!catalog.isSuccess && catalogContent}
    {catalog.isSuccess && <SkillsExplorer skills={activeSkills} search={search}
      pathway={currentPathway} dialogOpen={Boolean(selected)} onSelect={(skill, returnId) => select(skill, returnId)}
      catalogControls={catalogControls} catalogContent={catalogContent} showCatalog={showModules} onScopeChange={() => { setSearch(''); resetPages() }} />}
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) closeSkill() }} size="wide" className="max-w-5xl" ariaLabel={vi ? 'Học kỹ năng' : 'Skill learning'} closeLabel={vi ? 'Đóng lựa chọn học' : 'Close skill learning'}>
      {selected && <>
        <DialogHeader><div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{selected.code}</Badge><Heading level={2} size="section" className="break-words pr-5">{selected.name}</Heading></div>{selected.description && <p className="text-body-sm text-muted-foreground">{selected.description}</p>}</DialogHeader>
        <DialogBody>
        <div className="space-y-4">
          <p className="text-body-sm text-muted-foreground">{vi ? 'Chọn mức kiến thức, học một module phù hợp, rồi làm Skill Assessment ở mức đó. Hoàn thành nội dung chưa đồng nghĩa đã đạt kỹ năng.' : 'Choose a knowledge level, study a compatible module, then take the Skill Assessment for that level. Content completion alone does not award achievement.'}</p>
          {profile.isError && <div role="alert" className="space-y-2"><p className="text-body-sm text-destructive">{vi ? 'Chưa tải được achievement. Trạng thái đạt chưa xác định.' : 'Achievement could not be loaded. Achievement status is unknown.'}</p><Button variant="outline" size="sm" onClick={() => void profile.refetch()}>{vi ? 'Tải lại achievement' : 'Retry achievement'}</Button></div>}
          <Tabs value={level} onValueChange={value => { if (!locked) { setLevel(value as KnowledgeLevel); void provision.refetch() } }}>
            <TabsList className="h-auto items-stretch" aria-label={vi ? 'Mức kiến thức' : 'Knowledge level'}>{INDIVIDUAL_KNOWLEDGE_LEVELS.map(item => {
              const state = individualKnowledgeState(entries, selected?.id ?? '', selected?.version, item)
              return <TabsTrigger key={item} value={item} disabled={locked} className="min-w-0 flex-1 flex-col gap-1 whitespace-normal px-2 py-2 data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground"><span className="break-words">{labels[item]}</span><Badge variant={state.status === 'achieved' || state.status === 'review' ? 'outline' : 'secondary'} className={`whitespace-normal text-[length:var(--text-caption)] ${state.status === 'achieved' ? 'border-success/30 bg-success/10' : state.status === 'review' ? 'border-warning/30 bg-warning/10' : ''}`}>{profile.isPending ? (vi ? 'Đang kiểm tra…' : 'Checking…') : state.needsReview ? statusLabels.review : state.achieved ? statusLabels.achieved : knowledgeStates.find(entry => entry.level === item)?.baseline ? (vi ? 'Baseline đã đạt' : 'Baseline met') : statusLabels[state.status]}</Badge></TabsTrigger>
            })}</TabsList>
            {INDIVIDUAL_KNOWLEDGE_LEVELS.map(item => {
              const options = modules.filter(module => module.knowledgeLevel === item)
              const state = individualKnowledgeState(entries, selected?.id ?? '', selected?.version, item)
              const pathwayStep = currentPathway?.steps.find(step => step.requirement.skillId === selected.id && step.requirement.skillVersion === selected.version && step.requirement.knowledgeLevel === item && step.state !== 'BYPASSED')
              return <TabsContent key={item} value={item} className="space-y-4 pt-3">
                {state.achieved && <div className="space-y-2 rounded-lg border border-success/30 bg-success/10 p-4">
                  <div className="flex flex-wrap items-center gap-2"><Badge variant="success">{vi ? 'Đã ghi nhận thành tựu' : 'Achievement recorded'}</Badge><Heading level={3} size="card">{labels[item]}</Heading></div>
                  <p className="text-body-sm">{vi ? 'Bạn đã đạt mức này ở phiên bản kỹ năng hiện tại. Có thể xem lại nội dung hoặc lịch sử; thi lại là lựa chọn bổ sung và có điều kiện riêng.' : 'You have achieved this level for the current skill version. Review content or history below; a retake is optional and has its own admission conditions.'}</p>
                </div>}
                {state.achieved && state.needsReview && <p className="text-body-sm text-muted-foreground">{vi ? 'Achievement đã đạt vẫn được giữ. Kết quả đánh giá gần nhất cần được xem xét.' : 'Your existing achievement is retained. A later assessment result needs review.'}</p>}
                {currentPathway && pathwayStep && <ExplorerPathwayContext pathway={currentPathway} step={pathwayStep} achieved={state.achieved} disabled={locked} onLockChange={setAssessmentLocked} />}
                {pathway.isError && <p role="status" className="text-caption text-muted-foreground">{vi ? 'Chưa xác nhận được trạng thái Pathway. Điều kiện mở nội dung vẫn do máy chủ kiểm tra.' : 'Pathway status could not be confirmed. The server still validates content access.'}</p>}
                {provision.isPending && <PageLoader label={vi ? 'Đang tải module…' : 'Loading modules…'} />}
                {provision.isError && <div role="alert" className="space-y-2"><p className="text-body-sm text-destructive">{vi ? 'Không tải được module. Hãy thử lại.' : 'Could not load modules. Please retry.'}</p><Button variant="outline" disabled={Boolean(busy)} onClick={() => void provision.refetch()}>{vi ? 'Thử lại' : 'Retry'}</Button></div>}
                {provision.isSuccess && !options.length && <p className="text-body-sm text-muted-foreground">{vi ? 'Chưa có module đã duyệt ở mức kiến thức này.' : 'No approved modules are available at this knowledge level.'}</p>}
                {options.length > 0 && <section className="space-y-3"><Heading level={3} size="card">{vi ? 'Học hoặc ôn lại nội dung' : 'Learn or review content'}</Heading><ModuleCatalogResults items={options.map(module => ({ skillId: selected.id, skillName: selected.name, module }))} view="grid" vi={vi} busy={assessmentLocked ? 'assessment' : busy} labels={labels} reasons={reasons} onOpen={({ skillId, module }) => void open(skillId, module)} /></section>}
                {provision.isSuccess && !pathwayStep?.certificate && <SkillLevelAssessmentPanel key={`${selected.id}:${selected.version}:${item}`} skillId={selected.id} modules={options} skillVersion={selected.version} level={item} levelLabel={labels[item]} vi={vi} achievementRecorded={state.achieved} onLockChange={setAssessmentLocked} />}


              </TabsContent>
            })}
          </Tabs>
          {modules.some(module => !module.knowledgeLevel) && <p className="text-body-sm text-muted-foreground">{vi ? 'Một số module chưa cấu hình mức kiến thức; chưa thể dùng cho luồng học này.' : 'Some modules have no configured knowledge level and cannot be used in this learning flow.'}</p>}
          {actionError && <p role="alert" className="text-body-sm text-destructive">{actionError}</p>}
        </div>
        </DialogBody>
        <DialogFooter><Button variant="outline" disabled={locked} onClick={closeSkill}>{vi ? 'Đóng' : 'Close'}</Button></DialogFooter>
      </>}
    </Dialog>
  </section>
}
