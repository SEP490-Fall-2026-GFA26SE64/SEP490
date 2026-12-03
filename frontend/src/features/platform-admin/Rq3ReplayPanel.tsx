import * as React from 'react'
import { ChevronsRight, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { Badge } from '../../shared/components/ui/Badge'
import { Button } from '../../shared/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../shared/components/ui/Card'
import { StatCard } from '../../shared/components/ui/StatCard'
import { cn } from '../../shared/lib/utils'
import {
  distanceAt,
  RQ3_POLICIES,
  replayEvents,
  replayHorizon,
  summarizeReplay,
  type Rq3Policy,
  type Rq3ReplayData,
  type Rq3ReplayEvent,
  type Rq3Requirement,
} from './rq3ReplayEngine'

const POLICY_LABEL: Record<Rq3Policy, { vi: string; en: string }> = {
  S0: { vi: 'S0 · Lộ trình cố định', en: 'S0 · Static pathway' },
  A0: { vi: 'A0 · Lộ trình thích ứng', en: 'A0 · Adaptive pathway' },
  S1: { vi: 'S1 · Thêm tiên quyết từ đầu', en: 'S1 · Upfront prerequisites' },
}
const POLICY_COLOR: Record<Rq3Policy, string> = {
  S0: 'hsl(var(--muted-foreground))',
  A0: 'hsl(var(--primary))',
  S1: 'hsl(var(--warning))',
}
const LEVEL_VI: Record<string, string> = { FOUNDATION: 'Nền tảng', INTERMEDIATE: 'Trung cấp', ADVANCED: 'Nâng cao' }

const fmtD = (d: number | null | undefined) => (d === null || d === undefined ? '—' : d.toFixed(3))

function reqLabel(r: Rq3Requirement, isVi: boolean) {
  return `${r.skillName} – ${isVi ? LEVEL_VI[r.level] ?? r.level : r.level.toLowerCase()}`
}

function describe(e: Rq3ReplayEvent, isVi: boolean): { title: string; detail: string[]; tone: 'learn' | 'pass' | 'fail' | 'stop' } {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  const detail: string[] = []
  if (e.supplementsAdded.length) detail.push(t('Bổ sung tiên quyết: ', 'Prerequisite added: ') + e.supplementsAdded.map(r => reqLabel(r, isVi)).join(', '))
  if (e.evidenceAdded.length) detail.push(t('Ghi nhận bằng chứng: ', 'Evidence recorded: ') + e.evidenceAdded.map(r => reqLabel(r, isVi)).join(', '))
  if (e.action === 'LEARN') {
    return { title: `${t('Học', 'Learn')}: ${e.moduleTitle ?? '—'}`, detail: [e.requirement ? reqLabel(e.requirement, isVi) : '', ...detail].filter(Boolean), tone: 'learn' }
  }
  if (e.action === 'STOP') {
    return {
      title: e.decision === 'PATHWAY_RELEASED' ? t('Dừng: hoàn tất lộ trình', 'Stop: pathway released') : t('Dừng: hết ngân sách', 'Stop: budget exhausted'),
      detail: [], tone: 'stop',
    }
  }
  const kind = e.action === 'RETAKE' ? t('Thi lại', 'Retake') : t('Thi', 'Assess')
  const verdict = e.mainPassed ? t('Đạt', 'Passed') : t('Trượt', 'Failed')
  const waiting = e.decision === 'WAITING_SUPPLEMENT' ? t(' · chờ học bổ sung', ' · waiting for supplement') : ''
  return {
    title: `${kind} ${t('lần', 'attempt')} ${e.attempt}: ${verdict}${waiting}`,
    detail: [e.requirement ? reqLabel(e.requirement, isVi) : '', ...detail].filter(Boolean),
    tone: e.mainPassed ? 'pass' : 'fail',
  }
}

function DistanceChart({ series, horizon, cursor, isVi }: { series: Record<Rq3Policy, Array<[number, number]>>; horizon: number; cursor: number; isVi: boolean }) {
  const W = 640, H = 170, L = 36, R = 10, T = 10, B = 24
  const x = (b: number) => L + (horizon ? (b / horizon) * (W - L - R) : 0)
  const y = (d: number) => T + (1 - d) * (H - T - B)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={isVi ? 'Biểu đồ khoảng cách D theo ngân sách' : 'Distance D by budget'} data-testid="rq3-replay-chart">
      {[0, 0.5, 1].map(v => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="hsl(var(--muted-foreground))">{v.toFixed(1)}</text>
        </g>
      ))}
      <text x={W - R} y={H - 6} textAnchor="end" fontSize="10" fill="hsl(var(--muted-foreground))">{isVi ? `ngân sách (0–${horizon})` : `budget (0–${horizon})`}</text>
      {RQ3_POLICIES.map(p => {
        const pts = series[p].filter(([b]) => b <= cursor)
        if (!pts.length) return null
        const d = pts.map(([b, v], i) => `${i ? 'L' : 'M'}${x(b).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
        return <path key={p} d={d} fill="none" stroke={POLICY_COLOR[p]} strokeWidth={p === 'A0' ? 2.5 : 1.8} />
      })}
      <line x1={x(cursor)} x2={x(cursor)} y1={T} y2={H - B} stroke="hsl(var(--foreground))" strokeDasharray="3 3" opacity={0.5} />
    </svg>
  )
}

/** Step-by-step replay of one learner and replicate: three policies side by side on a shared budget cursor. */
export function Rq3LearnerReplay({ data, profileId, replicate, isVi, autoPlay }: {
  data: Rq3ReplayData
  profileId: string
  replicate: number
  isVi: boolean
  /** Start playing on mount. The parent remounts this component (key) on every "Run". */
  autoPlay: boolean
}) {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  const profile = data.profiles[profileId]
  const events = React.useMemo(
    () => Object.fromEntries(RQ3_POLICIES.map(p => [p, replayEvents(data, profileId, p, replicate)])) as Record<Rq3Policy, Rq3ReplayEvent[]>,
    [data, profileId, replicate],
  )
  const horizon = React.useMemo(() => replayHorizon(data, profileId, replicate), [data, profileId, replicate])
  const [cursor, setCursor] = React.useState(0)
  const [playRequested, setPlaying] = React.useState(autoPlay)
  const [speedMs, setSpeedMs] = React.useState(350)
  const playing = playRequested && cursor < horizon

  React.useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setCursor(c => Math.min(horizon, c + 1)), speedMs)
    return () => window.clearTimeout(id)
  }, [playing, cursor, horizon, speedMs])

  const series = React.useMemo(() => Object.fromEntries(RQ3_POLICIES.map(p => {
    const pts: Array<[number, number]> = [[0, profile.baselineTargetDistance]]
    for (let b = 1; b <= horizon; b++) pts.push([b, distanceAt(events[p], profile.baselineTargetDistance, b)])
    return [p, pts]
  })) as Record<Rq3Policy, Array<[number, number]>>, [events, horizon, profile])

  const listRefs = React.useRef<Partial<Record<Rq3Policy, HTMLOListElement | null>>>({})
  React.useEffect(() => {
    for (const p of RQ3_POLICIES) { const el = listRefs.current[p]; if (el) el.scrollTop = el.scrollHeight }
  }, [cursor])

  return (
    <div className="space-y-4" data-testid="rq3-learner-replay">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-mono text-base">{profileId}</CardTitle>
              <CardDescription>
                {profile.roleLevel} · {t('khoảng cách ban đầu', 'starting distance')} D = {fmtD(profile.baselineTargetDistance)} · {profile.targetRequirementCount} {t('yêu cầu mục tiêu', 'target requirements')} · {t('lần lặp', 'replicate')} {replicate}/{data.replicates}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={playing ? 'outline' : 'primary'} size="sm" onClick={() => { if (cursor >= horizon) { setCursor(0); setPlaying(true) } else setPlaying(!playing) }} data-testid="rq3-replay-play">
                {playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
                <span className="ml-1.5">{playing ? t('Tạm dừng', 'Pause') : t('Phát', 'Play')}</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setPlaying(false); setCursor(c => Math.min(horizon, c + 1)) }} disabled={cursor >= horizon} data-testid="rq3-replay-step">
                <StepForward size={14} aria-hidden /><span className="ml-1.5">{t('Từng bước', 'Step')}</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setPlaying(false); setCursor(horizon) }} data-testid="rq3-replay-end">
                <ChevronsRight size={14} aria-hidden /><span className="ml-1.5">{t('Tới cuối', 'To end')}</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setPlaying(false); setCursor(0) }}>
                <RotateCcw size={14} aria-hidden /><span className="ml-1.5">{t('Về 0', 'Reset')}</span>
              </Button>
              <select aria-label={t('Tốc độ phát', 'Playback speed')} className="h-8 rounded-md border border-border bg-card px-2 text-body-sm" value={speedMs} onChange={e => setSpeedMs(Number(e.target.value))}>
                <option value={700}>{t('Chậm', 'Slow')}</option>
                <option value={350}>{t('Vừa', 'Normal')}</option>
                <option value={80}>{t('Nhanh', 'Fast')}</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-3">
            <input type="range" min={0} max={horizon} value={cursor} onChange={e => { setPlaying(false); setCursor(Number(e.target.value)) }} className="w-full accent-[hsl(var(--primary))]" aria-label={t('Ngân sách đã dùng', 'Budget used')} />
            <span className="whitespace-nowrap font-mono text-body-sm" data-testid="rq3-replay-cursor">{cursor} / {horizon} {t('đơn vị', 'units')}</span>
          </div>
          <DistanceChart series={series} horizon={horizon} cursor={cursor} isVi={isVi} />
          <div className="flex flex-wrap gap-4 text-caption text-muted-foreground">
            {RQ3_POLICIES.map(p => (
              <span key={p} className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-5" style={{ background: POLICY_COLOR[p] }} />{isVi ? POLICY_LABEL[p].vi : POLICY_LABEL[p].en}</span>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        {RQ3_POLICIES.map(p => {
          const s = summarizeReplay(events[p], profile.baselineTargetDistance, cursor)
          const shown = events[p].filter(e => e.budgetUsed <= cursor)
          return (
            <Card key={p} className={cn(p === 'A0' && 'border-primary/40')} data-testid={`rq3-lane-${p}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{isVi ? POLICY_LABEL[p].vi : POLICY_LABEL[p].en}</CardTitle>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="outline">D = {fmtD(s.finalDistance)}</Badge>
                  <Badge variant="outline">{t('Học', 'Learn')} {s.learn}</Badge>
                  <Badge variant="outline">{t('Thi', 'Assess')} {s.assessments}</Badge>
                  <Badge variant={s.retakes ? 'warning' : 'outline'}>{t('Thi lại', 'Retakes')} {s.retakes}</Badge>
                  {p !== 'S0' && <Badge variant="outline">{t('Bổ sung', 'Supplements')} {s.supplements}</Badge>}
                  {s.stopReason && <Badge variant={s.released ? 'success' : 'destructive'}>{s.released ? t('Hoàn tất', 'Released') : t('Hết ngân sách', 'Budget exhausted')}</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                <ol ref={el => { listRefs.current[p] = el }} className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                  {shown.length === 0 && <li className="text-body-sm text-muted-foreground">{t('Chưa có bước nào. Bấm Phát.', 'No steps yet. Press Play.')}</li>}
                  {shown.map(e => {
                    const d = describe(e, isVi)
                    return (
                      <li key={e.seq} className={cn('rounded-md border px-2.5 py-1.5 text-body-sm',
                        d.tone === 'pass' && 'border-success/40 bg-success/5',
                        d.tone === 'fail' && 'border-destructive/30 bg-destructive/5',
                        d.tone === 'stop' && 'border-primary/40 bg-secondary',
                        d.tone === 'learn' && 'border-border bg-card')}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium text-foreground">{d.title}</span>
                          <span className="shrink-0 font-mono text-caption text-muted-foreground">b={e.budgetUsed}{e.dAfter !== null && e.dBefore !== null && e.dAfter !== e.dBefore ? ` · D ${fmtD(e.dBefore)}→${fmtD(e.dAfter)}` : ''}</span>
                        </div>
                        {d.detail.map(x => <div key={x} className="text-caption text-muted-foreground">{x}</div>)}
                      </li>
                    )
                  })}
                </ol>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

/** Aggregate outcomes of the until-completion run, exactly as Rq3SimulationRunner reported them. */
export function Rq3CompletionSummary({ data, isVi }: { data: Rq3ReplayData; isVi: boolean }) {
  const t = (vi: string, en: string) => (isVi ? vi : en)
  const c = data.completion
  if (!c) return null
  const row = (p: Rq3Policy) => c.outcomes.find(o => o.policy === p)
  const a0s0 = c.headToHead.find(h => h.comparison === 'A0 vs S0')
  return (
    <div className="space-y-4" data-testid="rq3-completion-summary">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {RQ3_POLICIES.map(p => (
          <StatCard key={p} title={`${isVi ? POLICY_LABEL[p].vi : POLICY_LABEL[p].en} · ${t('tổng số bước', 'total steps')}`}
            value={row(p)?.meanTotalSteps.toFixed(2) ?? '—'}
            description={`${t('Thi lại', 'Retakes')} ${row(p)?.meanRetakes.toFixed(2)} · ${t('dậm chân', 'stall')} ${((row(p)?.stallRate ?? 0) * 100).toFixed(1)}%`} />
        ))}
        {a0s0 && (
          <StatCard title={t('A0 so với S0 (bớt bước)', 'A0 vs S0 (steps saved)')} value={`${a0s0.deltaTotalSteps.mean.toFixed(2)}`}
            description={`95% CI [${a0s0.deltaTotalSteps.ci95Low.toFixed(2)}; ${a0s0.deltaTotalSteps.ci95High.toFixed(2)}] · ${t('thắng/hòa/thua', 'win/tie/loss')} ${a0s0.a0Wins}/${a0s0.ties}/${a0s0.a0Losses}`} />
        )}
      </div>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('Chạy tới khi hoàn thành: kết quả theo chính sách', 'Until completion: outcomes by policy')}</CardTitle>
          <CardDescription>
            {t(`Tổng số bước = ${c.totalStepsDefinition === 'distinct assigned modules + retakes' ? 'số học phần được giao + số lần thi lại' : c.totalStepsDefinition}. Trần an toàn ${c.safetyCap} đơn vị. Giờ lãng phí giả định ${c.hoursPerRetake} giờ cho mỗi lần thi lại.`,
              `Total steps = ${c.totalStepsDefinition}. Safety cap ${c.safetyCap} units. Wasted hours assume ${c.hoursPerRetake} h per retake.`)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-body-sm">
              <thead className="border-b border-border bg-muted/60 text-caption uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">{t('Chính sách', 'Policy')}</th>
                  <th className="px-3 py-2">{t('Hoàn tất', 'Completed')}</th>
                  <th className="px-3 py-2">{t('Học phần được giao', 'Assigned modules')}</th>
                  <th className="px-3 py-2">{t('Thi lại', 'Retakes')}</th>
                  <th className="px-3 py-2">{t('Tổng bước (TB / trung vị)', 'Total steps (mean / median)')}</th>
                  <th className="px-3 py-2">{t('Tỷ lệ dậm chân', 'Stall rate')}</th>
                  <th className="px-3 py-2">{t('Giờ lãng phí', 'Wasted hours')}</th>
                  <th className="px-3 py-2">D {t('chính thức cuối', 'official final')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {RQ3_POLICIES.map(p => {
                  const o = row(p)
                  if (!o) return null
                  return (
                    <tr key={p} className={cn(p === 'A0' && 'bg-secondary/40')}>
                      <td className="px-3 py-2 font-semibold">{isVi ? POLICY_LABEL[p].vi : POLICY_LABEL[p].en}</td>
                      <td className="px-3 py-2 font-mono">{o.completedCount}/{o.runs}</td>
                      <td className="px-3 py-2 font-mono">{o.meanAssignedModules.toFixed(2)}</td>
                      <td className="px-3 py-2 font-mono">{o.meanRetakes.toFixed(2)}</td>
                      <td className="px-3 py-2 font-mono">{o.meanTotalSteps.toFixed(2)} / {o.medianTotalSteps}</td>
                      <td className="px-3 py-2 font-mono">{(o.stallRate * 100).toFixed(1)}%</td>
                      <td className="px-3 py-2 font-mono">{o.meanWastedHours.toFixed(1)}</td>
                      <td className="px-3 py-2 font-mono">{o.meanOfficialTargetDistance.toFixed(4)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
