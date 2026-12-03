import * as React from 'react'
import { AlertTriangle, CheckCircle2, Database, Download, FileSpreadsheet, RotateCcw, Scale, Upload, Users } from 'lucide-react'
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
import {
  ADJUDICATION_FILE,
  buildAdjudicationWorkbook,
  buildPanelFormWorkbook,
  LEVEL_LABEL_VI,
  listDisagreements,
  mergeAdjudication,
  panelAgreement,
  parsePanelForm,
  RQ1_V3_METHODS,
  RQ1_V3_PROTOCOL,
  runRq1V3,
  scoreRq1V3,
  summarizeRq1V3,
  type Rq1V3Interval,
  type Rq1V3Judgment,
  type Rq1V3Method,
  type Rq1V3PanelForm,
  type Rq1V3Run,
} from './rq1PanelEngine'

export const RQ1_V3_PROFILES_URL = '/fixtures/rq1-samples/gold50-profiles.jsonl'
export const RQ1_V3_PROFILES_SAMPLE_XLSX = '/fixtures/rq1-samples/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx'
export const RQ1_V3_FORM_FILE = 'RQ1_v03_Phieu_Cham_Mu.xlsx'

const METHOD_LABEL: Record<Rq1V3Method, { vi: string; en: string }> = {
  G: { vi: 'G · Duyệt đồ thị', en: 'G · Graph pathway' },
  G0: { vi: 'G0 · Khớp chính xác (ablation)', en: 'G0 · Exact match (ablation)' },
  C: { vi: 'C · Lọc nội dung TF-IDF', en: 'C · Content TF-IDF' },
  R: { vi: 'R · Ngẫu nhiên', en: 'R · Random' },
}

type Slot = 'a' | 'b' | 'final'
type Basis = 'a' | 'b' | 'final'

const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}%`)
const ci = (x: Rq1V3Interval) => `${x.mean >= 0 ? '+' : ''}${(x.mean * 100).toFixed(1)} [${(x.low * 100).toFixed(1)}; ${(x.high * 100).toFixed(1)}]`

function GradeChip({ who, j }: { who: string; j: Rq1V3Judgment | undefined }) {
  if (!j) return null
  return (
    <span
      title={j.needCodes.length ? `${who}: mức ${j.grade} · ${j.needCodes.join(', ')}` : `${who}: mức ${j.grade}`}
      className={cn('inline-flex items-center rounded-full border px-1.5 py-0.5 text-[11px] font-semibold leading-none',
        j.grade === 2 ? 'border-success/40 bg-success/10 text-success' : j.grade === 1 ? 'border-warning/50 bg-warning/10 text-foreground' : 'border-border bg-muted text-muted-foreground')}
    >
      {who}:{j.grade}{j.grade === 2 && j.needCodes.length ? ` ${j.needCodes.join(',')}` : ''}
    </span>
  )
}

export function Rq1PanelV3Tab({ isVi }: { isVi: boolean }) {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  const { toast } = useToast()
  const [catalog, setCatalog] = React.useState<Rq1CatalogStore | null>(null)
  const [run, setRun] = React.useState<Rq1V3Run | null>(null)
  const [profileSource, setProfileSource] = React.useState<string | null>(null) // null = built-in 50 profiles
  const [error, setError] = React.useState<string | null>(null)
  const [forms, setForms] = React.useState<Partial<Record<Slot, Rq1V3PanelForm>>>({})
  const [fileNames, setFileNames] = React.useState<Partial<Record<Slot | 'profiles', string>>>({})
  const [slotErrors, setSlotErrors] = React.useState<Partial<Record<Slot | 'profiles', string>>>({})
  const [basis, setBasis] = React.useState<Basis>('a')
  const [formDownloaded, setFormDownloaded] = React.useState(false)
  const [selected, setSelected] = React.useState('')
  const [filters, setFilters] = React.useState({ level: 'ALL', length: 'ALL', differs: false })
  const inputs = { profiles: React.useRef<HTMLInputElement>(null), a: React.useRef<HTMLInputElement>(null), b: React.useRef<HTMLInputElement>(null), final: React.useRef<HTMLInputElement>(null) }

  React.useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const c = await fetchBuiltInRq1Catalog(RQ1_CATALOG_V02_BASE)
        const res = await fetch(RQ1_V3_PROFILES_URL)
        if (!res.ok) throw new Error(t('Không tải được 50 hồ sơ có sẵn.', 'Unable to load the built-in 50 profiles.'))
        const r = runRq1V3(parseProfilesFromText(await res.text(), c), c)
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
  const scores = React.useMemo(() => (run && scoringForm ? scoreRq1V3(run, scoringForm) : null), [run, scoringForm])
  const agreement = React.useMemo(() => (forms.a && forms.b ? panelAgreement(forms.a, forms.b) : null), [forms.a, forms.b])
  const summary = React.useMemo(() => (scores ? summarizeRq1V3(scores, agreement) : null), [scores, agreement])
  const disagreements = React.useMemo(() => (forms.a && forms.b ? listDisagreements(forms.a, forms.b) : []), [forms.a, forms.b])

  if (error) return <Card><CardContent className="py-8 text-sm text-destructive">{error}</CardContent></Card>
  if (!run || !catalog) return <PageLoader />

  const totalCards = run.profiles.reduce((s, p) => s + p.pool.length, 0)
  const levelCounts = ['Junior', 'Middle', 'Senior'].map(l => `${run.profiles.filter(p => p.roleLevel === l).length} ${l}`).join(' / ')
  const anyForm = !!(forms.a || forms.b || forms.final)
  const currentStep = summary ? 3 : anyForm || formDownloaded ? 2 : 1

  const clearForms = () => { setForms({}); setFileNames(prev => ({ profiles: prev.profiles })); setSlotErrors({}) }

  const onProfiles = async (file: File | undefined) => {
    if (!file) return
    try {
      const lower = file.name.toLowerCase()
      const parsed = lower.endsWith('.xlsx') || lower.endsWith('.xls')
        ? parseProfilesFromExcelBuffer(await file.arrayBuffer(), catalog)
        : parseProfilesFromText(await file.text(), catalog)
      const r = runRq1V3(parsed, catalog)
      setRun(r)
      setProfileSource(file.name)
      setSelected(r.profiles[0]?.profileId ?? '')
      clearForms()
      setFormDownloaded(false)
      setSlotErrors({})
      toast({ title: t('Đã nạp file năng lực người học', 'Learner profiles loaded'), description: `${r.profiles.length} ${t('hồ sơ', 'profiles')}` })
    } catch (e) {
      setSlotErrors(prev => ({ ...prev, profiles: e instanceof Error ? e.message : String(e) }))
    }
  }

  const restoreBuiltIn = async () => {
    const res = await fetch(RQ1_V3_PROFILES_URL)
    const r = runRq1V3(parseProfilesFromText(await res.text(), catalog), catalog)
    setRun(r)
    setProfileSource(null)
    setSelected(r.profiles[0]?.profileId ?? '')
    clearForms()
    setSlotErrors({})
  }

  const onForm = async (slot: Slot, file: File | undefined) => {
    if (!file) return
    try {
      const buf = await file.arrayBuffer()
      let form: Rq1V3PanelForm
      if (slot === 'final') {
        if (!forms.a || !forms.b) throw new Error(t('Cần nộp phiếu người chấm 1 và 2 trước khi nộp file phân xử.', 'Upload reviewers 1 and 2 before the adjudication file.'))
        form = mergeAdjudication(run, forms.a, forms.b, buf)
      } else {
        form = parsePanelForm(buf, run)
      }
      setForms(prev => ({ ...prev, [slot]: form }))
      setFileNames(prev => ({ ...prev, [slot]: file.name }))
      setSlotErrors(prev => ({ ...prev, [slot]: undefined }))
      setBasis(slot === 'final' ? 'final' : forms.final ? 'final' : forms[basis] ? basis : slot)
    } catch (e) {
      setSlotErrors(prev => ({ ...prev, [slot]: e instanceof Error ? e.message : String(e) }))
    }
  }

  // ---- per-profile comparator ----
  const byKey = (f: Rq1V3PanelForm | undefined) => new Map((f?.judgments ?? []).map(j => [`${j.profileId}|${j.moduleId}`, j]))
  const ja = byKey(forms.a), jb = byKey(forms.b), jf = byKey(forms.final)
  const scoreById = new Map((scores ?? []).map(s => [s.profileId, s]))
  const visible = run.profiles.filter(p =>
    (filters.level === 'ALL' || p.roleLevel === filters.level) &&
    (filters.length === 'ALL' || p.stratum === filters.length) &&
    (!filters.differs || (scoreById.get(p.profileId)?.methods.G.hit ?? 0) !== (scoreById.get(p.profileId)?.methods.C.hit ?? 0)))
  const profile = run.profiles.find(p => p.profileId === selected) ?? visible[0] ?? run.profiles[0]
  const moduleById = new Map(catalog.modules.map(m => [m.id, m]))
  const sheetIndex = run.profiles.findIndex(p => p.profileId === profile.profileId)
  const basisMap = byKey(scoringForm ?? undefined)
  const isHit = (id: string) => basisMap.get(`${profile.profileId}|${id}`)?.grade === 2
  const firstHit = (m: Rq1V3Method) => profile.methods[m].find(u => u.moduleIds.some(isHit))?.rank ?? null
  const profileDisagree = profile.pool.filter(c => {
    const x = ja.get(`${profile.profileId}|${c.moduleId}`), y = jb.get(`${profile.profileId}|${c.moduleId}`)
    return x && y && x.grade !== y.grade
  }).length

  const Chips = ({ id }: { id: string }) => {
    const k = `${profile.profileId}|${id}`
    return (
      <span className="flex flex-wrap gap-1">
        <GradeChip who={t('N1', 'R1')} j={ja.get(k)} />
        <GradeChip who={t('N2', 'R2')} j={jb.get(k)} />
        <GradeChip who={t('Cuối', 'Final')} j={jf.get(k)} />
      </span>
    )
  }
  const ModuleLine = ({ id }: { id: string }) => {
    const m = moduleById.get(id)
    return (
      <div className={cn('space-y-1 rounded-md px-1.5 py-1 text-sm', isHit(id) && 'bg-success/10')}>
        <p className="font-medium leading-snug text-foreground">{m?.title ?? id} <span className="text-caption font-normal text-muted-foreground">· {m ? LEVEL_LABEL_VI[m.knowledgeLevel] : ''}</span></p>
        <Chips id={id} />
      </div>
    )
  }

  const basisLabel: Record<Basis, string> = { a: t('Người chấm 1', 'Reviewer 1'), b: t('Người chấm 2', 'Reviewer 2'), final: t('Phiếu cuối (đã phân xử)', 'Final (adjudicated)') }

  const SlotCard = ({ slot, title, hint }: { slot: Slot; title: string; hint: string }) => {
    const f = forms[slot]
    const err = slotErrors[slot]
    const disabled = slot === 'final' && !(forms.a && forms.b)
    return (
      <div className={cn('flex flex-col gap-2 rounded-lg border p-3', f ? 'border-success/40 bg-success/5' : err ? 'border-destructive/40 bg-destructive/5' : 'border-border bg-card')} data-testid={`rq1-slot-${slot}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-foreground">{title}</p>
          {f ? <Badge variant="success"><CheckCircle2 size={12} className="mr-1" />{t('Đã nộp', 'Loaded')}</Badge> : <Badge variant="outline">{t('Chưa nộp', 'Not uploaded')}</Badge>}
        </div>
        {f ? (
          <div className="space-y-1 text-caption text-muted-foreground">
            <p className="truncate" title={fileNames[slot]}>{fileNames[slot]}</p>
            <p><span className="font-semibold text-foreground">{f.reviewerId ?? t('(không có bí danh)', '(no alias)')}</span> · {f.judgments.length}/{totalCards} {t('thẻ', 'cards')}</p>
            {!f.adjudicated && (
              <p className="flex flex-wrap gap-1">
                {f.reviewedOn ? <span>{t('Ngày chấm', 'Graded on')} {f.reviewedOn}</span> : <span className="inline-flex items-center gap-1 text-foreground"><AlertTriangle size={12} className="text-warning" />{t('Thiếu ngày chấm', 'No grading date')}</span>}
                {!f.involvement || /không xác định/i.test(f.involvement)
                  ? <span className="inline-flex items-center gap-1 text-foreground"><AlertTriangle size={12} className="text-warning" />{t('Chưa khai báo tham gia dựng catalog', 'Catalog involvement not declared')}</span>
                  : <span>{t('Tham gia dựng catalog', 'Built catalog')}: {f.involvement}</span>}
              </p>
            )}
          </div>
        ) : (
          <p className="text-caption text-muted-foreground">{hint}</p>
        )}
        {err && <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded bg-destructive/10 p-2 text-caption text-destructive" role="alert">{err}</pre>}
        <div className="mt-auto flex flex-wrap gap-2">
          <Button size="sm" variant={f ? 'outline' : 'primary'} disabled={disabled} onClick={() => inputs[slot].current?.click()} data-testid={`rq1-slot-${slot}-upload`}>
            <Upload size={14} className="mr-1.5" />{f ? t('Nộp lại', 'Replace') : t('Nộp file', 'Upload')}
          </Button>
          {f && <Button size="sm" variant="ghost" onClick={() => { setForms(prev => ({ ...prev, [slot]: undefined, ...(slot !== 'final' ? { final: undefined } : {}) })); setFileNames(prev => ({ ...prev, [slot]: undefined })) }}>{t('Xóa', 'Clear')}</Button>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4" data-testid="rq1-v3-tab">
      <Card>
        <CardContent className="pt-5">
          <LinearStepper ariaLabel={t('Các bước RQ1', 'RQ1 steps')} currentStep={currentStep} completedLabel={t('Đã xong', 'Done')}
            steps={[t('Dữ liệu đầu vào', 'Input data'), t('Phiếu chấm', 'Panel form'), t('Nộp phiếu đã chấm', 'Upload graded forms'), t('Kết quả & so sánh', 'Results & comparison')]} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ① Input data */}
        <Card data-testid="rq1-step-input">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Database size={16} className="text-primary" />① {t('Dữ liệu đầu vào: file năng lực người học', 'Input: learner capability file')}</CardTitle>
            <CardDescription>{t(
              'Mỗi hồ sơ gồm cấp vị trí hướng tới và các kỹ năng đã đạt chính thức hoặc được miễn qua bài đầu vào. Từ đó hệ thống tính danh sách nhu cầu học, giống nhau cho mọi phương pháp.',
              'Each profile holds the target role level and the skills already achieved or exempted by the baseline test. The learning needs are derived from it, identically for every method.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-semibold text-foreground">
                {profileSource ? `${t('Đang dùng file', 'Using file')}: ${profileSource}` : t('Đang dùng bộ 50 hồ sơ có sẵn (gold50) — bộ dùng cho kết quả trong bài', 'Using the built-in 50 gold profiles — the set used for the reported result')}
              </p>
              <p className="text-muted-foreground">{run.profiles.length} {t('hồ sơ', 'profiles')} · {levelCounts} · {totalCards} {t('thẻ cần chấm', 'cards to grade')} · catalog {run.catalogContentVersion}</p>
            </div>
            {profileSource && <p className="flex items-center gap-1.5 text-caption text-foreground"><AlertTriangle size={13} className="text-warning" />{t('Đổi hồ sơ thì phiếu chấm cũng đổi; phiếu đã chấm cho bộ 50 hồ sơ có sẵn sẽ không dùng được.', 'New profiles produce a new form; forms graded for the built-in set will not match.')}</p>}
            {slotErrors.profiles && <pre className="whitespace-pre-wrap rounded bg-destructive/10 p-2 text-caption text-destructive" role="alert">{slotErrors.profiles}</pre>}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => inputs.profiles.current?.click()} data-testid="rq1-profiles-upload">
                <Upload size={14} className="mr-1.5" />{t('Thay bằng file của tôi (.xlsx / .jsonl)', 'Use my file (.xlsx / .jsonl)')}
              </Button>
              {profileSource && <Button size="sm" variant="ghost" onClick={() => { void restoreBuiltIn() }}>{t('Dùng lại bộ có sẵn', 'Back to built-in set')}</Button>}
              <a href={RQ1_V3_PROFILES_SAMPLE_XLSX} download className="inline-flex items-center rounded-md px-2 text-body-sm font-medium text-primary hover:underline">
                <Download size={14} className="mr-1.5" />{t('Tải file mẫu', 'Sample file')}
              </a>
            </div>
          </CardContent>
        </Card>

        {/* ② Panel form */}
        <Card data-testid="rq1-step-form">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><FileSpreadsheet size={16} className="text-primary" />② {t('Phiếu chấm mù cho nhóm thẩm định', 'Blind form for the panel')}</CardTitle>
            <CardDescription>{t(
              `Mỗi hồ sơ một sheet: yêu cầu của vai trò, nhu cầu học N1…, và các thẻ module (Top 5 của cả 4 phương pháp gộp lại, trộn ngẫu nhiên). Người chấm cho mức 0/1/2 và ghi mã nhu cầu khi chấm 2. Phiếu không hiện tên phương pháp, thứ hạng hay mã module.`,
              'One sheet per profile: role requirements, learning needs N1…, and the module cards (all four methods’ Top 5 merged and shuffled). Reviewers grade 0/1/2 and name the need for grade 2. No method, rank or module id is shown.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center text-caption">
              {[['2', t('Đáp ứng trực tiếp một nhu cầu', 'Directly meets a need'), 'border-success/40 bg-success/10'], ['1', t('Liên quan, bổ trợ', 'Related, supporting'), 'border-warning/40 bg-warning/10'], ['0', t('Không phù hợp', 'Not relevant'), 'border-border bg-muted']].map(([g, d, c]) => (
                <div key={g} className={cn('rounded-md border p-2', c)}><p className="text-base font-bold text-foreground">{t('Mức', 'Grade')} {g}</p><p className="text-muted-foreground">{d}</p></div>
              ))}
            </div>
            <Button variant="primary" onClick={async () => { downloadWorkbook(await buildPanelFormWorkbook(run, catalog), RQ1_V3_FORM_FILE); setFormDownloaded(true) }} data-testid="rq1-download-form">
              <Download size={15} className="mr-2" />{t(`Tải phiếu chấm mù (${run.profiles.length} hồ sơ, ${totalCards} thẻ)`, `Download blind form (${run.profiles.length} profiles, ${totalCards} cards)`)}
            </Button>
            <p className="text-caption text-muted-foreground">{t('Mỗi người chấm nhận một bản trống và chấm độc lập.', 'Each reviewer gets a blank copy and grades independently.')} Protocol {RQ1_V3_PROTOCOL}.</p>
          </CardContent>
        </Card>
      </div>

      {/* ③ Upload graded forms */}
      <Card data-testid="rq1-step-upload">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Users size={16} className="text-primary" />③ {t('Nộp phiếu đã chấm', 'Upload graded forms')}</CardTitle>
          <CardDescription>{t(
            'Nộp phiếu của từng người chấm vào đúng ô. Khi có đủ 2 phiếu, trang tính độ đồng thuận κ và cho tải file phân xử các thẻ hai người chấm khác nhau; người thứ 3 điền file đó rồi nộp vào ô "Phiếu cuối".',
            'Upload each reviewer’s form in its slot. With both forms the page computes κ and offers an adjudication file listing the cards they disagree on; a third person fills it and uploads it as the final form.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <SlotCard slot="a" title={t('Người chấm 1', 'Reviewer 1')} hint={t('Phiếu chấm mù đã điền đủ của người thứ nhất.', 'The first reviewer’s completed blind form.')} />
            <SlotCard slot="b" title={t('Người chấm 2', 'Reviewer 2')} hint={t('Phiếu của người thứ hai, chấm độc lập trên bản trống.', 'The second reviewer’s form, graded independently on a blank copy.')} />
            <SlotCard slot="final" title={t('Phiếu cuối (đã phân xử)', 'Final (adjudicated)')} hint={t('Nộp file phân xử đã điền mức cuối. Cần có phiếu người 1 và 2 trước.', 'Upload the filled adjudication file. Needs reviewers 1 and 2 first.')} />
          </div>
          {forms.a && forms.b && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/40 p-3 text-sm" data-testid="rq1-v3-agreement">
              <Scale size={16} className="text-primary" />
              <span>{t('Đồng thuận', 'Agreement')}: {t('trùng', 'exact')} <strong>{pct(agreement?.exact)}</strong> · κ {t('có trọng số tuyến tính', 'linear-weighted')} = <strong>{agreement?.weightedKappa.toFixed(3)}</strong> · <strong>{disagreements.length}</strong> {t('thẻ khác nhau', 'cards differ')}</span>
              <Button size="sm" variant="outline" onClick={async () => downloadWorkbook(await buildAdjudicationWorkbook(run, catalog, forms.a!, forms.b!), ADJUDICATION_FILE)} data-testid="rq1-download-adjudication">
                <Download size={14} className="mr-1.5" />{t('Tải file phân xử', 'Download adjudication file')}
              </Button>
            </div>
          )}
          {anyForm && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium">{t('Tính kết quả theo', 'Score using')}</span>
              <Select size="sm" className="w-72" aria-label={t('Tính kết quả theo', 'Score using')} value={forms[basis] ? basis : (forms.final ? 'final' : forms.a ? 'a' : 'b')} onChange={v => setBasis(v as Basis)}
                options={(['final', 'a', 'b'] as Basis[]).filter(k => forms[k]).map(k => ({ value: k, label: basisLabel[k] }))} />
              {!forms.final && <span className="text-caption text-muted-foreground">{t('Kết quả chính thức dùng phiếu cuối sau phân xử.', 'The official result uses the adjudicated form.')}</span>}
              <Button size="sm" variant="ghost" onClick={clearForms}><RotateCcw size={14} className="mr-1.5" />{t('Xóa tất cả phiếu', 'Clear all forms')}</Button>
            </div>
          )}
          {(['profiles', 'a', 'b', 'final'] as const).map(k => (
            <input key={k} ref={inputs[k]} type="file" accept={k === 'profiles' ? '.xlsx,.xls,.json,.jsonl' : '.xlsx'} className="hidden"
              aria-label={k === 'profiles' ? 'profiles-file' : k === 'a' ? 'panel-form-a' : k === 'b' ? 'panel-form-b' : 'panel-form-final'}
              onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void (k === 'profiles' ? onProfiles(f) : onForm(k, f)) }} />
          ))}
        </CardContent>
      </Card>

      {/* ④ Results */}
      {summary && scoringForm && (
        <>
          <div className="flex items-center gap-2">
            <h3 className="text-subsection font-semibold text-foreground">④ {t('Kết quả', 'Results')}</h3>
            <Badge variant={basis === 'final' && forms.final ? 'success' : 'warning'}>{t('Theo', 'Using')}: {basisLabel[forms[basis] ? basis : 'a']}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(['G', 'C', 'R'] as const).map(m => (
              <StatCard key={m} title={`${METHOD_LABEL[m][isVi ? 'vi' : 'en']} · HR@5`} value={pct(summary.means[m].hit)} variant={m === 'G' ? 'gradient' : 'default'}
                description={`P@5 ${pct(summary.means[m].precision)} · ${t('phủ nhu cầu', 'coverage')} ${pct(summary.means[m].needCoverage)}`} />
            ))}
            <StatCard title={t('G − C · HR@5 (điểm %)', 'G − C · HR@5 (pp)')} value={ci(summary.paired['G-C'].hit)}
              description={t(`Thắng/hòa/thua: ${summary.paired['G-C'].wins}/${summary.paired['G-C'].ties}/${summary.paired['G-C'].losses}`, `W/T/L: ${summary.paired['G-C'].wins}/${summary.paired['G-C'].ties}/${summary.paired['G-C'].losses}`)} />
            <StatCard title={t('Đồng thuận κ', 'Agreement κ')} value={agreement ? agreement.weightedKappa.toFixed(3) : '—'}
              description={agreement ? `${t('trùng', 'exact')} ${pct(agreement.exact)} · ${disagreements.length} ${t('thẻ khác', 'differ')}` : t('Cần phiếu người 2', 'Needs reviewer 2')} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('Thước đo theo phương pháp', 'Metrics by method')}</CardTitle>
              <CardDescription>{t(
                `Trung bình trên ${summary.profileCount} hồ sơ (${summary.positiveProfileCount} hồ sơ có ít nhất 1 thẻ mức 2). Trúng = có ít nhất 1 gợi ý trong Top 5 được chấm mức 2. Với G, một bước gồm các module thay thế: "dễ" = có ít nhất 1 phương án mức 2, "chặt" = mọi phương án đều mức 2.`,
                `Means over ${summary.profileCount} profiles (${summary.positiveProfileCount} with at least one grade-2 card). A hit is a Top-5 item graded 2.`)}</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="rq1-v3-metrics">
                <thead><tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-3">{t('Phương pháp', 'Method')}</th><th className="pr-3">HR@5</th><th className="pr-3">{t('HR@5 chặt', 'HR@5 strict')}</th>
                  <th className="pr-3">P@5</th><th className="pr-3">{t('P@5 chặt', 'P@5 strict')}</th><th className="pr-3">{t('Phủ nhu cầu@5', 'Need cov.@5')}</th><th>nDCG@5</th>
                </tr></thead>
                <tbody>{RQ1_V3_METHODS.map(m => (
                  <tr key={m} className={cn('border-b border-border last:border-0', m === 'G' && 'bg-secondary/40')}>
                    <td className="py-2 pr-3 font-medium">{METHOD_LABEL[m][isVi ? 'vi' : 'en']}</td>
                    <td className="pr-3">{pct(summary.means[m].hit)}</td><td className="pr-3">{pct(summary.means[m].hitStrict)}</td>
                    <td className="pr-3">{pct(summary.means[m].precision)}</td><td className="pr-3">{pct(summary.means[m].precisionStrict)}</td>
                    <td className="pr-3">{pct(summary.means[m].needCoverage)}</td><td>{pct(summary.means[m].ndcg)}</td>
                  </tr>))}
                </tbody>
              </table>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {(['G-C', 'G-G0', 'G-R'] as const).map(k => (
                  <div key={k} className="space-y-1 rounded-md border border-border bg-muted/40 p-3 text-sm">
                    <p className="font-semibold">{k} · {t('so cặp, KTC 95% bootstrap (điểm %)', 'paired, 95% bootstrap CI (pp)')}</p>
                    <p>HR@5: {ci(summary.paired[k].hit)}</p>
                    <p>{t('Phủ nhu cầu', 'Need coverage')}: {ci(summary.paired[k].needCoverage)}</p>
                    <p>P@5: {ci(summary.paired[k].precision)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                {([['byStratum', t('Theo độ dài lộ trình', 'By pathway length')], ['byRoleLevel', t('Theo cấp', 'By role level')]] as const).map(([key, title]) => (
                  <div key={key} className="rounded-md border border-border p-3">
                    <p className="mb-2 font-semibold">{title} · HR@5</p>
                    {Object.entries(summary[key]).map(([g, v]) => (
                      <p key={g}><span className="font-medium">{g === 'STEPS_LE5' ? t('≤ 5 bước', '≤ 5 steps') : g === 'STEPS_GT5' ? t('> 5 bước', '> 5 steps') : g}</span> (n={v.n}): {(['G', 'C', 'R'] as const).map(m => `${m} ${pct(v.hit[m])}`).join(' · ')}</p>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Per-profile comparator */}
      <Card>
        <CardHeader className="space-y-1 pb-3">
          <CardTitle className="text-base">{t('So sánh theo hồ sơ: Đồ thị · Nội dung · Thẩm định', 'Per profile: Graph · Content · Panel')}</CardTitle>
          <CardDescription>{t('Chọn một hồ sơ bên trái để xem Top 5 của từng phương pháp và điểm của từng người chấm (N1, N2, Cuối). Ô tô xanh là thẻ trúng (mức 2) theo phiếu đang dùng để tính.', 'Pick a profile to see each method’s Top 5 and every reviewer’s grade (R1, R2, Final). Green = hit (grade 2) under the scoring form.')}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Select size="sm" aria-label={t('Lọc theo cấp', 'Filter by level')} value={filters.level} onChange={v => setFilters(f => ({ ...f, level: v }))}
                options={[{ value: 'ALL', label: t('Mọi cấp', 'All levels') }, ...['Junior', 'Middle', 'Senior'].map(l => ({ value: l, label: l }))]} />
              <Select size="sm" aria-label={t('Lọc theo độ dài lộ trình', 'Filter by pathway length')} value={filters.length} onChange={v => setFilters(f => ({ ...f, length: v }))}
                options={[{ value: 'ALL', label: t('Mọi độ dài', 'Any length') }, { value: 'STEPS_LE5', label: t('≤ 5 bước', '≤ 5 steps') }, { value: 'STEPS_GT5', label: t('> 5 bước', '> 5 steps') }]} />
            </div>
            <label className="flex items-center gap-2 text-caption text-muted-foreground">
              <input type="checkbox" checked={filters.differs} disabled={!scores} onChange={e => setFilters(f => ({ ...f, differs: e.target.checked }))} />
              {t('Chỉ hồ sơ G và C khác kết quả', 'Only profiles where G and C differ')}
            </label>
            <ul className="grid max-h-[560px] gap-1 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-1" data-testid="rq1-profile-list">
              {visible.map(p => {
                const s = scoreById.get(p.profileId)
                const idx = run.profiles.indexOf(p)
                return (
                  <li key={p.profileId}>
                    <button type="button" onClick={() => setSelected(p.profileId)}
                      className={cn('flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-body-sm',
                        p.profileId === profile.profileId ? 'border-primary bg-secondary' : 'border-border bg-card hover:bg-muted/50')}>
                      <span className="min-w-0">
                        <span className="font-semibold text-foreground">HS{String(idx + 1).padStart(2, '0')}</span>{' '}
                        <span className="text-caption text-muted-foreground">{p.roleLevel} · {p.needs.length} {t('nhu cầu', 'needs')}</span>
                      </span>
                      {s && <span className="flex gap-1 text-[11px] font-semibold">
                        <span className={s.methods.G.hit ? 'text-success' : 'text-muted-foreground'}>G{s.methods.G.hit ? '✓' : '✗'}</span>
                        <span className={s.methods.C.hit ? 'text-success' : 'text-muted-foreground'}>C{s.methods.C.hit ? '✓' : '✗'}</span>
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
              <p className="font-semibold text-foreground">HS{String(sheetIndex + 1).padStart(2, '0')} · {profile.profileId} · Application Developer – {profile.roleLevel} · {t(`lộ trình ${profile.pathwayLength} bước`, `${profile.pathwayLength}-step pathway`)}</p>
              <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
                {profile.needs.map(n => <p key={n.code} className="text-muted-foreground"><span className="font-semibold text-foreground">{n.code}</span> {n.skillName} – {LEVEL_LABEL_VI[n.knowledgeLevel]}</p>)}
              </div>
              {scoringForm && (
                <p className="mt-2 text-caption text-foreground" data-testid="rq1-profile-verdict">
                  {t('Kết luận', 'Verdict')}: G {firstHit('G') ? t(`trúng ở bước ${firstHit('G')}`, `hit at step ${firstHit('G')}`) : t('không trúng', 'no hit')} · C {firstHit('C') ? t(`trúng ở hạng ${firstHit('C')}`, `hit at rank ${firstHit('C')}`) : t('không trúng', 'no hit')}
                  {forms.a && forms.b ? ` · ${t(`hai người chấm lệch ${profileDisagree}/${profile.pool.length} thẻ`, `reviewers differ on ${profileDisagree}/${profile.pool.length} cards`)}` : ''}
                </p>
              )}
            </div>
            <div className="grid gap-3 lg:grid-cols-3" data-testid="rq1-v3-top5">
              <div className="space-y-2 rounded-md border border-primary/40 p-3">
                <p className="text-eyebrow font-bold uppercase text-primary">{METHOD_LABEL.G[isVi ? 'vi' : 'en']}</p>
                {profile.methods.G.map(u => (
                  <div key={u.rank} className="space-y-1 border-l-2 border-primary/40 pl-2">
                    <p className="text-caption text-muted-foreground">{t('Bước', 'Step')} {u.rank} · {u.needCode}{u.moduleIds.length > 1 ? ` · ${u.moduleIds.length} ${t('phương án thay thế', 'alternatives')}` : ''}</p>
                    {u.moduleIds.map(id => <ModuleLine key={id} id={id} />)}
                  </div>
                ))}
                {profile.methods.G.length < 5 && <p className="text-caption text-muted-foreground">{t(`Lộ trình chỉ có ${profile.methods.G.length} bước; không điền thêm.`, 'Shorter pathway; no fill-in.')}</p>}
              </div>
              <div className="space-y-2 rounded-md border border-border p-3">
                <p className="text-eyebrow font-bold uppercase text-primary">{METHOD_LABEL.C[isVi ? 'vi' : 'en']}</p>
                {profile.methods.C.map(u => (
                  <div key={u.rank} className="space-y-0.5">
                    <p className="text-caption text-muted-foreground">#{u.rank} · {t('độ giống', 'cosine')} {u.score?.toFixed(3)}</p>
                    <ModuleLine id={u.moduleIds[0]} />
                  </div>
                ))}
              </div>
              <div className="space-y-2 rounded-md border border-border p-3">
                <p className="text-eyebrow font-bold uppercase text-primary">{t('Thẩm định · toàn bộ thẻ', 'Panel · all cards')}</p>
                {!anyForm && <p className="text-sm text-muted-foreground">{t('Nộp phiếu đã chấm ở bước ③ để hiển thị.', 'Upload graded forms in step ③.')}</p>}
                {anyForm && [...profile.pool]
                  .sort((x, y) => (basisMap.get(`${profile.profileId}|${y.moduleId}`)?.grade ?? 0) - (basisMap.get(`${profile.profileId}|${x.moduleId}`)?.grade ?? 0) || x.code.localeCompare(y.code))
                  .map(c => (
                    <div key={c.code} className="space-y-0.5">
                      <p className="text-caption text-muted-foreground">{t('Thẻ', 'Card')} {c.code}</p>
                      <ModuleLine id={c.moduleId} />
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
