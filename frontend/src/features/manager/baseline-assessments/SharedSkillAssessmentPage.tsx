import { useToast } from '../../../shared/hooks/useToast'
import { useContext, useEffect, useState } from 'react'
import { Eye, Pencil, Plus, RefreshCw, Search, SlidersHorizontal, CheckCircle2, Clock, Archive, Layers, Info } from 'lucide-react'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { Button } from '../../../shared/components/ui/Button'
import { Input } from '../../../shared/components/ui/Input'
import { Badge } from '../../../shared/components/ui/Badge'
import { Select } from '../../../shared/components/ui/Select'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { EmptyState } from '../../../shared/components/ui/EmptyState'
import { Card, CardContent, CardHeader } from '../../../shared/components/ui/Card'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Text } from '../../../shared/components/typography/Text'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { Tabs, TabsList, TabsTrigger } from '../../../shared/components/ui/Tabs'
import { ManagementTable } from '../../../shared/components/ui/ManagementUi'
import { readSharedSkill, type SharedWorkspace } from './sharedSkillAssessmentApi'
import { SharedSkillEditor } from './SharedSkillEditor'
import { SharedSkillHistory } from './SharedSkillHistory'

export function SharedSkillAssessmentPage() {
  const session = useContext(WorkspaceSessionContext)
  return <SharedConfigurationContent key={session?.identity.organizationId + ':' + session?.identity.accountId} />
}
function SharedConfigurationContent() {
  const { language, t } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
  const [data, setData] = useState<SharedWorkspace | null>(null), [error, setError] = useState(''), [reload, setReload] = useState(0), [page, setPage] = useState(0)
  const [tab, setTab] = useState('configurations'), [search, setSearch] = useState(''), [sort, setSort] = useState('latest'), [status, setStatus] = useState('')
  const { toast } = useToast()
  const [overview, setOverview] = useState<SharedWorkspace | null>(null)
  const [editing, setEditing] = useState(false), [view, setView] = useState<string | null>(null)
  useEffect(() => { const controller = new AbortController(); void Promise.all([readSharedSkill(tab === 'archived' ? page : 0, controller.signal, tab === 'archived' ? search : '', sort), tab === 'archived' && search ? readSharedSkill(0, controller.signal) : Promise.resolve(null)]).then(([value, summary]) => { if (!controller.signal.aborted) { setData(value); setOverview(summary ?? value); setError('') } }).catch(e => { if (!controller.signal.aborted) setError(String(e.message ?? e)) }); return () => controller.abort() }, [page, reload, tab, search, sort])
  useEffect(() => { const refresh = () => setReload(v => v + 1); window.addEventListener('focus', refresh); const timer = window.setInterval(refresh, 30000); return () => { window.removeEventListener('focus', refresh); window.clearInterval(timer) } }, [])
  const versionRows = tab === 'archived' ? data?.versions ?? [] : data?.active ? [data.active] : []
  const rows = [ ...(tab === 'configurations' && data?.draft ? [{ key: data.draft.id, name: data.draft.configuration.name, version: null, state: 'DRAFT', date: data.draft.updatedAt, configuration: data.draft.configuration }] : []), ...versionRows.map(v => ({ key: v.id, name: v.configuration.name, version: v.version, state: v.id === data?.active?.id ? 'ACTIVE' : 'ARCHIVED', date: v.createdAt, configuration: v.configuration })) ]
    .filter(r => r.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) && (!status || r.state === status)).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b.date.localeCompare(a.date))
  const listedRows = tab === 'archived' && status && status !== 'ARCHIVED' ? [] : rows
  const label = (state: string) => copy(state === 'ACTIVE' ? 'Active' : state === 'DRAFT' ? 'Draft' : 'Archived', state === 'ACTIVE' ? 'Đang áp dụng' : state === 'DRAFT' ? 'Bản nháp' : 'Lưu trữ')
  return <WorkspaceLayout><div className="space-y-5 pb-8">
    <PageHeader
      title={copy('Skill Assessment configurations', 'Cấu hình Skill Assessment')}
      description={copy(
        'Configure shared assessment rules, time limits, and question caps for skill evaluations.',
        'Thiết lập cấu hình chung về quy tắc, thời gian và giới hạn câu hỏi cho các bài đánh giá kỹ năng.'
      )}
      icon={<SlidersHorizontal size={20} aria-hidden="true" />}
      actions={
        <Button size="sm" disabled={!data} onClick={() => setEditing(true)}>
          <Plus size={14} />
          {copy(data?.draft ? 'Continue draft' : 'Create configuration', data?.draft ? 'Tiếp tục bản nháp' : 'Tạo cấu hình')}
        </Button>
      }
    />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard variant="gradient" icon={<Layers className="size-4 text-primary" />} title={copy('Total configurations', 'Tổng cấu hình')} value={overview ? overview.totalVersions + Number(Boolean(overview.active)) + Number(Boolean(overview.draft)) : '\u2014'} valueClassName="text-primary" description={copy('Draft, active and archived versions', 'Bản nháp, đang áp dụng và lưu trữ')} />
      <StatCard variant="gradient" icon={<Clock className="size-4 text-sky-500" />} title={copy('Draft configurations', 'Cấu hình nháp')} value={overview ? Number(Boolean(overview.draft)) : '\u2014'} valueClassName="text-sky-600 dark:text-sky-400" description={copy('Saved settings awaiting activation', 'Đã lưu và chờ kích hoạt')} />
      <StatCard variant="gradient" icon={<CheckCircle2 className="size-4 text-success" />} title={copy('Active configurations', 'Cấu hình đang áp dụng')} value={overview ? Number(Boolean(overview.active)) : '\u2014'} valueClassName="text-success" description={copy('Used for new Skill Assessments', 'Áp dụng cho bài đánh giá kỹ năng mới')} />
      <StatCard variant="gradient" icon={<Archive className="size-4 text-muted-foreground" />} title={copy('Archived configurations', 'Cấu hình lưu trữ')} value={overview?.totalVersions ?? '\u2014'} valueClassName="text-muted-foreground" description={copy('Previous versions kept for reference', 'Phiên bản trước để tra cứu')} />
    </div>

    {error && <Card className="border-destructive/30"><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4" role="alert"><Text tone="destructive">{error}</Text><Button size="sm" variant="outline" onClick={() => setReload(v => v + 1)}>{copy('Retry', 'Thử lại')}</Button></CardContent></Card>}
    <Tabs value={tab} onValueChange={value => { setTab(value); setPage(0); setStatus('') }}><TabsList className="h-auto w-full justify-start gap-1 border border-border p-1">{['configurations', 'active', 'archived'].map(value => <TabsTrigger key={value} value={value}>{copy(value === 'configurations' ? 'Configurations' : value === 'active' ? 'Active' : 'Archived', value === 'configurations' ? 'Cấu hình' : value === 'active' ? 'Đang áp dụng' : 'Lưu trữ')}</TabsTrigger>)}</TabsList></Tabs>
    <Card><CardHeader><div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4"><div className="min-w-0 space-y-1"><h2 className="flex items-center gap-2 text-base font-semibold"><SlidersHorizontal size={16} className="text-primary" />{copy('Skill Assessment configurations', 'Cấu hình Skill Assessment')}</h2><Text variant="caption">{copy('One shared configuration for all Skills. Question limits follow the current Published bank.', 'Một cấu hình chung cho mọi Skill. Giới hạn cập nhật theo ngân hàng câu Published.')}</Text></div><div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2 sm:grid-cols-[minmax(12rem,1fr)_10rem_9rem_2rem] xl:w-[38rem] xl:shrink-0"><div className="col-span-3 min-w-0 sm:col-span-1"><Input className="h-8 w-full bg-background text-caption" leftIcon={<Search size={14} />} value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} placeholder={copy('Search configurations…', 'Tìm cấu hình…')} /></div><div className="min-w-0"><Select placement="bottom" size="sm" value={status} onChange={value => { setStatus(value); setPage(0) }} placeholder={copy('Status: All', 'Trạng thái: Tất cả')} options={[{ value: '', label: copy('Status: All', 'Trạng thái: Tất cả') }, ...(tab === 'archived' ? ['ARCHIVED'] : tab === 'active' ? ['ACTIVE'] : ['DRAFT', 'ACTIVE']).map(value => ({ value, label: label(value) }))]} /></div><div className="min-w-0"><Select placement="bottom" size="sm" value={sort} onChange={value => { setSort(value); setPage(0) }} options={[{ value: 'latest', label: copy('Sort: Latest', 'Mới nhất') }, { value: 'name', label: copy('Sort: Name', 'Theo tên') }]} /></div><Button size="icon" variant="outline" className="size-8" title={copy('Refresh', 'Tải lại')} aria-label={copy('Refresh', 'Tải lại')} onClick={() => setReload(v => v + 1)}><RefreshCw size={14} /></Button></div></div></CardHeader>
      <ManagementTable><thead><tr>{[copy('Configuration', 'Cấu hình'), copy('Applies to', 'Phạm vi'), copy('Question limits', 'Giới hạn câu hỏi'), copy('Updated', 'Cập nhật'), copy('Status', 'Trạng thái'), copy('Actions', 'Thao tác')].map(title => <th key={title}>{title}</th>)}</tr></thead><tbody>
        {listedRows.map(row => <tr key={row.key}><th scope="row"><span>{row.name}</span><div className="mt-1 text-xs font-normal text-muted-foreground">{row.version ? `v${row.version}` : copy('Draft', 'Bản nháp')}</div></th><td>{copy('All Skills · all levels', 'Mọi Skill · mọi mức')}</td><td><span className="text-caption text-muted-foreground">{data?.capacities.filter(c => c.level !== 'PREREQUISITE').map(c => `${t('knowledgeLevel.' + c.level)}: ${c.maxQuestions}`).join(' · ')}</span></td><td className="text-caption text-muted-foreground">{new Date(row.date).toLocaleDateString(language)}</td><td><Badge variant={row.state === 'ACTIVE' ? 'success' : row.state === 'DRAFT' ? 'warning' : 'outline'}>{label(row.state)}</Badge></td><td><div className="flex justify-end gap-1.5"><Button size="icon" variant="outline" className="size-8 text-primary" aria-label={copy('View configuration', 'Xem cấu hình')} title={copy('View configuration', 'Xem cấu hình')} onClick={() => setView(row.key)}><Eye size={14} /></Button>{row.state !== 'ARCHIVED' && <Button size="icon" variant="outline" className="size-8" aria-label={copy('Edit configuration', 'Sửa cấu hình')} title={copy('Edit configuration', 'Sửa cấu hình')} onClick={() => setEditing(true)}><Pencil size={14} /></Button>}</div></td></tr>)}

      </tbody></ManagementTable>
      {!listedRows.length && <div className="border-b border-border px-6 py-10 text-center" role="status">
        <EmptyState bordered={false} icon={<Info className="size-6 text-primary" />} title={!data ? copy('Loading configurations', 'Đang tải cấu hình') : copy('No configurations to display', 'Chưa có cấu hình để hiển thị')} description={!data ? undefined : search || status ? copy('Try another search or status filter.', 'Thử từ khóa hoặc bộ lọc khác.') : tab === 'configurations' ? copy('Create one shared configuration to manage assessments for all Skills.', 'Tạo một cấu hình chung để quản lý đánh giá cho tất cả kỹ năng.') : copy('Configurations will appear here when available.', 'Cấu hình sẽ hiện ở đây khi có.')} />
        {data && tab === 'configurations' && !search && !status && <div className="mt-3 flex justify-center"><Button size="sm" onClick={() => setEditing(true)}>{copy('Create configuration', 'Tạo cấu hình')}</Button></div>}
        {data && !data.active && data.legacyActiveScopes > 0 && <Text variant="caption" className="mt-3">{copy('Existing settings remain in use until a shared configuration is activated.', 'Cấu hình hiện có tiếp tục áp dụng đến khi kích hoạt cấu hình chung.')}</Text>}
      </div>}
      <Pagination currentPage={page + 1} totalPages={tab === 'archived' ? Math.max(1, Math.ceil((data?.totalVersions ?? 0) / 10)) : 1} totalItems={tab === 'archived' ? status && status !== 'ARCHIVED' ? 0 : data?.totalVersions ?? 0 : rows.length} pageSize={10} locale={language} onPageChange={p => setPage(p - 1)} />
    </Card>
    {editing && data && <SharedSkillEditor initial={data} onClose={action => { setEditing(false); if (action) toast({ variant: 'success', title: action === 'ABANDON' ? copy('Draft abandoned', 'Đã bỏ bản nháp') : action === 'SAVE_DRAFT' ? copy('Draft saved', 'Đã lưu bản nháp') : copy('Configuration activated', 'Đã kích hoạt cấu hình'), description: copy('The configuration list has been updated.', 'Danh sách cấu hình đã được cập nhật.'), duration: 1000 }); setReload(v => v + 1) }} />}
    {view && data && <SharedSkillHistory workspace={data} selectedId={view} onClose={() => setView(null)} onEdit={() => { setView(null); setEditing(true) }} />}
  </div></WorkspaceLayout>
}

