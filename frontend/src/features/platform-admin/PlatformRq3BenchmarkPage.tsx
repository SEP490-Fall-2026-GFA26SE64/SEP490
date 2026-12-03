import * as React from 'react'
import { CheckCircle2, Download, FlaskConical, Play } from 'lucide-react'
import { useTranslation } from '../../shared/i18n/LanguageContext'
import { useToast } from '../../shared/hooks/useToast'
import { WorkspaceLayout } from '../../shared/layouts/WorkspaceLayout'
import { Badge } from '../../shared/components/ui/Badge'
import { Button } from '../../shared/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../shared/components/ui/Card'
import { PageHeader } from '../../shared/components/ui/PageHeader'
import { PageLoader } from '../../shared/components/ui/PageLoader'
import { Select } from '../../shared/components/ui/Select'
import { StatCard } from '../../shared/components/ui/StatCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../shared/components/ui/Tabs'
import {
  buildRq3ProfilesCsv,
  fetchBuiltInRq3Report,
  formatSigned,
  type Rq3ExperimentReport,
} from './rq3BenchmarkEngine'
import { Rq3LearnerInspectorTab } from './Rq3LearnerInspectorTab'
import { Rq3StrataAndSensitivityTab } from './Rq3StrataAndSensitivityTab'
import { demoStamp } from './researchDemoStamp'
import { fetchRq3Replay, RQ3_REPLAY_RUNS, type Rq3ReplayData } from './rq3ReplayEngine'
import { Rq3CompletionSummary, Rq3LearnerReplay } from './Rq3ReplayPanel'

const ALL_LEARNERS = 'ALL'

export function PlatformRq3BenchmarkPage() {
  const { language } = useTranslation()
  const isVi = language === 'vi'
  const copy = (vi: string, en: string) => (isVi ? vi : en)
  const { toast } = useToast()

  const [report, setReport] = React.useState<Rq3ExperimentReport | null>(null)
  const [loading, setLoading] = React.useState<boolean>(true)
  const [isRunning, setIsRunning] = React.useState<boolean>(false)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [activeTab, setActiveTab] = React.useState<string>('overview')
  // Run configuration: which saved run to replay, which learner, which replicate.
  const [runId, setRunId] = React.useState<string>(RQ3_REPLAY_RUNS[0].runId)
  const [learner, setLearner] = React.useState<string>(ALL_LEARNERS)
  const [replicate, setReplicate] = React.useState<number>(1)
  const [replays, setReplays] = React.useState<Record<string, Rq3ReplayData>>({})
  const [runToken, setRunToken] = React.useState<number>(0)
  const [shown, setShown] = React.useState<{ runId: string; learner: string; replicate: number } | null>(null)
  const runConfig = RQ3_REPLAY_RUNS.find((r) => r.runId === runId) ?? RQ3_REPLAY_RUNS[0]

  React.useEffect(() => {
    let mounted = true
    fetchBuiltInRq3Report()
      .then((data) => {
        if (!mounted) return
        setReport(data)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!mounted) return
        setLoadError(err instanceof Error ? err.message : 'Unable to load RQ3 experiment report')
        setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const handleRun = async () => {
    if (isRunning) return
    setIsRunning(true)
    setLoadError(null)
    try {
      const data = replays[runId] ?? (await fetchRq3Replay(runId))
      if (!replays[runId]) setReplays((prev) => ({ ...prev, [runId]: data }))
      setShown({ runId, learner, replicate })
      setRunToken((n) => n + 1)
      toast({
        title: copy('Đang phát lại mô phỏng đã lưu', 'Replaying the saved simulation'),
        description: copy(
          `Run ${data.runId} · seed ${data.baseSeed} · ${learner === ALL_LEARNERS ? '100 hồ sơ' : learner} · không mô phỏng lại, số liệu trùng với báo cáo.`,
          `Run ${data.runId} · seed ${data.baseSeed} · ${learner === ALL_LEARNERS ? '100 profiles' : learner} · not re-simulated; numbers match the report.`,
        ),
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load the saved run'
      setLoadError(msg)
      toast({ variant: 'destructive', title: copy('Không thể tải run đã lưu', 'Unable to load the saved run'), description: msg })
    } finally {
      setIsRunning(false)
    }
  }

  const handleDownloadJson = () => {
    if (!report) return
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${report.experimentId}-web-${demoStamp()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadCsv = () => {
    if (!report) return
    const csv = buildRq3ProfilesCsv(report)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${report.experimentId}-profiles-web-${demoStamp()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <WorkspaceLayout>
      <div className="mx-auto max-w-7xl space-y-5 p-3 sm:p-6">
        <PageHeader
          forceShowTitle
          icon={<FlaskConical aria-hidden size={24} />}
          title={copy('RQ3 · Hiệu quả lộ trình thích ứng', 'RQ3 · Adaptive pathway efficiency')}
          description={copy(
            'Với cùng hồ sơ, lộ trình ban đầu và ngân sách, lộ trình thích ứng có giúp người học tiến gần vai trò mục tiêu hơn không?',
            'With the same profiles, starting pathways and activity budget, does adaptation bring learners closer to their target roles?',
          )}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={handleDownloadCsv} disabled={!report} data-testid="rq3-export-csv">
                <Download aria-hidden size={16} />
                <span className="ml-1.5">{copy('Xuất CSV (100 hồ sơ)', 'Export CSV (100 profiles)')}</span>
              </Button>
              <Button variant="outline" onClick={handleDownloadJson} disabled={!report} data-testid="rq3-export-json">
                <Download aria-hidden size={16} />
                <span className="ml-1.5">{copy('Xuất JSON', 'Export JSON')}</span>
              </Button>
            </div>
          }
        />

        {loading ? (
          <PageLoader />
        ) : loadError || !report ? (
          <Card>
            <CardHeader>
              <CardTitle>{copy('Không thể tải dữ liệu thực nghiệm RQ3', 'Unable to load RQ3 experiment report')}</CardTitle>
              <CardDescription>{loadError}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="primary" onClick={() => window.location.reload()}>
                {copy('Thử tải lại', 'Retry loading')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card data-testid="rq3-run-config">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{copy('Cấu hình chạy', 'Run configuration')}</CardTitle>
                <CardDescription>
                  {copy(
                    'Chọn chế độ, học viên và lần lặp rồi bấm Chạy mô phỏng. Trang phát lại nhật ký sự kiện mà Rq3SimulationRunner đã lưu, nên mọi con số trùng với báo cáo; không có mô phỏng mới nào được chạy.',
                    'Pick a mode, learner and replicate, then press Run. The page replays the event log saved by Rq3SimulationRunner, so every number matches the report; nothing is re-simulated.',
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid items-end gap-3 md:grid-cols-[1.4fr_1.4fr_0.6fr_auto]">
                  <label className="space-y-1 text-body-sm font-medium">
                    <span>{copy('Chế độ', 'Mode')}</span>
                    <Select
                      aria-label={copy('Chế độ chạy', 'Run mode')}
                      value={runId}
                      onChange={setRunId}
                      options={RQ3_REPLAY_RUNS.map((r) => ({ value: r.runId, label: isVi ? r.labelVi : r.labelEn, description: r.runId }))}
                    />
                  </label>
                  <label className="space-y-1 text-body-sm font-medium">
                    <span>{copy('Học viên', 'Learner')}</span>
                    <Select
                      aria-label={copy('Học viên', 'Learner')}
                      value={learner}
                      onChange={setLearner}
                      options={[
                        { value: ALL_LEARNERS, label: copy('Tất cả 100 học viên (tổng hợp)', 'All 100 learners (aggregate)') },
                        ...report.profiles.map((p) => ({ value: p.profileId, label: `${p.profileId} · ${p.roleLevel} · ${copy('lỗ hổng', 'gap')} ${p.initialGapCount}` })),
                      ]}
                    />
                  </label>
                  <label className="space-y-1 text-body-sm font-medium">
                    <span>{copy('Lần lặp', 'Replicate')}</span>
                    <Select
                      aria-label={copy('Lần lặp', 'Replicate')}
                      value={String(replicate)}
                      onChange={(v) => setReplicate(Number(v))}
                      disabled={learner === ALL_LEARNERS}
                      options={Array.from({ length: report.replicates }, (_, i) => ({ value: String(i + 1), label: `${i + 1} / ${report.replicates}` }))}
                    />
                  </label>
                  <Button variant="primary" onClick={handleRun} disabled={isRunning} data-testid="rq3-run-button">
                    <Play aria-hidden size={16} />
                    <span className="ml-1.5">{isRunning ? copy('Đang tải run...', 'Loading run...') : copy('Chạy mô phỏng', 'Run simulation')}</span>
                  </Button>
                </div>
                <p className="mt-2 text-caption text-muted-foreground">
                  {runConfig.mode === 'BUDGET'
                    ? copy('Ngân sách 40: mỗi lượt học hoặc thi tốn 1 đơn vị; dừng khi hết 40 đơn vị hoặc khi lộ trình hoàn tất.', 'Budget 40: each learning action or assessment costs 1 unit; stops at 40 units or when the pathway is released.')
                    : copy('Chạy tới khi hoàn thành: không giới hạn ngân sách (trần an toàn 1.000), mỗi lượt chạy tới khi lộ trình hoàn tất.', 'Until completion: no budget limit (safety cap 1,000); each run continues until the pathway is released.')}
                </p>
                {shown && replays[shown.runId] && (
                  <p className="mt-1 text-caption font-medium text-foreground" data-testid="rq3-run-status">
                    {copy('Đang hiển thị', 'Showing')}: run {shown.runId} · seed {replays[shown.runId].baseSeed} ·{' '}
                    {shown.learner === ALL_LEARNERS ? copy('100 học viên', '100 learners') : `${shown.learner} · ${copy('lần lặp', 'replicate')} ${shown.replicate}`}
                  </p>
                )}
              </CardContent>
            </Card>

            {shown && shown.learner !== ALL_LEARNERS && replays[shown.runId] ? (
              <Rq3LearnerReplay key={`${shown.runId}|${shown.learner}|${shown.replicate}|${runToken}`} data={replays[shown.runId]} profileId={shown.learner} replicate={shown.replicate} isVi={isVi} autoPlay />
            ) : shown && replays[shown.runId]?.untilCompletion ? (
              <Rq3CompletionSummary data={replays[shown.runId]} isVi={isVi} />
            ) : (
            <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title={copy('Hồ sơ & Lần lặp', 'Cohort & Replicates')}
                value={`${report.profileCount} × ${report.replicates}`}
                description="34 Junior · 33 Middle · 33 Senior (Seed 20261125)"
              />
              <StatCard
                title={copy('Chênh lệch khoảng cách ΔD(40)', 'Paired distance gain ΔD(40)')}
                value={formatSigned(report.deltaTargetDistanceA0vsS0.mean)}
                description={`95% CI: [${formatSigned(report.deltaTargetDistanceA0vsS0.ci95Low)}, ${formatSigned(report.deltaTargetDistanceA0vsS0.ci95High)}]`}
              />
              <StatCard
                title={copy('Giảm lỗ hổng bắt buộc ΔD_gap(40)', 'Mandatory gap gain ΔD_gap(40)')}
                value={formatSigned(report.deltaGapDistanceA0vsS0.mean)}
                description={`S0: ${report.s0MeanGapTrajectory['40']?.toFixed(4)} → A0: ${report.a0MeanGapTrajectory['40']?.toFixed(4)}`}
              />
              <StatCard
                title={copy('Tỷ lệ thắng / Hòa / Thua (A0 vs S0)', 'Win / Tie / Loss (A0 vs S0)')}
                value={`${report.a0WinsOverS0} / ${report.a0TiesWithS0} / ${report.a0LossesToS0}`}
                description={copy(
                  `Hoàn tất lộ trình: A0 ${(report.a0ReleaseRate * 100).toFixed(1)}% vs S0 ${(report.s0ReleaseRate * 100).toFixed(1)}%`,
                  `Pathway release: A0 ${(report.a0ReleaseRate * 100).toFixed(1)}% vs S0 ${(report.s0ReleaseRate * 100).toFixed(1)}%`,
                )}
              />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList>
                <TabsTrigger value="overview" data-testid="rq3-tab-overview">
                  {copy('1. Quỹ đạo & Kết quả Tổng quan', '1. Trajectory & Primary Comparison')}
                </TabsTrigger>
                <TabsTrigger value="strata-sensitivity" data-testid="rq3-tab-strata">
                  {copy('2. Phân tầng & Độ nhạy', '2. Strata & Sensitivity Analysis')}
                </TabsTrigger>
                <TabsTrigger value="learner-inspector" data-testid="rq3-tab-inspector">
                  {copy('3. Tra cứu 100 Hồ sơ Học viên', '3. 100-Profile Trajectory Inspector')}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle>
                          {copy(
                            'Quỹ đạo khoảng cách tới vai trò mục tiêu D(u, b) theo mốc ngân sách',
                            'Target Role Distance Trajectory D(u, b) Across Budget Checkpoints',
                          )}
                        </CardTitle>
                        <CardDescription>
                          {copy(
                            'D(u, b) = |T(u) \\ E(u, b)| ÷ |T(u)|. Mỗi lượt học hoặc làm bài đánh giá tốn 1 đơn vị ngân sách (tối đa 40 đơn vị).',
                            'D(u, b) = |T(u) \\ E(u, b)| ÷ |T(u)|. Each learning action or assessment attempt consumes 1 budget unit (40 units max).',
                          )}
                        </CardDescription>
                      </div>
                      <Badge variant="success">
                        <CheckCircle2 aria-hidden size={13} className="mr-1" />
                        {copy('Run đã đăng ký 20261125-r2 · ngân sách 40', 'Registered run 20261125-r2 · budget 40')}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="overflow-x-auto rounded-lg border border-border">
                      <table className="w-full text-left text-sm" data-testid="rq3-checkpoint-table">
                        <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                          <tr>
                            <th className="px-3 py-2.5">{copy('Mốc ngân sách (b)', 'Budget Checkpoint (b)')}</th>
                            <th className="px-3 py-2.5">S0 Static D(b)</th>
                            <th className="px-3 py-2.5">A0 Adaptive D(b)</th>
                            <th className="px-3 py-2.5">S1 Upfront D(b)</th>
                            <th className="px-3 py-2.5">ΔD (S0 − A0)</th>
                            <th className="px-3 py-2.5">S0 Gap D_gap(b)</th>
                            <th className="px-3 py-2.5">A0 Gap D_gap(b)</th>
                            <th className="px-3 py-2.5">ΔD_gap (S0 − A0)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {report.checkpoints.map((cp) => {
                            const k = String(cp)
                            const s0T = report.s0MeanTargetTrajectory[k] ?? 0
                            const a0T = report.a0MeanTargetTrajectory[k] ?? 0
                            const s1T = report.s1MeanTargetTrajectory[k] ?? 0
                            const diffT = s0T - a0T
                            const s0G = report.s0MeanGapTrajectory[k] ?? 0
                            const a0G = report.s0MeanGapTrajectory[k] !== undefined ? (report.a0MeanGapTrajectory[k] ?? 0) : 0
                            const diffG = s0G - a0G
                            return (
                              <tr key={cp} className="hover:bg-muted/30">
                                <td className="px-3 py-2.5 font-semibold text-foreground">
                                  {cp} {copy('đơn vị', 'units')}
                                </td>
                                <td className="px-3 py-2.5 font-mono">{s0T.toFixed(4)}</td>
                                <td className="px-3 py-2.5 font-mono font-semibold text-primary">{a0T.toFixed(4)}</td>
                                <td className="px-3 py-2.5 font-mono text-muted-foreground">{s1T.toFixed(4)}</td>
                                <td className="px-3 py-2.5 font-mono font-semibold">
                                  {diffT >= 0 ? '+' : ''}
                                  {diffT.toFixed(4)}
                                </td>
                                <td className="px-3 py-2.5 font-mono">{s0G.toFixed(4)}</td>
                                <td className="px-3 py-2.5 font-mono font-semibold text-primary">{a0G.toFixed(4)}</td>
                                <td className="px-3 py-2.5 font-mono">
                                  {diffG >= 0 ? '+' : ''}
                                  {diffG.toFixed(4)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-border p-4">
                        <p className="font-semibold text-foreground">{copy('S0 · Lộ trình cố định', 'S0 · Primary Static Pathway')}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {copy(
                            'Giữ cố định danh sách nhu cầu học ban đầu. Ngân sách tiêu thụ trung bình: ',
                            'Keeps initial baseline-derived curriculum fixed. Mean budget consumed: ',
                          )}
                          <span className="font-mono font-semibold text-foreground">{report.s0MeanBudgetUsed.toFixed(2)}</span> / 40.
                        </p>
                      </div>
                      <div className="rounded-lg border border-primary/40 bg-secondary/40 p-4">
                        <p className="font-semibold text-foreground">{copy('A0 · Lộ trình thích ứng (Engine)', 'A0 · Adaptive Recalculation')}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {copy(
                            'Tự động bổ sung bước học tiên quyết khi bài đánh giá phát hiện thiếu hổng (trung bình +',
                            'Supplements prerequisite learning steps when assessment evidence reveals a gap (mean +',
                          )}
                          <span className="font-mono font-semibold text-primary">
                            {report.a0MeanSupplementedPrerequisites.toFixed(2)}
                          </span>{' '}
                          {copy('bước tiên quyết/hồ sơ).', 'prerequisite steps/profile).')}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-4">
                        <p className="font-semibold text-foreground">{copy('S1 · Tĩnh mở rộng tiên quyết trước', 'S1 · Upfront Prerequisite Static')}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {copy(
                            'Chèn trước toàn bộ tiên quyết chưa có bằng chứng chính thức ngay từ đầu (kể cả các kỹ năng đã miễn trừ baseline).',
                            'Pre-adds all unachieved prerequisites upfront before any assessment failure occurs (including baseline-exempt skills).',
                          )}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="strata-sensitivity">
                <Rq3StrataAndSensitivityTab report={report} isVi={isVi} />
              </TabsContent>

              <TabsContent value="learner-inspector">
                <Rq3LearnerInspectorTab report={report} isVi={isVi} />
              </TabsContent>
            </Tabs>
            </>
            )}
          </>
        )}
      </div>
    </WorkspaceLayout>
  )
}
