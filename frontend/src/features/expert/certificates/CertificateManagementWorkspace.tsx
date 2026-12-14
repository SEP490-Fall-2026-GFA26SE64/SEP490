import { CertificateFacts } from './CertificateFacts'
import type { ReactNode } from 'react'
import { useCallback, useContext, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Award, CheckCheck, CheckCircle2, Clock, Eye, Layers, Pencil, Plus, RefreshCw, Search, Upload, XCircle } from 'lucide-react'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { certificateDirectory, decideCertificates, markCertificateViewed, type CertificateDraft, type CertificateInput } from '../../../shared/api/certificateAuthoringApi'
import type { CertificateDefinition } from '../../../shared/api/certificates'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { useToast } from '../../../shared/hooks/useToast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/components/ui/Card'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { Button } from '../../../shared/components/ui/Button'
import { Input } from '../../../shared/components/ui/Input'
import { Select } from '../../../shared/components/ui/Select'
import { Badge } from '../../../shared/components/ui/Badge'
import { StatusBadge } from '../../../shared/components/ui/StatusBadge'
import { statusTone } from '../../../shared/components/ui/StatusBadge.helpers'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { CopyableId } from '../../../shared/components/ui/CopyableId'
import { Dialog, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { FormField } from '../../../shared/components/ui/FormField'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { BatchReviewDialog } from '../../../shared/components/review/BatchReviewDialog'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { CertificateImportDialog } from './CertificateImportDialog'
import { CertificateEditor } from './CertificateEditor'
type Row = { id: string; name: string; skillId: string; skillName: string; level: string; state: string; input: CertificateInput; author: string; version: string; draft?: CertificateDraft; published?: CertificateDefinition }
export function CertificateManagementWorkspace({ manager = false, navigation, evidenceReview, renderHeader }: { manager?: boolean; navigation?: ReactNode; evidenceReview?: ReactNode; renderHeader?: (actions?: ReactNode) => ReactNode }) {
 const identity = useContext(WorkspaceSessionContext)?.identity, { language, t } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
 const { toast } = useToast(), client = useQueryClient(), [params] = useSearchParams()
 const queryKey = ['certificate-authoring', identity?.organizationId, identity?.accountId, manager]
 const query = useQuery({ queryKey, queryFn: ({ signal }) => certificateDirectory(manager, signal), refetchInterval: q => q.state.data?.drafts.some(d => d.state === 'PUBLISHING') ? 1000 : 10000, retry: false })
 const [search, setSearch] = useState(''), [status, setStatus] = useState(params.get('status') ?? ''), [skill, setSkill] = useState(''), [level, setLevel] = useState(''), [page, setPage] = useState(1)
 const [importOpen, setImportOpen] = useState(false), [editor, setEditor] = useState<{ draft?: CertificateDraft; previous?: CertificateDefinition } | null>(null)
 const [detail, setDetail] = useState<Row | null>(null)
 const [busy, setBusy] = useState(false), [batchOpen, setBatchOpen] = useState(false), [error, setError] = useState('')
 const [batchExpert, setBatchExpert] = useState(''), [batchSkill, setBatchSkill] = useState(''), [batchSearch, setBatchSearch] = useState('')
 const [batchSelected, setBatchSelected] = useState<string[]>([]), [batchViewed, setBatchViewed] = useState<ReadonlySet<string>>(() => new Set())
 const [rejectTarget, setRejectTarget] = useState<CertificateDraft | null>(null), [rejectReason, setRejectReason] = useState('')
 const mutation = useRef(false)
 const data = query.data
 const refresh = () => void client.invalidateQueries({ queryKey: ['certificate-authoring'] })
 const publishedIds = new Set(data?.published.map(p => p.id))
 const states: Record<string, string> = { DRAFT: copy('Draft', 'Bản nháp'), SUBMITTED: copy('Pending review', 'Chờ duyệt'), REJECTED: copy('Rejected', 'Bị từ chối'), PUBLISHING: copy('Approved · publishing', 'Đã duyệt · đang phát hành'), PUBLISH_FAILED: copy('Action needed', 'Cần xử lý'), PUBLISHED: copy('Published', 'Đã phát hành'), SUPERSEDED: copy('Previous version', 'Bản trước') }
 const draftDefinitionIds = new Set(data?.drafts.map(d => d.definitionId).filter(Boolean))
 const rows: Row[] = (data?.drafts ?? []).map(d => ({ id: d.id, name: d.input.name, skillId: d.input.skillId, skillName: d.skillName, level: d.input.knowledgeLevel, state: d.state === 'PUBLISHED' && !publishedIds.has(d.definitionId ?? '') ? 'SUPERSEDED' : d.state, input: d.input, author: d.authorId, version: String(data?.published.find(p => p.id === d.definitionId)?.version ?? d.revision), draft: d }))
 for (const p of data?.published ?? []) if (!draftDefinitionIds.has(p.id)) rows.push({ id: p.id, name: p.name, skillId: p.skillId, skillName: p.skillName, level: p.knowledgeLevel, state: 'PUBLISHED', input: { skillId: p.skillId, knowledgeLevel: p.knowledgeLevel, name: p.name, description: p.description ?? '', referenceUrl: p.referenceUrl, expectedSkillVersion: p.skillVersion, replacesDefinitionId: p.id }, author: p.authoredBy, version: p.version, published: p })
 rows.sort((a, b) => Number(b.state === 'SUBMITTED') - Number(a.state === 'SUBMITTED') || a.name.localeCompare(b.name, language))
 const filtered = rows.filter(r => (!status || r.state === status) && (!skill || r.skillId === skill) && (!level || r.level === level) && `${r.name} ${r.id} ${r.skillName}`.toLowerCase().includes(search.toLowerCase()))
 const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / 10))), visible = filtered.slice((currentPage - 1) * 10, currentPage * 10)
 const pending = rows.filter(r => r.draft && r.state === 'SUBMITTED')
 const batchVisible = pending.filter(r => (!batchExpert || r.author === batchExpert) && (!batchSkill || r.skillId === batchSkill) && `${r.name} ${r.id}`.toLowerCase().includes(batchSearch.trim().toLowerCase())).sort((a, b) => a.skillName.localeCompare(b.skillName, language) || a.name.localeCompare(b.name, language))
 const linkId = params.get('certificate'), linkStatus = params.get('status'), [appliedLink, setAppliedLink] = useState('')
 if (query.data && linkId && appliedLink !== linkId) {
  const d = query.data.drafts.find(d => d.id === linkId)
  if (d) { setDetail({ id: d.id, name: d.input.name, skillId: d.input.skillId, skillName: d.skillName, level: d.input.knowledgeLevel, state: d.state, input: d.input, author: d.authorId, version: String(data?.published.find(p => p.id === d.definitionId)?.version ?? d.revision), draft: d }); setAppliedLink(linkId) }
 }
 const [previousStatusLink, setPreviousStatusLink] = useState(linkStatus)
 if (previousStatusLink !== linkStatus) { setPreviousStatusLink(linkStatus); if (linkStatus) { setStatus(linkStatus); setPage(1) } }
 // L&D must open the exact revision before deciding; the server records that view and rejects unviewed decisions.
 const markViewed = useCallback((draft: CertificateDraft) => markCertificateViewed(draft).catch(() => undefined), [])
 const onBatchView = useCallback((id: string) => {
  setBatchViewed(prev => prev.has(id) ? prev : new Set(prev).add(id))
  const draft = data?.drafts.find(d => d.id === id && d.state === 'SUBMITTED')
  if (draft) void markViewed(draft)
 }, [data, markViewed])
 async function decide(drafts: CertificateDraft[], decision: 'APPROVE' | 'REJECT', reason = '') {
  if (mutation.current || !drafts.length || drafts.length > 100) return false
  mutation.current = true; setBusy(true); setError('')
  try {
   for (const draft of drafts) await markCertificateViewed(draft)
   await decideCertificates(drafts.map(d => ({ id: d.id, revision: d.revision, decision, reason })))
   toast({ variant: 'success', description: decision === 'REJECT' ? copy('Certificate returned to the Expert.', 'Đã trả chứng chỉ về cho Expert.') : copy(`${drafts.length} certificate(s) approved. Publication is being completed.`, `Đã duyệt ${drafts.length} chứng chỉ. Hệ thống đang hoàn tất phát hành.`) })
   const done = new Set(drafts.map(d => d.id)); setBatchSelected(prev => prev.filter(id => !done.has(id)))
   refresh(); return true
  } catch (e) { const message = e instanceof Error ? e.message : String(e); setError(message); toast({ variant: 'destructive', description: message }); refresh(); return false }
  finally { mutation.current = false; setBusy(false) }
 }
 function open(r: Row) { setDetail(r); setError('') }
 const shownDetail = detail ? rows.find(r => r.id === detail.id) ?? detail : null
 const statusBadge = (state: string) => <StatusBadge tone={statusTone(state)}>{states[state] ?? state}</StatusBadge>
 const versionLabel = (r: Row) => r.published || data?.published.some(p => p.id === r.draft?.definitionId) ? copy('Published version', 'Phiên bản đã phát hành') : copy('Content revision', 'Phiên bản nội dung')
 const person = (id: string) => data?.experts.find(e => e.id === id)?.name ?? id
 if (query.isPending) return <>{renderHeader?.()}<PageLoader /></>
 if (query.isError || !data || data.manager !== manager) return <>{renderHeader?.()}<Card><CardContent className="space-y-4 pt-6"><p role="alert">{query.error instanceof Error ? query.error.message : copy('Certificate access unavailable.', 'Không thể truy cập chứng chỉ.')}</p><Button onClick={() => void query.refetch()}>{copy('Retry', 'Thử lại')}</Button></CardContent></Card></>
 const headerActions = !manager ? <div className="flex flex-wrap items-center gap-2">
   <Button variant="outline" size="sm" leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />} onClick={() => setImportOpen(true)} className="border border-primary/20 bg-secondary font-semibold text-primary shadow-2xs hover:bg-secondary/80">{copy('Import certificates', 'Nhập chứng chỉ')}</Button>
   <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={() => setEditor({})} className="font-semibold shadow-2xs">{copy('Create certificate', 'Tạo chứng chỉ')}</Button>
  </div> : undefined
 return <div className="space-y-6">
  {renderHeader ? renderHeader(headerActions) : headerActions}

  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
   <StatCard title={copy('Total certificates', 'Tổng chứng chỉ')} value={rows.filter(r => r.state !== 'SUPERSEDED').length} variant="gradient" icon={<Award className="h-4 w-4 text-primary" aria-hidden="true" />} valueClassName="text-primary" description={copy('Across your workspace', 'Trong tổ chức')} />
   <StatCard title={copy('Published certificates', 'Chứng chỉ đã phát hành')} value={data.published.length} variant="gradient" icon={<CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />} valueClassName="text-success" description={copy('Available for new pathways', 'Dùng cho pathway tạo mới')} />
   <StatCard title={copy('Pending review', 'Chờ duyệt')} value={rows.filter(r => r.state === 'SUBMITTED').length} variant="gradient" icon={<Clock className="h-4 w-4 text-warning" aria-hidden="true" />} valueClassName="text-warning" className="cursor-pointer hover:border-warning" role="button" tabIndex={0} onClick={() => { setStatus('SUBMITTED'); setPage(1) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStatus('SUBMITTED'); setPage(1) } }} description={copy('Click to filter pending review', 'Bấm để lọc các mục chờ duyệt')} />
   <StatCard title={copy('Micro-skills covered', 'Skill đã có chứng chỉ')} value={new Set(data.published.map(d => d.skillId)).size} variant="gradient" icon={<Layers className="h-4 w-4 text-primary" aria-hidden="true" />} valueClassName="text-primary" description={copy('Skills in the certificate catalog', 'Skill trong danh mục chứng chỉ')} />
  </div>
  {navigation}
  {evidenceReview ?? <Card className="overflow-hidden"><CardHeader className="border-b border-border p-4"><div className="flex flex-col gap-3"><div><CardTitle className="flex items-center gap-2"><Award className="size-4 text-primary" aria-hidden="true" />{copy('Certificate Directory', 'Danh mục chứng chỉ')}</CardTitle><CardDescription>{copy('Browse certificates by MicroSkill, track revisions, and manage review status.', 'Tra cứu chứng chỉ theo MicroSkill, theo dõi phiên bản và trạng thái duyệt.')}</CardDescription></div>
   <div className="flex flex-wrap items-end gap-2.5 pt-1">
    <div className="min-w-[180px] max-w-xs flex-1"><FormField label={copy('Search name or ID', 'Tìm theo tên hoặc ID')}><Input className="h-8 bg-card text-xs" leftIcon={<Search className="size-3.5" />} value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder={copy('Search name or ID…', 'Tìm theo tên hoặc ID…')} /></FormField></div>
    <div className="w-40"><FormField label={copy('Status', 'Trạng thái')}><Select size="sm" aria-label={copy('Status', 'Trạng thái')} value={status} onChange={v => { setStatus(v); setPage(1) }} options={[{ value: '', label: copy('All', 'Tất cả') }, ...Object.entries(states).map(([value, label]) => ({ value, label }))]} /></FormField></div>
    <div className="w-40"><FormField label={copy('Knowledge level', 'Mức kiến thức')}><Select size="sm" aria-label={copy('Knowledge level', 'Mức kiến thức')} value={level} onChange={v => { setLevel(v); setPage(1) }} options={[{ value: '', label: copy('All', 'Tất cả') }, ...['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'].map(value => ({ value, label: t('knowledgeLevel.' + value) }))]} /></FormField></div>
    <div className="w-52"><FormField label={copy('Skill', 'Kỹ năng')}><Combobox size="sm" clearable={false} aria-label={copy('Skill', 'Kỹ năng')} value={skill} onChange={v => { setSkill(v); setPage(1) }} options={[{ value: '', label: copy('All', 'Tất cả') }, ...data.skills.map(s => ({ value: s.skillId, label: s.skillName }))]} placeholder={copy('All', 'Tất cả')} searchPlaceholder={copy('Search skill…', 'Tìm kỹ năng…')} emptyMessage={copy('No matching skill.', 'Không tìm thấy kỹ năng.')} /></FormField></div>
    {(search || status || level || skill) && <Button variant="ghost" size="sm" className="mb-0.5 h-8 px-2 text-xs text-muted-foreground hover:text-foreground" onClick={() => { setSearch(''); setStatus(''); setLevel(''); setSkill(''); setPage(1) }}>{copy('Clear filters', 'Xoá bộ lọc')}</Button>}
    <div className="ml-auto flex shrink-0 items-center gap-2 pb-0.5">
     {manager && pending.length > 0 && <Button size="sm" variant="outline" className="h-8 gap-1.5 border-primary/30 bg-secondary/40 font-medium text-primary hover:bg-secondary" disabled={busy} onClick={() => { setBatchExpert(''); setBatchSkill(''); setBatchSearch(''); setBatchSelected(pending.map(r => r.id)); setBatchViewed(new Set()); setError(''); setBatchOpen(true) }}><CheckCheck className="size-4" aria-hidden="true" />{copy('Batch approve', 'Duyệt hàng loạt')} ({pending.length})</Button>}
     <Button variant="outline" size="icon" className="size-8" aria-label={copy('Refresh', 'Tải lại')} title={copy('Refresh', 'Tải lại')} onClick={refresh}><RefreshCw className="size-4" aria-hidden="true" /></Button>
    </div>
   </div></div>
  </CardHeader><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-left text-body-sm"><thead className="bg-muted/40 text-xs uppercase text-muted-foreground"><tr>{[copy('Certificate', 'Chứng chỉ'), copy('Responsible Expert', 'Expert phụ trách'), 'MicroSkill', copy('Knowledge level', 'Mức kiến thức'), copy('Reference URL', 'URL tham chiếu'), copy('Status', 'Trạng thái'), copy('Actions', 'Thao tác')].map(h => <th key={h} className="px-3 py-3 font-semibold last:text-right">{h}</th>)}</tr></thead>
   <tbody className="divide-y divide-border">{visible.map(r => <tr key={r.id} className="hover:bg-muted/20">
    <td className="min-w-64 px-3 py-4"><p className="font-semibold">{r.name}</p><CopyableId code={r.id} compact vi={vi} entity={copy('certificate ID', 'mã chứng chỉ')} /><Badge variant="outline" className="mt-2 text-primary">{versionLabel(r)} {r.version}</Badge></td><td className="max-w-48 break-words px-3 py-4">{person(r.author)}</td><td className="px-3 py-4">{r.skillName}</td><td className="px-3 py-4">{t('knowledgeLevel.' + r.level)}</td><td className="max-w-52 px-3 py-4"><a className="whitespace-nowrap font-medium text-primary underline" href={r.input.referenceUrl} target="_blank" rel="noopener noreferrer">{new URL(r.input.referenceUrl).hostname}</a></td>
    <td className="px-3 py-4">{statusBadge(r.state)}</td><td className="px-3 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="icon" aria-label={copy('View certificate', 'Xem chứng chỉ')} onClick={() => open(r)}><Eye size={16} className="text-primary" /></Button>{!manager && (r.published || r.draft?.state === 'PUBLISHED' && publishedIds.has(r.draft.definitionId ?? '') || r.draft && ['DRAFT', 'REJECTED', 'PUBLISH_FAILED'].includes(r.state) && r.author === identity?.accountId) && <Button variant="outline" size="icon" aria-label={copy('Edit certificate', 'Sửa chứng chỉ')} onClick={() => setEditor(r.draft && r.state !== 'PUBLISHED' ? { draft: r.draft } : { previous: data.published.find(p => p.id === (r.draft?.definitionId ?? r.id)) })}><Pencil size={16} /></Button>}</div></td>
   </tr>)}{!visible.length && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">{copy('No certificates match your filters.', 'Không có chứng chỉ phù hợp bộ lọc.')}</td></tr>}</tbody></table></div>
   <div className="border-t border-border p-4"><Pagination currentPage={currentPage} totalPages={Math.max(1, Math.ceil(filtered.length / 10))} totalItems={filtered.length} pageSize={10} onPageChange={setPage} locale={vi ? 'vi' : 'en'} /></div>
  </CardContent></Card>}
  {importOpen && <CertificateImportDialog onClose={() => setImportOpen(false)} onSubmitted={refresh} />}
  {editor && <CertificateEditor directory={data} {...editor} onClose={() => setEditor(null)} onSubmitted={refresh} />}
  {shownDetail && <Dialog open onOpenChange={v => { if (!v) setDetail(null) }} size="wide" className="module-management-dialog max-w-3xl" ariaLabel={copy('Certificate details', 'Chi tiết chứng chỉ')}>
   <DialogHeader className="border-b border-border pb-4"><DialogTitle className="text-lg font-semibold"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><Award className="size-5" /></span>{copy('Certificate details', 'Chi tiết chứng chỉ')}</DialogTitle><p className="text-sm text-foreground">{copy('Certificate content and publication information', 'Nội dung chứng chỉ và thông tin phát hành')}</p></DialogHeader>
   <DialogBody className="space-y-4 px-1 py-1"><section className="rounded-xl border border-border bg-card p-4"><CertificateFacts input={shownDetail.input} skillName={shownDetail.skillName} version={shownDetail.version} versionLabel={versionLabel(shownDetail)} status={statusBadge(shownDetail.state)} /></section>
    {shownDetail.state === 'PUBLISHING' && <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm font-medium">{copy('L&D has approved this certificate. Publication is in progress; it becomes available when the status is Published.', 'L&D đã duyệt chứng chỉ. Hệ thống đang phát hành; chứng chỉ sẽ khả dụng khi trạng thái chuyển thành Đã phát hành.')}</p>}
    {shownDetail.input.replacesDefinitionId && <section className="space-y-2 rounded-xl border border-primary/40 bg-secondary/40 p-4"><h3 className="font-semibold text-primary">{copy('Replaces a certificate for new pathways', 'Thay thế chứng chỉ cho lộ trình mới')}</h3><p className="text-xs font-semibold text-foreground">{copy('Original certificate', 'Chứng chỉ gốc')}</p><p className="font-medium">{data.published.find(p => p.id === shownDetail.input.replacesDefinitionId)?.name ?? rows.find(r => r.draft?.definitionId === shownDetail.input.replacesDefinitionId)?.name ?? shownDetail.input.replacesDefinitionId}</p><p className="text-sm text-foreground">{copy('Existing pathways keep the original certificate. This replacement applies only to pathways created after publication.', 'Lộ trình đã tạo giữ nguyên chứng chỉ gốc. Bản thay thế chỉ áp dụng cho lộ trình tạo sau khi phát hành.')}</p></section>}
    {shownDetail.draft?.reason && <p className="rounded-lg border border-destructive/30 p-3 text-destructive">{shownDetail.draft.reason}</p>}
   </DialogBody><DialogFooter>{manager && shownDetail.draft && shownDetail.state === 'SUBMITTED' && <>
    <Button variant="outline" disabled={busy} leftIcon={<XCircle className="size-4 text-destructive" aria-hidden="true" />} onClick={() => { setRejectTarget(shownDetail.draft!); setRejectReason(''); setError('') }}>{copy('Reject', 'Từ chối')}</Button>
    <Button isLoading={busy} disabled={busy} onClick={() => void decide([shownDetail.draft!], 'APPROVE').then(ok => { if (ok) setDetail(null) })}>{copy('Approve and publish', 'Duyệt và phát hành')}</Button>
   </>}<Button variant="outline" onClick={() => setDetail(null)}>{copy('Close', 'Đóng')}</Button></DialogFooter>
  </Dialog>}
  {batchOpen && <BatchReviewDialog<Row>
   open
   onOpenChange={v => { if (!v) setBatchOpen(false) }}
   title={copy('Batch approve certificates', 'Duyệt hàng loạt chứng chỉ')}
   description={copy('Open each certificate in the preview to review it. Approving with unopened certificates selected asks for confirmation.', 'Mở từng chứng chỉ ở khung xem trước để duyệt. Nếu còn chứng chỉ chưa mở xem, hệ thống sẽ hỏi xác nhận trước khi duyệt.')}
   items={batchVisible}
   getId={r => r.id}
   renderRow={r => ({ title: r.name, meta: `${t('knowledgeLevel.' + r.level)} · ${person(r.author)}`, aside: <Badge variant="outline" className="shrink-0 font-mono text-[10px] text-primary">v{r.draft?.revision ?? r.version}</Badge> })}
   groupBy={r => ({ key: r.skillId, label: r.skillName })}
   renderPreview={r => <div className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
     <div className="min-w-0"><p className="break-words font-semibold text-foreground">{r.name}</p><CopyableId code={r.id} compact vi={vi} entity={copy('certificate ID', 'mã chứng chỉ')} /></div>
     <div className="flex shrink-0 gap-2">
      <Button size="sm" variant="outline" disabled={busy} leftIcon={<XCircle className="size-4 text-destructive" aria-hidden="true" />} onClick={() => { setRejectTarget(r.draft!); setRejectReason(''); setError('') }}>{copy('Reject', 'Từ chối')}</Button>
      <Button size="sm" variant="outline" disabled={busy} leftIcon={<CheckCircle2 className="size-4 text-success" aria-hidden="true" />} onClick={() => void decide([r.draft!], 'APPROVE')}>{copy('Approve this certificate', 'Duyệt chứng chỉ này')}</Button>
     </div>
    </div>
    <section className="rounded-xl border border-border bg-card p-4"><CertificateFacts input={r.input} skillName={r.skillName} version={r.version} versionLabel={versionLabel(r)} status={statusBadge(r.state)} /></section>
    {r.input.replacesDefinitionId && <section className="space-y-1 rounded-xl border border-primary/40 bg-secondary/40 p-4 text-sm"><p className="font-semibold text-primary">{copy('Replaces a certificate for new pathways', 'Thay thế chứng chỉ cho lộ trình mới')}</p><p>{data.published.find(p => p.id === r.input.replacesDefinitionId)?.name ?? r.input.replacesDefinitionId}</p><p className="text-muted-foreground">{copy('Existing pathways keep the original certificate.', 'Lộ trình đã tạo giữ nguyên chứng chỉ gốc.')}</p></section>}
   </div>}
   selectedIds={batchSelected}
   onSelectedChange={setBatchSelected}
   viewedIds={batchViewed}
   onView={onBatchView}
   busy={busy}
   filters={<div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
    <div className="col-span-2 lg:col-span-1"><Input className="h-8 bg-card text-xs" aria-label={copy('Search certificates in batch', 'Tìm chứng chỉ trong lô duyệt')} leftIcon={<Search className="size-3.5" />} placeholder={copy('Search name or ID…', 'Tìm theo tên hoặc ID…')} value={batchSearch} onChange={e => setBatchSearch(e.target.value)} /></div>
    <Select size="sm" aria-label={copy('Filter by expert', 'Lọc theo chuyên gia')} value={batchExpert} onChange={setBatchExpert} options={[{ value: '', label: copy('All experts', 'Tất cả chuyên gia') }, ...data.experts.map(e => ({ value: e.id, label: e.name }))]} />
    <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><Combobox size="sm" clearable={false} aria-label={copy('Filter by skill', 'Lọc theo kỹ năng')} value={batchSkill} onChange={setBatchSkill} options={[{ value: '', label: copy('All skills', 'Tất cả kỹ năng') }, ...data.skills.map(s => ({ value: s.skillId, label: s.skillName }))]} placeholder={copy('All skills', 'Tất cả kỹ năng')} searchPlaceholder={copy('Search skill…', 'Tìm kỹ năng…')} emptyMessage={copy('No matching skill.', 'Không tìm thấy kỹ năng.')} /></div>
     {(batchSearch || batchExpert || batchSkill) && <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2 text-xs text-muted-foreground" onClick={() => { setBatchSearch(''); setBatchExpert(''); setBatchSkill('') }}>{copy('Clear filters', 'Xoá bộ lọc')}</Button>}</div>
   </div>}
   alert={error && !rejectTarget ? <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</p> : undefined}
   approveLabel={busy ? copy('Approving…', 'Đang duyệt…') : copy('Approve', 'Duyệt')} allowUnviewed
   onApprove={ids => { const drafts = batchVisible.filter(r => ids.includes(r.id)).map(r => r.draft!); if (drafts.length > 100) { setError(copy('Approve at most 100 certificates at once.', 'Duyệt tối đa 100 chứng chỉ mỗi lần.')); return } void decide(drafts, 'APPROVE').then(ok => { if (ok && drafts.length === pending.length) setBatchOpen(false) }) }}
   labels={{
    list: copy('Certificates awaiting approval', 'Chứng chỉ chờ duyệt'),
    selectAll: copy('Select all shown', 'Chọn tất cả đang hiển thị'),
    selectGroup: group => copy(`Select all in ${group}`, `Chọn tất cả trong ${group}`),
    selectItem: title => copy(`Select ${title}`, `Chọn ${title}`),
    viewed: copy('Reviewed', 'Đã xem'),
    notViewed: copy('Not reviewed yet', 'Chưa xem'),
    summary: (selected, viewed) => copy(`${selected} selected · ${viewed}/${selected} reviewed`, `Đã chọn ${selected} · Đã xem ${viewed}/${selected}`),
    unviewedHint: count => copy(`${count} selected certificate(s) not opened yet.`, `${count} chứng chỉ đã chọn chưa mở xem.`),
    nextUnviewed: copy('Open next unreviewed', 'Mở chứng chỉ chưa xem tiếp theo'),
    confirmTitle: copy('Some certificates are not reviewed yet', 'Còn chứng chỉ chưa xem'),
    confirmUnviewed: (n, total) => copy(`${n} of ${total} selected certificate(s) have not been opened. Approving publishes them without review.`, `${n}/${total} chứng chỉ đã chọn chưa được mở xem. Nếu duyệt, các chứng chỉ này sẽ được phát hành mà chưa qua xem xét.`),
    confirmAcknowledge: copy('I take responsibility for approving the unopened certificates too.', 'Tôi chịu trách nhiệm duyệt cả các chứng chỉ chưa mở xem.'),
    confirmOnlyViewed: (_ready, n) => copy(`${n} selected certificate(s) have not been opened.`, `${n} chứng chỉ đã chọn chưa được mở xem.`),
    backToReview: copy('Review remaining', 'Xem các chứng chỉ còn lại'),
    emptyPreview: copy('Select a certificate to preview it.', 'Chọn một chứng chỉ để xem trước.'),
    empty: copy('No pending certificates match these filters.', 'Không có chứng chỉ chờ duyệt phù hợp bộ lọc.'),
    loading: copy('Loading…', 'Đang tải…'),
    cancel: copy('Close', 'Đóng'),
   }}
  />}
  {rejectTarget && <Dialog open onOpenChange={v => { if (!v && !busy) setRejectTarget(null) }} ariaLabel={copy('Reject certificate', 'Từ chối chứng chỉ')}>
   <DialogHeader className="border-b border-border pb-4"><DialogTitle className="text-lg font-semibold"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><Award className="size-5" /></span>{copy('Reject certificate', 'Từ chối chứng chỉ')}</DialogTitle><p className="break-words text-[length:var(--text-body-sm)] text-muted-foreground">{rejectTarget.input.name}</p></DialogHeader>
   <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (!rejectReason.trim()) return; void decide([rejectTarget], 'REJECT', rejectReason.trim()).then(ok => { if (ok) { setRejectTarget(null); setDetail(null) } }) }}>
    <FormField label={copy('Reason sent to the Expert', 'Lý do gửi cho Expert')}><textarea required maxLength={2000} rows={4} disabled={busy} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-[length:var(--text-body-sm)] focus:outline-none focus:ring-2 focus:ring-primary" value={rejectReason} onChange={e => setRejectReason(e.target.value)} /></FormField>
    {error && <p role="alert" className="text-[length:var(--text-body-sm)] text-destructive">{error}</p>}
    <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setRejectTarget(null)}>{copy('Cancel', 'Hủy')}</Button><Button type="submit" variant="destructive" isLoading={busy} disabled={busy || !rejectReason.trim()}>{copy('Reject', 'Từ chối')}</Button></DialogFooter>
   </form>
  </Dialog>}

 </div>
}
