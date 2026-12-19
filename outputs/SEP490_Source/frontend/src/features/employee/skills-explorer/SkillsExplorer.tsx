import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ArrowLeft, GitBranch, PanelLeftClose, PanelLeftOpen, GraduationCap } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import type { MicroSkillDto } from '../../../shared/api/microSkillApi'
import type { RulePathway } from '../../../shared/api/requirementPathway'
import { Button } from '../../../shared/components/ui/Button'
import { Card } from '../../../shared/components/ui/Card'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { Text } from '../../../shared/components/typography/Text'
import { Heading } from '../../../shared/components/typography/Heading'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { readKnowledgeProfile } from '../baseline-assessment/knowledgeProfileApi'
import { ActiveSkillSummary } from '../target-roles/ActiveSkillSummary'
import { readExplorerCatalog } from './skillsExplorerApi'
import { buildExplorerScene, explorerSkillStates, inCurrentPathway, explorerNodeId, type ExplorerTier, type ExplorerView, type ExplorerNode } from './skillsExplorerModel'
import { SkillsExplorerGraph } from './SkillsExplorerGraph'
import './skillsExplorer.css'

const tiers: ExplorerTier[] = ['job', 'role', 'competency', 'skill']
export function SkillsExplorer({ skills, search, pathway, dialogOpen, onSelect, catalogControls, catalogContent, showCatalog = false, onScopeChange }: {
  skills: MicroSkillDto[]; search: string; pathway?: RulePathway | null; dialogOpen: boolean
  onSelect: (skill: MicroSkillDto, returnId: string) => void
  catalogControls?: ReactNode; catalogContent?: ReactNode; showCatalog?: boolean
  onScopeChange?: () => void
}) {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const { language } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
  const [params, setParams] = useSearchParams()
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 1050)
  const allowed = Boolean(identity?.organizationId && identity.accountId && identity.roles?.includes('EMPLOYEE'))
  const catalog = useQuery({ queryKey: ['employee-skills-explorer-catalog', identity?.organizationId, identity?.accountId],
    queryFn: ({ signal }) => readExplorerCatalog(identity!.organizationId!, signal), enabled: allowed,
    retry: false, staleTime: 30_000, gcTime: 60_000, refetchOnWindowFocus: false })
  const profile = useInfiniteQuery({ queryKey: ['skills-explorer-official-evidence', identity?.organizationId, identity?.accountId],
    initialPageParam: 0, queryFn: ({ pageParam, signal }) => readKnowledgeProfile(pageParam, signal),
    getNextPageParam: last => last.hasMore && last.page < 250 ? last.page + 1 : undefined,
    enabled: allowed, retry: false, staleTime: 15_000, gcTime: 60_000, refetchOnWindowFocus: true })
  const { hasNextPage, isFetching, isError, fetchNextPage } = profile
  const loadedPages = profile.data?.pages.length ?? 0
  useEffect(() => { if (allowed && hasNextPage && !isFetching && !isError) void fetchNextPage() }, [allowed, hasNextPage, isFetching, isError, fetchNextPage, loadedPages])
  const denied = [catalog.error, profile.error].some(error => error && 'status' in error && [401, 403].includes(Number(error.status)))
  const current = denied || catalog.isError ? undefined : catalog.data
  const complete = !denied && !profile.isError && Boolean(profile.data && !profile.data.pages.at(-1)?.hasMore)
  const states = useMemo(() => {
    const entries = denied ? [] : profile.data?.pages.flatMap(page => page.items) ?? []
    return new Map(skills.map(skill => [skill.id, explorerSkillStates(skill, entries, complete)]))
  }, [skills, profile.data, denied, complete])
  const pathwaySkills = useMemo(() => new Set(denied ? [] : skills.filter(skill => inCurrentPathway(skill, pathway)).map(skill => skill.id)), [skills, pathway, denied])
  const rawTier = params.get('explore') ?? (params.get('exploreRole') || params.get('jobPositionId') ? 'role' : 'job')
  const view = useMemo<ExplorerView>(() => ({
    tier: tiers.includes(rawTier as ExplorerTier) ? rawTier as ExplorerTier : 'job',
    jobId: params.get('jobPositionId') ?? current?.roles.find(role => role.id === params.get('exploreRole'))?.jobPositionId ?? '', roleId: params.get('exploreRole') ?? '',
    levelId: params.get('exploreLevel') ?? '', competencyId: params.get('exploreCompetency') ?? '',
    prerequisites: params.get('prerequisites') === 'show', allLevels: params.get('exploreAll') === '1', search,
  }), [params, rawTier, search, current])
  const scene = useMemo(() => current ? buildExplorerScene(current, skills, view) : null, [current, skills, view])
  const labels = { job: copy('Job Position', 'Vị trí công việc'), role: copy('Role', 'Vị trí'), competency: copy('Competency', 'Năng lực'), skill: copy('Skill', 'Kỹ năng') }
  function update(patch: Partial<ExplorerView>) {
    if (['tier', 'jobId', 'roleId', 'levelId', 'competencyId', 'allLevels'].some(key => key in patch)) onScopeChange?.()
    setParams(previous => {
      const next = new URLSearchParams(previous)
      const keys: [keyof ExplorerView, string][] = [['tier', 'explore'], ['jobId', 'jobPositionId'], ['roleId', 'exploreRole'], ['levelId', 'exploreLevel'], ['competencyId', 'exploreCompetency']]
      for (const [key, param] of keys) if (key in patch) { const value = patch[key]; if (typeof value === 'string' && value) next.set(param, value); else next.delete(param) }
      if ('allLevels' in patch) { if (patch.allLevels) next.set('exploreAll', '1'); else next.delete('exploreAll') }
      if ('prerequisites' in patch) { if (patch.prerequisites) next.set('prerequisites', 'show'); else next.delete('prerequisites') }
      return next
    }, { replace: true })
  }
  function activate(node: ExplorerNode) {
    if (node.type === 'skill') { const skill = skills.find(skill => skill.id === node.id); if (skill) onSelect(skill, explorerNodeId(skill.id)); return }
    if (node.type === 'job') update({ tier: 'role', jobId: node.id, roleId: '', levelId: '', competencyId: '', allLevels: false })
    if (node.type === 'role') update({ tier: 'role', roleId: node.id, jobId: current?.roles.find(role => role.id === node.id)?.jobPositionId ?? view.jobId, levelId: '', competencyId: '', allLevels: false })
    if (node.type === 'level') update({ levelId: node.id, competencyId: '', allLevels: false })
    if (node.type === 'competency') update({ competencyId: view.competencyId === node.id ? '' : node.id })
  }
  const role = current?.roles.find(role => role.id === view.roleId && (!view.jobId || role.jobPositionId === view.jobId))
  const roleLevel = role?.levels.find(level => level.id === view.levelId)
  const availableRoles = (current?.roles ?? []).filter(role => !view.jobId || role.jobPositionId === view.jobId)
  return <Card className="skills-explorer min-w-0" data-sidebar-open={sidebarOpen}>
    <div className="explorer-workspace-header">
      <Button variant="ghost" size="icon" disabled={dialogOpen} aria-controls="skills-explorer-sidebar" aria-expanded={sidebarOpen}
        aria-label={sidebarOpen ? copy('Hide explorer panel', 'Ẩn bảng khám phá') : copy('Show explorer panel', 'Hiện bảng khám phá')}
        onClick={() => setSidebarOpen(value => !value)}>
        {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </Button>
      <GraduationCap size={18} className="text-primary shrink-0" aria-hidden="true" />
      <Heading level={2} size="card">{copy('Skills Explorer', 'Khám phá kỹ năng')}</Heading>
      {role && !showCatalog && <Text as="span" variant="caption" className="explorer-context-name">{role.name}{view.allLevels ? copy(' · All levels', ' · Tất cả cấp độ') : roleLevel ? ' · ' + roleLevel.name : ''}</Text>}
    </div>
    <div className="explorer-body">
      <aside id="skills-explorer-sidebar" className="explorer-sidebar" aria-label={copy('Search, filters and learning', 'Tìm kiếm, bộ lọc và học tập')}
        aria-hidden={!sidebarOpen} inert={!sidebarOpen || dialogOpen}>
        <div className="explorer-sidebar-scroll">
          <div className="explorer-sidebar-section">{catalogControls}</div>
          {!showCatalog && <div className="explorer-sidebar-section explorer-scope">
            <Text variant="eyebrow">{copy('Explore the catalog', 'Khám phá danh mục')}</Text>
            <Text variant="caption">{copy('Choose a Job Position, a Role, then one Level to see its skills.', 'Chọn vị trí công việc, vị trí, rồi một cấp độ để xem các kỹ năng phù hợp.')}</Text>
            <div className="explorer-field">
              <label htmlFor="explorer-job" className="explorer-field-label">1. {labels.job}</label>
              <Combobox id="explorer-job" value={view.jobId} options={(current?.jobs ?? []).map(job => ({ value: job.id, label: job.name }))}
                onChange={jobId => update({ tier: jobId ? 'role' : 'job', jobId, roleId: '', levelId: '', competencyId: '', allLevels: false })}
                size="sm" inlineDropdown disabled={dialogOpen || !current} wrapOptions
                placeholder={copy('Choose Job Position', 'Chọn vị trí công việc')} searchPlaceholder={copy('Find Job Position', 'Tìm vị trí công việc')} emptyMessage={copy('No matching positions', 'Không có vị trí phù hợp')} />
            </div>
            <div className="explorer-field">
              <label htmlFor="explorer-role" className="explorer-field-label">2. {labels.role}</label>
              <Combobox id="explorer-role" value={role?.id ?? ''} options={availableRoles.map(role => ({ value: role.id, label: role.name }))}
                onChange={roleId => update({ tier: 'role', roleId, levelId: '', competencyId: '', allLevels: false })}
                size="sm" inlineDropdown disabled={dialogOpen || !view.jobId} wrapOptions
                placeholder={copy('Choose Role', 'Chọn vị trí')} searchPlaceholder={copy('Find Role', 'Tìm vị trí')} />
            </div>
            <div className="explorer-field">
              <label htmlFor="explorer-level" className="explorer-field-label">3. {copy('Role level', 'Cấp độ vị trí')}</label>
              <Combobox id="explorer-level" value={view.allLevels ? '' : view.levelId} options={(role?.levels ?? []).map(level => ({ value: level.id, label: level.name }))}
                onChange={levelId => update({ tier: 'role', levelId, competencyId: '', allLevels: false })}
                size="sm" inlineDropdown disabled={dialogOpen || !role}
                placeholder={copy('Choose one Level', 'Chọn một cấp độ')} searchPlaceholder={copy('Find level', 'Tìm cấp độ')} />
            </div>
            {role && <Button variant={view.allLevels ? 'secondary' : 'outline'} size="sm" disabled={dialogOpen} aria-pressed={Boolean(view.allLevels)}
              onClick={() => update({ allLevels: !view.allLevels, competencyId: '' })}>
              {view.allLevels ? copy('Return to one Level', 'Quay về một cấp độ') : copy('Explore all Levels', 'Khám phá tất cả cấp độ')}
            </Button>}
            <label className="explorer-prerequisite-switch"><input type="checkbox" checked={view.prerequisites} disabled={dialogOpen}
              onChange={event => update({ prerequisites: event.target.checked })} /><GitBranch size={15} aria-hidden="true" />{copy('Prerequisites', 'Tiên quyết')}</label>
            {(view.jobId || view.roleId || view.competencyId) && <Button variant="ghost" size="sm" disabled={dialogOpen}
              onClick={() => update(view.competencyId ? { competencyId: '' } : role && (view.levelId || view.allLevels) ? { levelId: '', allLevels: false } : view.roleId ? { roleId: '', levelId: '', competencyId: '', allLevels: false } : { tier: 'job', jobId: '', allLevels: false })}>
              <ArrowLeft size={15} />{copy('Back one step', 'Quay lại một bước')}
            </Button>}
          </div>}
          <div className="explorer-learning"><ActiveSkillSummary compactEmpty /></div>
          {!denied && (!complete || profile.isError) && <div className="explorer-sidebar-section" role="status">
            <Text variant="caption">{profile.isError ? copy('Achievement history is incomplete. Unconfirmed levels remain unknown.', 'Lịch sử thành tựu chưa đầy đủ. Mức chưa xác nhận vẫn để chưa rõ.') : copy('Loading achievement history. Unconfirmed levels remain unknown.', 'Đang tải lịch sử thành tựu. Mức chưa xác nhận vẫn để chưa rõ.')}</Text>
            {profile.isFetching ? <PageLoader size="sm" label={copy('Loading achievements', 'Đang tải thành tựu')} /> : <Button variant="outline" size="sm" onClick={() => void (profile.isFetchNextPageError || profile.hasNextPage ? profile.fetchNextPage() : profile.refetch())}>{copy('Load achievement history', 'Tải lịch sử thành tựu')}</Button>}
          </div>}
          {!showCatalog && scene?.missingMembership && <Text variant="caption" className="explorer-sidebar-section">{copy('Some required skills have no explicit Competency mapping; their direct Level links are retained.', 'Một số kỹ năng chưa có ánh xạ Competency rõ ràng; giữ liên kết trực tiếp từ cấp độ vị trí.')}</Text>}
        </div>
      </aside>
      <div className="explorer-main" inert={dialogOpen}>
        {showCatalog ? <div className="explorer-catalog-content">{catalogContent}</div>
          : !allowed || denied ? <Text role="alert" className="p-5">{copy('Employee workspace access is required.', 'Cần quyền truy cập workspace của Employee.')}</Text>
          : catalog.isFetching && !catalog.data ? <PageLoader label={copy('Loading skills explorer…', 'Đang tải sơ đồ kỹ năng…')} />
          : catalog.isError ? <div role="alert" className="space-y-3 p-5"><Text>{copy('The catalog could not be loaded.', 'Chưa tải được catalog.')}</Text><Button variant="outline" onClick={() => void catalog.refetch()}>{copy('Retry', 'Thử lại')}</Button></div>
          : scene && <SkillsExplorerGraph scene={scene} states={states} inPathway={pathwaySkills} onActivate={activate} disabled={dialogOpen} />}
      </div>
    </div>
  </Card>
}
