import { useContext, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { History, RefreshCw, ArrowUpRight, ArrowLeft, CalendarClock } from 'lucide-react'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Card, CardContent, CardHeader } from '../../../shared/components/ui/Card'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { EmptyState } from '../../../shared/components/ui/EmptyState'
import { LoadingCard } from '../../../shared/components/ui/LoadingCard'
import { AssessmentResultOverview } from './AssessmentResultOverview'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { attemptPath, readHistory, readModuleHistory, startCommand, type BaselineAttempt, type BaselineCommand, type BaselineResult, type BaselineError } from './baselineApi'
import { RolePathwayRequest } from '../target-roles/RolePathwayRequest'

export function BaselineResultPanel({ result, locked, run, error }: { result: BaselineResult; error?: BaselineError | null; locked: boolean; run: (command: BaselineCommand) => Promise<void> }) {
  const { t, language } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
  return <Card className="overflow-hidden">
    <CardContent className="space-y-6 p-4 sm:p-6">
      <AssessmentResultOverview result={result} />
      <section className="space-y-4 rounded-lg border border-border bg-background p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading level={3} size="subsection" className="flex items-center gap-2"><CalendarClock size={18} className="text-primary" aria-hidden="true" />{copy('Attempt details', 'Thông tin lượt làm')}</Heading>
          <Badge variant="outline" className="bg-card">{result.finishReason === 'DEADLINE' ? copy('Time expired', 'Hết giờ') : copy('Submitted', 'Đã nộp bài')}</Badge>
        </div>
        <dl className="grid gap-4 text-body-sm sm:grid-cols-2">
          <div className="space-y-1"><dt className="text-caption text-muted-foreground">{copy('Started', 'Bắt đầu')}</dt><dd className="font-semibold tabular-nums"><time dateTime={result.startedAt}>{new Date(result.startedAt).toLocaleString(vi ? 'vi-VN' : 'en-GB')}</time></dd></div>
          <div className="space-y-1"><dt className="text-caption text-muted-foreground">{copy('Finished', 'Kết thúc')}</dt><dd className="font-semibold tabular-nums"><time dateTime={result.finishedAt}>{new Date(result.finishedAt).toLocaleString(vi ? 'vi-VN' : 'en-GB')}</time></dd></div>
        </dl>
        <Text variant="caption" className="mt-2">{result.finishReason === 'DEADLINE' ? copy('Time expired. Unanswered questions received no points.', 'Hết giờ. Câu chưa trả lời không được tính điểm.') : copy('Submitted by you.', 'Bạn đã nộp bài.')}</Text>
      </section>
      <div className="space-y-3 border-t border-border pt-4">
        {result.previousAttemptId && <Link className="inline-block text-body-sm text-primary underline" to={attemptPath(result.previousAttemptId)}>{copy('Previous attempt', 'Lượt làm trước')}</Link>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" size="sm" disabled={locked} onClick={() => void run(startCommand(result.target, result.purpose, result.id))}>{copy('Retake assessment', 'Làm lại bài đánh giá')}</Button>
          {result.purpose === 'SKILL_ASSESSMENT' && <Link className={buttonVariants({ variant: 'primary', size: 'sm', className: 'gap-2' })} to="/employee/pathway?view=role"><ArrowLeft size={15} aria-hidden="true" />{copy('Back to pathway', 'Trở về lộ trình')}</Link>}
          {result.purpose === 'BASELINE' && result.target.selectionId && <RolePathwayRequest key={result.target.selectionId} selectionId={result.target.selectionId} disabled={locked} />}
        </div>
        {error && <Text role="alert" variant="body-sm" tone="destructive" className="rounded-md border border-destructive/30 bg-destructive/5 p-3">{t('employeeBaseline.errors.' + error.code, t('employeeBaseline.requestError'))}</Text>}
      </div>
    </CardContent>
  </Card>
}
export interface ModuleHistoryScope { moduleId: string; moduleRevision: number; title: string }
export function BaselineHistory({ module }: { module?: ModuleHistoryScope } = {}) {
  const session = useContext(WorkspaceSessionContext), identity = session?.identity
  const [params] = useSearchParams()
  return <OwnedBaselineHistory key={(identity?.organizationId ?? '') + ':' + (identity?.accountId ?? '') + ':' + (module?.moduleId ?? '') + ':' + (module?.moduleRevision ?? '') + ':' + (module ? '' : params.get('purpose') ?? '')} module={module} />
}
function OwnedBaselineHistory({ module }: { module?: ModuleHistoryScope }) {
  const { t, language } = useTranslation(), tr = (key: string) => t('employeeBaseline.' + key), vi = language === 'vi'
  const moduleId = module?.moduleId, moduleRevision = module?.moduleRevision
  const [items, setItems] = useState<BaselineAttempt[]>([]), [error, setError] = useState(false), [loading, setLoading] = useState(true), [reload, setReload] = useState(0)
  const [page, setPage] = useState(0)
  const [params, setParams] = useSearchParams()
  const requestedPurpose = params.get('purpose')
  const purpose = module ? 'SKILL_ASSESSMENT' : requestedPurpose === 'BASELINE' || requestedPurpose === 'SKILL_ASSESSMENT' ? requestedPurpose : undefined
  useEffect(() => {
    const controller = new AbortController()
    void (moduleId && moduleRevision !== undefined ? readModuleHistory(moduleId, moduleRevision, controller.signal, page) : readHistory(controller.signal, page, purpose)).then(value => { if (!controller.signal.aborted) setItems(value) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [reload, page, moduleId, moduleRevision, purpose])
  return <Card className="overflow-hidden border-primary/20"><CardHeader className="border-b border-primary/20 bg-secondary/40 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><Heading level={2} size="card" className="flex items-center gap-2"><History size={17} className="text-primary" aria-hidden="true" />{module ? (vi ? 'Lịch sử đánh giá: ' : 'Assessment history: ') + module.title : tr('history')}</Heading>
    <div className="flex flex-wrap items-center gap-3">{!module && <Combobox size="sm" clearable={false} className="w-full sm:w-64" aria-label={vi ? 'Loại bài đánh giá' : 'Assessment type'} value={purpose ?? 'ALL'}
      customTriggerLabel={(vi ? 'Loại: ' : 'Type: ') + (purpose === 'BASELINE' ? (vi ? 'Đánh giá đầu vào' : 'Baseline') : purpose === 'SKILL_ASSESSMENT' ? (vi ? 'Đánh giá kỹ năng' : 'Skill Assessment') : (vi ? 'Tất cả' : 'All'))}
      searchPlaceholder={vi ? 'Tìm loại bài đánh giá...' : 'Search assessment types...'} emptyMessage={vi ? 'Không tìm thấy kết quả.' : 'No options found.'}
      options={[{value:'ALL',label:vi?'Tất cả':'All'},{value:'BASELINE',label:vi?'Đánh giá đầu vào':'Baseline'},{value:'SKILL_ASSESSMENT',label:vi?'Đánh giá kỹ năng':'Skill Assessment'}]}
      onChange={value => { const next = new URLSearchParams(params); if(value === 'ALL') next.delete('purpose'); else next.set('purpose', value); setPage(0); setParams(next, { replace: true }) }} />}
    <Button variant="primary" size="sm" className="font-semibold" disabled={loading} leftIcon={<RefreshCw size={14} aria-hidden="true" />} onClick={() => { setLoading(true); setError(false); setItems([]); setReload(value => value + 1) }}>{tr('refresh')}</Button></div></div></CardHeader><CardContent className="space-y-3 p-5">
    {loading ? <LoadingCard label={tr('loading')} /> : error ? <Text variant="body-sm" tone="destructive" role="alert">{tr('historyError')}</Text> : items.length === 0 ? <EmptyState bordered={false} title={module ? (vi ? 'Chưa có lượt đánh giá cho module này' : 'No assessments for this module yet') : tr('emptyHistory')} description={module ? undefined : tr('historyEmptyHint')}
      action={<Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/employee/upskilling?tab=roles">{tr('backToStart')}</Link>} />
      : <ul className="space-y-3">{items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-background/60 p-4"><div className="min-w-0 space-y-2">
        <Link className="break-words font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline" to={attemptPath(item.id)}>{item.target.selectionId ? `${item.roleName} · ${item.levelName}` : item.groups.find(g => g.role === 'MAIN')?.skillName}</Link>
        <div className="flex flex-wrap gap-2"><Badge variant="outline">{item.purpose === 'BASELINE' ? (vi ? 'Đánh giá đầu vào' : 'Baseline') : (vi ? 'Đánh giá kỹ năng' : 'Skill Assessment')}</Badge><Badge variant={item.state === 'IN_PROGRESS' ? 'warning' : 'success'}>{item.state === 'IN_PROGRESS' ? (vi ? 'Đang làm' : 'In progress') : (vi ? 'Đã kết thúc' : 'Finished')}</Badge></div>
        <Text variant="caption" className="text-muted-foreground"><time dateTime={item.finishedAt ?? item.startedAt}>{new Date(item.finishedAt ?? item.startedAt).toLocaleString(vi ? 'vi-VN' : 'en-GB')}</time></Text>
      </div><Link className={buttonVariants({ variant: 'primary', size: 'sm', className: 'gap-2 font-semibold' })} to={attemptPath(item.id)}>{t('baselineUi.viewResult')}<ArrowUpRight size={14} aria-hidden="true" /></Link></li>)}</ul>}
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" disabled={loading || page === 0} onClick={() => { setLoading(true); setError(false); setPage(value => value - 1) }}>{vi ? 'Mới hơn' : 'Newer'}</Button>
      <Button variant="outline" disabled={loading || items.length < 20} onClick={() => { setLoading(true); setError(false); setPage(value => value + 1) }}>{vi ? 'Cũ hơn' : 'Older'}</Button></div>
  </CardContent></Card>
}
