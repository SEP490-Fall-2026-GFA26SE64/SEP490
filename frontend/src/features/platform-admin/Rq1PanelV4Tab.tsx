import * as React from 'react'
import { AlertTriangle, CheckCircle2, Database, Download, FileSpreadsheet, RotateCcw, Scale, SearchCheck, Upload } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../shared/components/ui/Card'
import { Button } from '../../shared/components/ui/Button'
import { Badge } from '../../shared/components/ui/Badge'
import { StatCard } from '../../shared/components/ui/StatCard'
import { Select } from '../../shared/components/ui/Select'
import { PageLoader } from '../../shared/components/ui/PageLoader'
import { LinearStepper } from '../../shared/components/ui/LinearStepper'
import { useToast } from '../../shared/hooks/useToast'
import { downloadWorkbook } from '../../shared/lib/excelTemplateStyle'
import { cn } from '../../shared/lib/utils'
import {
  fetchBuiltInRq1Catalog,
  parseProfilesFromExcelBuffer,
  parseProfilesFromText,
  RQ1_CATALOG_V02_BASE,
  type Rq1CatalogStore,
} from './rq1BenchmarkEngine'
import { LEVEL_LABEL_VI, type Rq1V3Interval } from './rq1PanelEngine'
import {
  buildSelectionFormWorkbook,
  panelTopFive,
  buildV4AdjudicationWorkbook,
  gapKey,
  gapLabel,
  independenceDeclared,
  pairName,
  levelMatch,
  mergeV4Adjudication,
  parseSelectionForm,
  RQ1_V4_METHOD_NAME,
  RQ1_V4_METHODS,
  RQ1_V4_PAIRS,
  RQ1_V4_PROTOCOL,
  runRq1V4,
  scoreRq1V4,
  selectionAgreement,
  summarizeRq1V4,
  V4_ADJUDICATION_FILE,
  V4_FORM_FILE,
  type Rq1V4ExpertForm,
  type Rq1V4LevelMatch,
  type Rq1V4Method,
  type Rq1V4PairKey,
  type Rq1V4Run,
} from './rq1PanelEngineV4'
import { RQ1_V3_PROFILES_SAMPLE_XLSX, RQ1_V3_PROFILES_URL } from './Rq1PanelV3Tab'

const METHOD_LABEL: Record<Rq1V4Method, { vi: string; en: string }> = {
  G: { vi: 'G · Đồ thị (có cấp độ)', en: 'G · Graph (with levels)' },
  CL: { vi: 'C+ · Nội dung có cấp', en: 'C+ · Content with level' },
  C: { vi: 'C · Nội dung không cấp', en: 'C · Content without level' },
  G0: { vi: 'G0 · Khớp chính xác (tham chiếu)', en: 'G0 · Exact match (reference)' },
  R: { vi: 'R · Ngẫu nhiên', en: 'R · Random' },
}
const MAIN: Rq1V4Method[] = ['G', 'CL', 'C']

type Slot = 'a' | 'b' | 'final'
const INPUT_LABEL: Record<Slot | 'profiles', string> = { profiles: 'v4-profiles-file', a: 'v4-form-a', b: 'v4-form-b', final: 'v4-adjudication' }

const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}%`)
const ci = (x: Rq1V3Interval) => `${x.mean >= 0 ? '+' : ''}${(x.mean * 100).toFixed(1)} [${(x.low * 100).toFixed(1)}; ${(x.high * 100).toFixed(1)}]`

function LevelMatchLine({ name, v, isVi }: { name: string; v: Rq1V4LevelMatch; isVi: boolean }) {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  return (
    <p><span className="font-medium">{name}</span>: {v.rightLevel}/{v.total} {t('đúng cấp', 'right level')} · {v.sameSkillOtherLevel} {t('đúng kỹ năng, sai cấp', 'same skill, other level')} · {v.otherSkill} {t('kỹ năng khác', 'other skill')}</p>
  )
}

export function Rq1PanelV4Tab({ isVi }: { isVi: boolean }) {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  const { toast } = useToast()
  const [catalog, setCatalog] = React.useState<Rq1CatalogStore | null>(null)
  const [run, setRun] = React.useState<Rq1V4Run | null>(null)
  const [profileSource, setProfileSource] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [forms, setForms] = React.useState<Partial<Record<Slot, Rq1V4ExpertForm>>>({})
  const [fileNames, setFileNames] = React.useState<Partial<Record<Slot | 'profiles', string>>>({})
  const [slotErrors, setSlotErrors] = React.useState<Partial<Record<Slot | 'profiles', string>>>({})
  const [basis, setBasis] = React.useState<Slot>('a')
  const [selected, setSelected] = React.useState('')
  const [filters, setFilters] = React.useState({ level: 'ALL', levelGap: 'ALL', differs: false })
  const inputs = { profiles: React.useRef<HTMLInputElement>(null), a: React.useRef<HTMLInputElement>(null), b: React.useRef<HTMLInputElement>(null), final: React.useRef<HTMLInputElement>(null) }

  React.useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const c = await fetchBuiltInRq1Catalog(RQ1_CATALOG_V02_BASE)
        const res = await fetch(RQ1_V3_PROFILES_URL)
        if (!res.ok) throw new Error(t('Không tải được 50 hồ sơ có sẵn.', 'Unable to load the built-in 50 profiles.'))
        const r = runRq1V4(parseProfilesFromText(await res.text(), c), c)
        if (!alive) return
        setCatalog(c)
        setRun(r)
        setSelected(r.profiles[0]?.profileId ?? '')
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scoringForm = forms[basis] ?? forms.final ?? forms.a ?? forms.b ?? null
  const scoringBasis: Slot | null = scoringForm ? (scoringForm === forms.final ? 'final' : scoringForm === forms.a ? 'a' : 'b') : null
  const scores = React.useMemo(() => (run && scoringForm ? scoreRq1V4(run, scoringForm) : null), [run, scoringForm])
  const summary = React.useMemo(() => (run && catalog && scoringForm ? summarizeRq1V4(run, catalog, scoringForm, forms.a && forms.b ? [forms.a, forms.b] : null) : null),
    [run, catalog, scoringForm, forms.a, forms.b])
  const agreement = React.useMemo(() => (run && forms.a && forms.b ? selectionAgreement(run, forms.a, forms.b) : null), [run, forms.a, forms.b])
  const levels = React.useMemo(() => (run && catalog ? levelMatch(run, catalog) : null), [run, catalog])

  if (error) return <Card><CardContent className="py-8 text-sm text-destructive">{error}</CardContent></Card>
  if (!run || !catalog || !levels) return <PageLoader />

  const totalGaps = run.profiles.reduce((s, p) => s + p.gaps.length, 0)
  const levelGaps = run.profiles.reduce((s, p) => s + p.levelGapCount, 0)
  const levelCounts = ['Junior', 'Middle', 'Senior'].map(l => `${run.profiles.filter(p => p.roleLevel === l).length} ${l}`).join(' / ')
  const currentStep = forms.final ? 4 : forms.a || forms.b ? 3 : 2
  const label = (key: string) => gapLabel(catalog, key)
  const codeOf = new Map(run.catalogCodes.map(c => [c.moduleId, c.code]))
  const moduleById = new Map(catalog.modules.map(m => [m.id, m]))
  const bindingOf = new Map(catalog.bindings.map(b => [b.moduleId, b]))

  const clearForms = () => { setForms({}); setFileNames(prev => ({ profiles: prev.profiles })); setSlotErrors({}) }
  const loadProfiles = (r: Rq1V4Run, source: string | null) => {
    setRun(r)
    setProfileSource(source)
    setSelected(r.profiles[0]?.profileId ?? '')
    clearForms()
  }

  const onProfiles = async (file: File | undefined) => {
    if (!file) return
    try {
      const lower = file.name.toLowerCase()
      const parsed = lower.endsWith('.xlsx') || lower.endsWith('.xls')
        ? parseProfilesFromExcelBuffer(await file.arrayBuffer(), catalog)
        : parseProfilesFromText(await file.text(), catalog)
      const r = runRq1V4(parsed, catalog)
      loadProfiles(r, file.name)
      toast({ title: t('Đã nạp file năng lực người học', 'Learner profiles loaded'), description: `${r.profiles.length} ${t('hồ sơ', 'profiles')}` })
    } catch (e) {
      setSlotErrors(prev => ({ ...prev, profiles: e instanceof Error ? e.message : String(e) }))
    }
  }

  const restoreBuiltIn = async () => {
    const res = await fetch(RQ1_V3_PROFILES_URL)
    loadProfiles(runRq1V4(parseProfilesFromText(await res.text(), catalog), catalog), null)
  }

  const onForm = async (slot: Slot, file: File | undefined) => {
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      let form: Rq1V4ExpertForm
      if (slot === 'final') {
        if (!forms.a || !forms.b) throw new Error(t('Cần phiếu của cả hai người trước khi nộp file phân xử.', 'Both reviewer forms are needed before the adjudication file.'))
        form = mergeV4Adjudication(run, forms.a, forms.b, buf)
      } else form = parseSelectionForm(buf, run)
      setForms(prev => {
        const next = { ...prev, [slot]: form }
        if (slot !== 'final') delete next.final
        return next
      })
      setFileNames(prev => ({ ...prev, [slot]: file.name }))
      setSlotErrors(prev => ({ ...prev, [slot]: undefined }))
      if (slot === 'final') setBasis('final')
      else setBasis(b => (forms[b] ? b : slot))
    } catch (e) {
      setSlotErrors(prev => ({ ...prev, [slot]: e instanceof Error ? e.message : String(e) }))
    }
  }

  const clearSlot = (slot: Slot) => {
    setForms(prev => {
      const next = { ...prev }
      delete next[slot]
      if (slot !== 'final') delete next.final
      return next
    })
    setFileNames(prev => ({ ...prev, [slot]: undefined }))
  }

  const SlotCard = ({ slot, title, hint }: { slot: Slot; title: string; hint: string }) => {
    const f = forms[slot]
    const err = slotErrors[slot]
    const disabled = slot === 'final' && !(forms.a && forms.b)
    const picks = f ? f.selections.reduce((s, x) => s + x.moduleIds.length, 0) : 0
    const none = f ? f.selections.filter(x => x.moduleIds.length === 0).length : 0
    return (
      <div className={cn('flex flex-col gap-2 rounded-lg border p-3', f ? 'border-success/40 bg-success/5' : err ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-card')} data-testid={`rq1-v4-slot-${slot}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-foreground">{title}</p>
          {f ? <Badge variant="success"><CheckCircle2 size={12} className="mr-1" />{t('Đã nộp', 'Loaded')}</Badge> : <Badge variant="outline">{t('Chưa nộp', 'Not uploaded')}</Badge>}
        </div>
        {f ? (
          <div className="space-y-1 text-caption text-muted-foreground">
            <p className="truncate" title={fileNames[slot]}>{fileNames[slot]}</p>
            <p><span className="font-semibold text-foreground">{f.reviewerId ?? t('(không có bí danh)', '(no alias)')}</span> · {f.selections.length} {t('lỗ hổng', 'gaps')} · {picks} {t('lượt chọn', 'picks')} · {none} {t('lỗ hổng "Không"', '"none" gaps')} · Top 5: {Object.values(f.top5).reduce((s, x) => s + x.length, 0)} {t('mã', 'codes')}</p>
            {!f.adjudicated && (
              <p className="flex flex-wrap gap-1">
                {f.reviewedOn ? <span>{t('Ngày', 'Date')} {f.reviewedOn}</span> : <span className="inline-flex items-center gap-1 text-foreground"><AlertTriangle size={12} className="text-warning" />{t('Thiếu ngày', 'No date')}</span>}
                {!f.involvement
                  ? <span className="inline-flex items-center gap-1 text-foreground"><AlertTriangle size={12} className="text-warning" />{t('Chưa khai báo tham gia dựng catalog', 'Catalog involvement not declared')}</span>
                  : <span>{t('Tham gia dựng catalog', 'Built catalog')}: {f.involvement}</span>}
                {independenceDeclared(f)
                  ? <span>{t('Cam kết độc lập', 'Independence')}: {f.commitment} · {f.startedAt}–{f.finishedAt}</span>
                  : <span className="inline-flex items-center gap-1 text-foreground" data-testid={`rq1-v4-slot-${slot}-independence`}><AlertTriangle size={12} className="text-warning" />{t('Thiếu cam kết độc lập hoặc giờ bắt đầu/kết thúc', 'Independence commitment or times missing')}</span>}
              </p>
            )}
          </div>
        ) : (
          <p className="text-caption text-muted-foreground">{hint}</p>
        )}
        {err && <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded bg-destructive/10 p-2 text-caption text-destructive" role="alert">{err}</pre>}
        <div className="mt-auto flex flex-wrap gap-2">
          <Button size="sm" variant={f ? 'outline' : 'primary'} disabled={disabled} onClick={() => inputs[slot].current?.click()} data-testid={`rq1-v4-slot-${slot}-upload`}>
            <Upload size={14} className="mr-1.5" />{f ? t('Nộp lại', 'Replace') : t('Nộp file', 'Upload')}
          </Button>
          {f && <Button size="sm" variant="ghost" onClick={() => clearSlot(slot)}>{t('Xóa', 'Clear')}</Button>}
        </div>
      </div>
    )
  }

  // ---- per-profile comparator ----
  const scoreById = new Map((scores ?? []).map(s => [s.profileId, s]))
  const visible = run.profiles.filter(p =>
    (filters.level === 'ALL' || p.roleLevel === filters.level) &&
    (filters.levelGap === 'ALL' || (filters.levelGap === 'YES') === (p.levelGapCount > 0)) &&
    (!filters.differs || (scoreById.get(p.profileId)?.methods.G.gapCoverage ?? 0) !== (scoreById.get(p.profileId)?.methods.CL.gapCoverage ?? 0)))
  const profile = run.profiles.find(p => p.profileId === selected) ?? visible[0] ?? run.profiles[0]
  const sheetIndex = run.profiles.findIndex(p => p.profileId === profile.profileId)
  const profileScore = scoreById.get(profile.profileId)
  const pick = (f: Rq1V4ExpertForm | null | undefined, key: string) => f?.selections.find(s => s.profileId === profile.profileId && s.gapKey === key)?.moduleIds
  const chosen = new Set(profile.gaps.flatMap(g => pick(scoringForm, g.key) ?? []))
  const gTop = new Set(profile.methods.G.flatMap(u => u.moduleIds))
  const cTop = new Set(profile.methods.C.flatMap(u => u.moduleIds))
  const clTop = new Set(profile.methods.CL.flatMap(u => u.moduleIds))

  const Codes = ({ ids, top }: { ids: string[] | undefined; top?: Set<string> }) => {
    if (!ids) return <span className="text-muted-foreground">—</span>
    if (!ids.length) return <span className="text-muted-foreground">{t('Không', 'None')}</span>
    return (
      <span className="flex flex-wrap gap-1">
        {ids.map(id => (
          <span key={id} title={moduleById.get(id)?.title}
            className={cn('inline-flex rounded border px-1.5 py-0.5 text-[11px] font-semibold leading-none', top?.has(id) ? 'border-success/40 bg-success/10 text-success' : 'border-border bg-muted text-foreground')}>
            {codeOf.get(id)}
          </span>
        ))}
      </span>
    )
  }

  const ModuleLine = ({ id }: { id: string }) => {
    const m = moduleById.get(id)
    const b = bindingOf.get(id)
    return (
      <div className={cn('rounded-md px-1.5 py-1 text-sm', chosen.has(id) && 'bg-success/10')}>
        <p className="font-medium leading-snug text-foreground">
          <span className="mr-1 text-caption font-semibold text-muted-foreground">{codeOf.get(id)}</span>{m?.title ?? id}
        </p>
        <p className="text-caption text-muted-foreground">{t('Catalog', 'Catalog')}: {b ? label(gapKey(b.skillId, b.knowledgeLevel)) : '—'}{chosen.has(id) ? ` · ${t('được chuyên gia chọn', 'chosen by the panel')}` : ''}</p>
      </div>
    )
  }

  const basisLabel: Record<Slot, string> = { a: t('Người chấm 1', 'Reviewer 1'), b: t('Người chấm 2', 'Reviewer 2'), final: t('Phiếu cuối (đã phân xử)', 'Final (adjudicated)') }

  return (
    <div className="space-y-4" data-testid="rq1-v4-tab">
      <Card>
        <CardContent className="pt-5">
          <LinearStepper ariaLabel={t('Các bước RQ1 v0.4', 'RQ1 v0.4 steps')} currentStep={currentStep} completedLabel={t('Đã xong', 'Done')}
            steps={[t('Dữ liệu đầu vào', 'Input data'), t('Chuyên gia chọn module', 'Panel picks modules'), t('Phân xử', 'Adjudication'), t('Kết quả', 'Results')]} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card data-testid="rq1-v4-step-input">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Database size={16} className="text-primary" />① {t('Ai nhận gì', 'Who receives what')}</CardTitle>
            <CardDescription>{t(
              'Mọi bên nhận cùng lỗ hổng của người học (kỹ năng – mức còn thiếu), và mỗi phương pháp đề xuất đúng 5 module. G dùng thêm cấp của module và quan hệ tiên quyết. C+ tìm theo nội dung với mục tiêu của đúng mức; C chỉ biết kỹ năng thiếu, không biết mức; cả hai đọc module không có cấp. Chuyên gia thấy mục tiêu nghề nghiệp, yêu cầu của cấp, lỗ hổng và 72 module (mã M01…, không cấp, không kỹ năng), chọn mọi module phù hợp cho từng lỗ hổng, rồi chọn 5 module nên học trước.',
              'Everyone gets the same learner gaps (skill – level) and every method recommends exactly five modules. G also uses module levels and prerequisites. C+ searches content with the outcomes of the gap level; C knows the lacking skills only; both read modules without levels. The panel sees the goal, the level requirements, the gaps and the 72 modules (codes M01…, no level, no skill), picks every suitable module per gap, then the five to learn first.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-semibold text-foreground">
                {profileSource ? `${t('Đang dùng file', 'Using file')}: ${profileSource}` : t('Đang dùng bộ 50 hồ sơ có sẵn (gold50)', 'Using the built-in 50 gold profiles')}
              </p>
              <p className="text-muted-foreground">{run.profiles.length} {t('hồ sơ', 'profiles')} · {levelCounts} · {totalGaps} {t('lỗ hổng', 'gaps')} ({levelGaps} {t('lỗ hổng cấp độ', 'level gaps')}) · {run.catalogCodes.length} module · catalog {run.catalogContentVersion}</p>
            </div>
            {slotErrors.profiles && <pre className="whitespace-pre-wrap rounded bg-destructive/10 p-2 text-caption text-destructive" role="alert">{slotErrors.profiles}</pre>}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="h-auto whitespace-normal py-1.5 text-left" onClick={() => inputs.profiles.current?.click()} data-testid="rq1-v4-profiles-upload">
                <Upload size={14} className="mr-1.5" />{t('Thay bằng file của tôi (.xlsx / .jsonl)', 'Use my file (.xlsx / .jsonl)')}
              </Button>
              {profileSource && <Button size="sm" variant="ghost" onClick={() => { void restoreBuiltIn() }}>{t('Dùng lại bộ có sẵn', 'Back to built-in set')}</Button>}
              <a href={RQ1_V3_PROFILES_SAMPLE_XLSX} download className="inline-flex items-center rounded-md px-2 text-body-sm font-medium text-primary hover:underline">
                <Download size={14} className="mr-1.5" />{t('Tải file mẫu', 'Sample file')}
              </a>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="rq1-v4-auto">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><SearchCheck size={16} className="text-primary" />{t('Chẩn đoán trước khi chấm', 'Diagnostic before grading')}</CardTitle>
            <CardDescription>{t(
              'Module trong Top 5 dạy đúng lỗ hổng ở đúng cấp không, theo liên kết của catalog. Đây là dữ liệu G dùng, nên chỉ là chẩn đoán phụ; kết quả chính dựa trên lựa chọn của chuyên gia.',
              'Whether Top-5 modules teach a gap at its level, per the catalog bindings. G uses these bindings, so this is secondary; the main result uses the panel’s choices.')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-0.5 rounded-md border border-border p-3 text-sm" data-testid="rq1-v4-level-match">
              {RQ1_V4_METHODS.map(m => <LevelMatchLine key={m} name={RQ1_V4_METHOD_NAME[m]} v={levels[m]} isVi={isVi} />)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="rq1-v4-panel">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><FileSpreadsheet size={16} className="text-primary" />② {t('Chuyên gia chọn module', 'The panel picks modules')}</CardTitle>
          <CardDescription>{t(
            'Một phiếu cho mọi người chấm. Phần ②: với từng lỗ hổng, ghi mã TẤT CẢ module lấp được lỗ hổng ở đúng mức (vd: M07, M31) hoặc "Không". Phần ③: 5 module nên học trước, theo thứ tự. Người chấm cam kết không xem kết quả thuật toán, liên kết catalog hay dùng AI, và ghi giờ bắt đầu/kết thúc. Hai người làm độc lập; người thứ ba phân xử chỗ khác nhau.',
            'One form for every reviewer. Part ②: for each gap, every module that fills it at that level (e.g. M07, M31) or "Không". Part ③: the five modules to learn first, in order. Reviewers commit not to look at algorithm output, catalog bindings or use AI, and record start/end times. Two reviewers work independently; a third adjudicates differences.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" className="h-auto whitespace-normal py-2" onClick={async () => { downloadWorkbook(await buildSelectionFormWorkbook(run, catalog), V4_FORM_FILE) }} data-testid="rq1-v4-download-form">
              <Download size={15} className="mr-2" />{t(`Tải phiếu chọn module (${run.profiles.length} hồ sơ)`, `Download the form (${run.profiles.length} profiles)`)}
            </Button>
            <span className="text-caption text-muted-foreground">Protocol {RQ1_V4_PROTOCOL}.</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3 [&>*]:min-w-0">
            <SlotCard slot="a" title={t('Người chấm 1', 'Reviewer 1')} hint={t('Phiếu đã điền của người thứ nhất.', 'Reviewer 1’s filled form.')} />
            <SlotCard slot="b" title={t('Người chấm 2', 'Reviewer 2')} hint={t('Phiếu của người thứ hai, làm độc lập.', 'Reviewer 2’s form, done independently.')} />
            <SlotCard slot="final" title={t('Phiếu cuối (đã phân xử)', 'Final (adjudicated)')} hint={t('Nộp file phân xử đã điền. Cần phiếu của cả hai người.', 'Upload the filled adjudication file. Needs both forms.')} />
          </div>
          {agreement && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm" data-testid="rq1-v4-agreement">
              <Scale size={16} className="text-primary" />
              <span>{t('Trùng hoàn toàn', 'Identical')} <strong>{agreement.exactGaps}/{agreement.gaps}</strong> {t('lỗ hổng', 'gaps')} · Jaccard <strong>{agreement.meanJaccard.toFixed(3)}</strong> · κ <strong>{agreement.kappa.toFixed(3)}</strong> · <strong>{agreement.disagreements.length}</strong> {t('lỗ hổng cần phân xử', 'gaps to adjudicate')} · Top 5 {t('trùng', 'identical')} <strong>{agreement.top5Exact}/{run.profiles.length}</strong> (Jaccard {agreement.top5Jaccard.toFixed(3)})</span>
              {agreement.disagreements.length + agreement.top5Disagreements.length > 0 && (
                <Button size="sm" variant="outline" onClick={async () => downloadWorkbook(await buildV4AdjudicationWorkbook(run, catalog, forms.a!, forms.b!), V4_ADJUDICATION_FILE)} data-testid="rq1-v4-download-adjudication">
                  <Download size={14} className="mr-1.5" />{t('Tải file phân xử', 'Download adjudication file')}
                </Button>
              )}
            </div>
          )}
          {scoringBasis && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium">{t('Tính kết quả theo', 'Score using')}</span>
              <Select size="sm" className="w-72" aria-label={t('Tính kết quả theo (v0.4)', 'Score using (v0.4)')} value={scoringBasis} onChange={v => setBasis(v as Slot)}
                options={(['final', 'a', 'b'] as Slot[]).filter(k => forms[k]).map(k => ({ value: k, label: basisLabel[k] }))} />
              {!forms.final && <span className="text-caption text-muted-foreground">{t('Kết quả chính thức dùng phiếu cuối sau phân xử.', 'The official result uses the adjudicated form.')}</span>}
              <Button size="sm" variant="ghost" onClick={clearForms}><RotateCcw size={14} className="mr-1.5" />{t('Xóa tất cả phiếu', 'Clear all forms')}</Button>
            </div>
          )}
          {(['profiles', 'a', 'b', 'final'] as const).map(k => (
            <input key={k} ref={inputs[k]} type="file" accept={k === 'profiles' ? '.xlsx,.xls,.json,.jsonl' : '.xlsx'} className="hidden" aria-label={INPUT_LABEL[k]}
              onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void (k === 'profiles' ? onProfiles(f) : onForm(k, f)) }} />
          ))}
        </CardContent>
      </Card>

      {summary && scoringBasis && (
        <>
          <div className="flex items-center gap-2">
            <h3 className="text-subsection font-semibold text-foreground">③ {t('Kết quả', 'Results')}</h3>
            <Badge variant={scoringBasis === 'final' ? 'success' : 'warning'}>{t('Theo', 'Using')}: {basisLabel[scoringBasis]}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            {MAIN.map(m => (
              <StatCard key={m} title={`${METHOD_LABEL[m][isVi ? 'vi' : 'en']} · ${t('Gap Hit Rate@5', 'Gap Hit Rate@5')}`} value={pct(summary.means[m].gapCoverage)} variant={m === 'G' ? 'gradient' : 'default'}
                description={`HR@5 ${pct(summary.means[m].hit)} · P@5 ${pct(summary.means[m].precision)} · Top 5 ${pct(summary.means[m].top5Overlap)}`} />
            ))}
            <StatCard title={t('G − C+ · Gap Hit Rate@5 (điểm %)', 'G − C+ · Gap Hit Rate@5 (pp)')} value={ci(summary.paired['G-CL'].gapCoverage)}
              description={t(`Thắng/hòa/thua: ${summary.paired['G-CL'].wins}/${summary.paired['G-CL'].ties}/${summary.paired['G-CL'].losses} · C+ − C: ${ci(summary.paired['CL-C'].gapCoverage)}`, `W/T/L: ${summary.paired['G-CL'].wins}/${summary.paired['G-CL'].ties}/${summary.paired['G-CL'].losses} · C+ − C: ${ci(summary.paired['CL-C'].gapCoverage)}`)} />
          </div>
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm" data-testid="rq1-v4-panel-levels">
            {t('Lựa chọn của chuyên gia so với catalog', 'Panel choices vs the catalog')}: <strong>{summary.panelLevels.rightLevel}/{summary.panelLevels.total}</strong> {t('đúng kỹ năng và cấp', 'right skill and level')} · {summary.panelLevels.sameSkillOtherLevel} {t('sai cấp', 'other level')} · {summary.panelLevels.otherSkill} {t('kỹ năng khác', 'other skill')} · <strong>{summary.panelLevels.exactSets}/{summary.panelLevels.gaps}</strong> {t('lỗ hổng trùng nguyên tập liên kết catalog', 'gaps identical to the catalog set')}
            {summary.panelLevels.gaps > 0 && summary.panelLevels.exactSets / summary.panelLevels.gaps > 0.9 && (
              <p className="mt-1 flex items-center gap-1 text-foreground"><AlertTriangle size={14} className="text-warning" />{t('Gần như trùng toàn bộ liên kết catalog: cần xác nhận người chấm không xem liên kết hay kết quả thuật toán.', 'Almost identical to the catalog bindings: confirm the reviewer did not see the bindings or algorithm output.')}</p>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('Top 5 so với lựa chọn của chuyên gia', 'Top 5 against the panel’s choices')}</CardTitle>
              <CardDescription>{t(
                `Trung bình trên ${summary.profileCount} hồ sơ. Gap Hit Rate@5 (tỷ lệ trúng theo lỗ hổng, thước đo chính) = tỷ lệ lỗ hổng có ít nhất một module chuyên gia chọn nằm trong Top 5. Lỗ hổng chuyên gia ghi "Không" được bỏ qua.`,
                `Means over ${summary.profileCount} profiles. Gap Hit Rate@5 (primary) = share of gaps with a panel-chosen module in the Top 5. Gaps marked "none" are skipped.`)}</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="rq1-v4-metrics">
                <thead><tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-3">{t('Phương pháp', 'Method')}</th><th className="pr-3">{t('Gap Hit Rate@5', 'Gap Hit Rate@5')}</th><th className="pr-3">{t('Phủ / trần', 'Cov. / ceiling')}</th><th className="pr-3">{t('Phủ LH cấp độ', 'Level-gap cov.')}</th>
                  <th className="pr-3">HR@5</th><th className="pr-3">P@5</th><th className="pr-3">Recall</th><th className="pr-3">nDCG@5</th><th className="pr-3">{t('Trùng Top 5', 'Top-5 overlap')}</th><th>{t('Thứ tự Top 5', 'Top-5 order')}</th>
                </tr></thead>
                <tbody>{RQ1_V4_METHODS.map(m => (
                  <tr key={m} className={cn('border-b border-border last:border-0', m === 'G' && 'bg-secondary/40')}>
                    <td className="py-2 pr-3 font-medium">{METHOD_LABEL[m][isVi ? 'vi' : 'en']}</td>
                    <td className="pr-3 font-semibold">{pct(summary.means[m].gapCoverage)}</td><td className="pr-3">{pct(summary.means[m].gapCoverageCeil)}</td><td className="pr-3">{pct(summary.means[m].levelGapCoverage)}</td>
                    <td className="pr-3">{pct(summary.means[m].hit)}</td><td className="pr-3">{pct(summary.means[m].precision)}</td>
                    <td className="pr-3">{pct(summary.means[m].recall)}</td><td className="pr-3">{pct(summary.means[m].ndcg)}</td><td className="pr-3">{pct(summary.means[m].top5Overlap)}</td><td>{pct(summary.means[m].top5Ndcg)}</td>
                  </tr>))}
                </tbody>
              </table>
              <p className="mt-2 text-caption text-muted-foreground">{t(`G theo bước (mỗi bước tính cả module thay thế, cách tính v0.3, chỉ để tham khảo): phủ lỗ hổng ${pct(summary.gStepGapCoverage)}. "Phủ / trần" chia cho min(5, số lỗ hổng) để mọi phương pháp có cùng trần.`, `G by steps (alternatives included, v0.3 unit, reference only): gap coverage ${pct(summary.gStepGapCoverage)}. "Cov. / ceiling" divides by min(5, gaps) so every method has the same ceiling.`)}</p>
              <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-5 [&>*]:min-w-0">
                {RQ1_V4_PAIRS.map(([x, y]) => `${x}-${y}` as Rq1V4PairKey).map(k => (
                  <div key={k} className={cn('space-y-1 rounded-md border p-3 text-sm', k === 'G-CL' ? 'border-primary/40 bg-secondary/40' : 'border-border bg-muted/40')}>
                    <p className="font-semibold">{pairName(k)}{k === 'G-CL' ? ` · ${t('chính', 'primary')}` : ''}</p>
                    <p>{t('Phủ lỗ hổng', 'Gap coverage')}: {ci(summary.paired[k].gapCoverage)}</p>
                    <p>{t('Phủ LH cấp độ', 'Level-gap cov.')}: {ci(summary.paired[k].levelGapCoverage)}</p>
                    <p>{t('Trùng Top 5', 'Top-5 overlap')}: {ci(summary.paired[k].top5Overlap)}</p>
                  </div>
                ))}
              </div>
              <p className="mt-1 text-caption text-muted-foreground">{t('So cặp, KTC 95% bootstrap, đơn vị điểm %.', 'Paired, 95% bootstrap CI, percentage points.')}</p>
              <div className="mt-4 grid gap-3 text-sm md:grid-cols-3 [&>*]:min-w-0">
                {([['byLevelGap', t('Theo lỗ hổng cấp độ (H2)', 'By level gaps (H2)')], ['byStratum', t('Theo độ dài lộ trình', 'By pathway length')], ['byRoleLevel', t('Theo cấp', 'By role level')]] as const).map(([key, title]) => (
                  <div key={key} className="rounded-md border border-border p-3" data-testid={`rq1-v4-${key}`}>
                    <p className="mb-2 font-semibold">{title} · Gap Hit Rate@5</p>
                    {Object.entries(summary[key]).map(([g, v]) => (
                      <p key={g}><span className="font-medium">{g === 'HAS_LEVEL_GAP' ? t('Có lỗ hổng cấp độ', 'Has level gaps') : g === 'NO_LEVEL_GAP' ? t('Không có', 'None') : g === 'STEPS_LE5' ? t('≤ 5 bước', '≤ 5 steps') : g === 'STEPS_GT5' ? t('> 5 bước', '> 5 steps') : g}</span> (n={v.n}): {MAIN.map(m => `${RQ1_V4_METHOD_NAME[m]} ${pct(v.gapCoverage[m])}`).join(' · ')}</p>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader className="space-y-1 pb-3">
          <CardTitle className="text-base">{t('So sánh theo hồ sơ: chuyên gia chọn gì, G, C+ và C đề xuất gì', 'Per profile: what the panel chose, what G, C+ and C recommend')}</CardTitle>
          <CardDescription>{t('Mỗi dòng là một lỗ hổng. Mã tô xanh là module chuyên gia chọn và có trong Top 5 của phương pháp. Ở Top 5 bên dưới, nền xanh là module được chuyên gia chọn theo phiếu đang dùng.', 'One row per gap. A green code is a panel-chosen module that is in the method’s Top 5. Below, a green background marks modules chosen in the scoring form.')}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[240px_1fr] [&>*]:min-w-0">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Select size="sm" aria-label={t('Lọc theo cấp (v0.4)', 'Filter by level (v0.4)')} value={filters.level} onChange={v => setFilters(f => ({ ...f, level: v }))}
                options={[{ value: 'ALL', label: t('Mọi cấp', 'All levels') }, ...['Junior', 'Middle', 'Senior'].map(l => ({ value: l, label: l }))]} />
              <Select size="sm" aria-label={t('Lọc theo lỗ hổng cấp độ', 'Filter by level gaps')} value={filters.levelGap} onChange={v => setFilters(f => ({ ...f, levelGap: v }))}
                options={[{ value: 'ALL', label: t('Mọi hồ sơ', 'All profiles') }, { value: 'YES', label: t('Có LH cấp độ', 'Level gaps') }, { value: 'NO', label: t('Không có', 'None') }]} />
            </div>
            <label className="flex items-center gap-2 text-caption text-muted-foreground">
              <input type="checkbox" checked={filters.differs} disabled={!scores} onChange={e => setFilters(f => ({ ...f, differs: e.target.checked }))} />
              {t('Chỉ hồ sơ G và C+ khác độ phủ', 'Only profiles where G and C+ differ')}
            </label>
            <ul className="grid max-h-[620px] gap-1 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-1" data-testid="rq1-v4-profile-list">
              {visible.map(p => {
                const s = scoreById.get(p.profileId)
                const idx = run.profiles.indexOf(p)
                return (
                  <li key={p.profileId}>
                    <button type="button" onClick={() => setSelected(p.profileId)}
                      className={cn('flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-md border px-2.5 py-1.5 text-left text-body-sm',
                        p.profileId === profile.profileId ? 'border-primary bg-secondary' : 'border-border bg-card hover:bg-muted/50')}>
                      <span className="min-w-0">
                        <span className="font-semibold text-foreground">HS{String(idx + 1).padStart(2, '0')}</span>{' '}
                        <span className="whitespace-nowrap text-caption text-muted-foreground">{p.roleLevel} · {p.gaps.length} LH{p.levelGapCount ? ` (${p.levelGapCount} ${t('cấp độ', 'level')})` : ''}</span>
                      </span>
                      {s && <span className="text-[11px] font-semibold text-muted-foreground" title="Gap Hit Rate@5">
                        {MAIN.map(m => `${RQ1_V4_METHOD_NAME[m]} ${s.methods[m].gapCoverage === null ? '—' : Math.round(s.methods[m].gapCoverage * 100)}`).join(' · ')}
                      </span>}
                    </button>
                  </li>
                )
              })}
              {visible.length === 0 && <li className="text-caption text-muted-foreground">{t('Không có hồ sơ phù hợp bộ lọc.', 'No profile matches the filters.')}</li>}
            </ul>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-semibold text-foreground">HS{String(sheetIndex + 1).padStart(2, '0')} · {profile.profileId} · Application Developer – {profile.roleLevel}</p>
              <p className="text-caption text-muted-foreground">{t('C tìm theo kỹ năng', 'C searches by skill')}: {profile.contentSkills.map(id => catalog.skills.find(s => s.id === id)?.name ?? id).join(', ')}</p>
              {profileScore && (
                <p className="mt-1 text-caption text-foreground" data-testid="rq1-v4-profile-verdict">
                  {t('Phủ lỗ hổng', 'Gap coverage')}: {MAIN.map(m => `${RQ1_V4_METHOD_NAME[m]} ${pct(profileScore.methods[m].gapCoverage)}`).join(' · ')} · {profileScore.chosenCount} {t('module được chọn', 'modules chosen')}
                </p>
              )}
            </div>

            <div className="overflow-x-auto rounded-md border border-border" data-testid="rq1-v4-gap-compare">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                  <th className="py-2 pl-3 pr-3">{t('Lỗ hổng', 'Gap')}</th>
                  <th className="pr-3">{t('Module dạy theo catalog', 'Catalog modules')}</th>
                  <th className="pr-3">N1</th><th className="pr-3">N2</th><th className="pr-3">{t('Cuối', 'Final')}</th>
                  <th className="pr-3 text-center">G</th><th className="pr-3 text-center">C+</th><th className="pr-3 text-center">C</th>
                </tr></thead>
                <tbody>
                  {profile.gaps.map(g => {
                    const own = pick(scoringForm, g.key) ?? []
                    const cell = (top: Set<string>) => (!scoringForm ? '' : own.length === 0 ? '–' : own.some(id => top.has(id)) ? '●' : '○')
                    return (
                      <tr key={g.key} className={cn('border-b border-border align-top last:border-0', g.levelGap && 'bg-warning/10')}>
                        <td className="py-1.5 pl-3 pr-3"><span className="mr-1 text-caption font-semibold text-muted-foreground">{g.code}</span>{label(g.key)}{g.levelGap ? <Badge variant="warning" className="ml-1.5">{t('cấp độ', 'level')}</Badge> : null}</td>
                        <td className="pr-3 py-1.5"><Codes ids={catalog.bindings.filter(b => gapKey(b.skillId, b.knowledgeLevel) === g.key).map(b => b.moduleId)} /></td>
                        <td className="pr-3 py-1.5"><Codes ids={pick(forms.a, g.key)} top={gTop} /></td>
                        <td className="pr-3 py-1.5"><Codes ids={pick(forms.b, g.key)} top={gTop} /></td>
                        <td className="pr-3 py-1.5"><Codes ids={pick(forms.final, g.key)} top={gTop} /></td>
                        <td className="pr-3 py-1.5 text-center text-primary">{cell(gTop)}</td>
                        <td className="pr-3 py-1.5 text-center text-primary">{cell(clTop)}</td>
                        <td className="pr-3 py-1.5 text-center text-primary">{cell(cTop)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="px-3 py-1.5 text-caption text-muted-foreground">{t('Cột G, C+, C: ● = Top 5 có module chuyên gia chọn cho lỗ hổng · ○ = không có · – = chuyên gia ghi "Không". Mã xanh ở N1/N2/Cuối = có trong Top 5 của G. Hàng tô vàng = lỗ hổng cấp độ.', 'G, C+, C: ● = the Top 5 holds a panel-chosen module for the gap · ○ = none · – = panel wrote "none". Green codes = in G’s Top 5. Amber rows = level gaps.')}</p>
            </div>

            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-4 [&>*]:min-w-0" data-testid="rq1-v4-top5">
              <div className="min-w-0 space-y-2 rounded-md border border-border bg-muted/30 p-3" data-testid="rq1-v4-panel-top5">
                <p className="text-eyebrow font-bold uppercase text-primary">{t('Chuyên gia · 5 module học trước', 'Panel · five to learn first')}</p>
                {(['a', 'b', 'final'] as const).filter(k => forms[k]).map(k => {
                  const entries = panelTopFive(profile, forms[k]!)
                  const count = (m: 'G' | 'CL' | 'C') => entries.filter(e => e.inTop5[m]).length
                  return (
                    <div key={k} className="space-y-2" data-testid={`rq1-v4-panel-top5-${k}`}>
                      <p className="text-caption text-muted-foreground">
                        {basisLabel[k]} · {t('Có trong Top 5', 'In the Top 5')}: {(['G', 'CL', 'C'] as const).map(m => `${RQ1_V4_METHOD_NAME[m]} ${count(m)}/${entries.length}`).join(' · ')}
                      </p>
                      {entries.length === 0 && <p className="text-caption text-muted-foreground">{t('Phiếu không ghi 5 module học trước.', 'The form lists no five-first modules.')}</p>}
                      {entries.map((e, i) => (
                        <div key={e.moduleId} className="space-y-1 rounded-md border border-border bg-card px-2 py-1.5" data-testid="rq1-v4-panel-top5-entry">
                          <p className="text-sm font-medium leading-snug text-foreground">
                            <span className="mr-1 text-caption font-semibold text-muted-foreground">#{i + 1} {codeOf.get(e.moduleId)}</span>{moduleById.get(e.moduleId)?.title ?? e.moduleId}
                          </p>
                          <p className="text-caption text-muted-foreground">
                            {t('Chuyên gia chọn cho', 'Chosen for')}: {e.gapCodes.length
                              ? e.gapCodes.map(c => { const g = profile.gaps.find(x => x.code === c); return g ? `${c} ${label(g.key)}` : c }).join('; ')
                              : t('không gắn lỗ hổng nào ở phần ②', 'no gap in part ②')}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {(['G', 'CL', 'C'] as const).map(m => (
                              <span key={m}
                                className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                                  e.inTop5[m] ? 'border-success/40 bg-success/10 text-success' : 'border-border bg-muted text-muted-foreground')}>
                                {e.inTop5[m] ? <CheckCircle2 size={11} /> : null}{RQ1_V4_METHOD_NAME[m]} {e.inTop5[m] ? t('có', 'yes') : t('không', 'no')}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                })}
                {scoringForm && <p className="text-caption text-muted-foreground">{t('Nhãn xanh = module nằm trong Top 5 của phương pháp đó; xám = không có.', 'Green = the method’s Top 5 holds the module; grey = it does not.')}</p>}
                {!scoringForm && <p className="text-caption text-muted-foreground">{t('Chưa có phiếu.', 'No form yet.')}</p>}
              </div>
              {(['G', 'CL', 'C'] as const).map(m => (
                <div key={m} className={cn('min-w-0 space-y-2 rounded-md border p-3', m === 'G' ? 'border-primary/40' : 'border-border')}>
                  <p className="text-eyebrow font-bold uppercase text-primary">{METHOD_LABEL[m][isVi ? 'vi' : 'en']}</p>
                  {profile.methods[m].length === 0 && <p className="text-caption text-muted-foreground">{t('Không có đề xuất.', 'No recommendation.')}</p>}
                  {profile.methods[m].map(u => {
                    const gap = u.needCode ? profile.gaps.find(g => g.code === u.needCode) : undefined
                    return (
                      <div key={u.rank} className="space-y-0.5">
                        <p className="text-caption text-muted-foreground">#{u.rank}{gap ? ` · ${gap.code} ${label(gap.key)}` : ''}{u.score !== undefined ? ` · ${t('độ giống', 'cosine')} ${u.score.toFixed(3)}` : ''}</p>
                        <ModuleLine id={u.moduleIds[0]} />
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <p className="text-caption text-muted-foreground">{t(`Cấp độ module (${Object.values(LEVEL_LABEL_VI).join(' / ')}) chỉ hiện ở trang này cho người phân tích; phiếu chuyên gia không có.`, 'Module levels are shown here for the analyst only; the panel form has none.')}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
