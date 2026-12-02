import * as XLSX from 'xlsx'
import type { Rq1ProfilePathwayResult } from './rq1BenchmarkEngine'
import {
  RQ1_OFFICIAL_RUN_ID,
  buildRq1ShortlistReport,
  type Rq1EngineSummary,
  type Rq1PairedDifference,
  type Rq1ShortlistMetrics,
  type Rq1ShortlistReport,
} from './rq1ShortlistReport'
import { demoStamp } from './researchDemoStamp'

export interface Rq1ShortlistExportInput {
  results: Rq1ProfilePathwayResult[]
  reference: Rq1EngineSummary & { shortlist: Map<string, string[]> }
  profilesFileName: string | null
  shortlistFileName: string | null
}

/** The page's demo run as a report with the same structure as results/rq1/<runId>/report.json. */
export function buildRq1WebDemoReport(input: Rq1ShortlistExportInput, now: Date = new Date()): Rq1ShortlistReport {
  return buildRq1ShortlistReport(`rq1-web-${demoStamp(now)}`, input.results, input.reference.shortlist, input.reference)
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/** Downloads <runId>.json; compare it with results/rq1/20261126-final/report.json, ignoring runId. */
export function downloadRq1ShortlistJson(report: Rq1ShortlistReport) {
  download(new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }), `${report.runId}.json`)
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const ci = (d: Rq1PairedDifference, asPct = false) => {
  const f = (x: number) => (asPct ? `${(x * 100).toFixed(1)}` : x.toFixed(3))
  return `${f(d.mean)} [${f(d.ci95Low)}, ${f(d.ci95High)}]`
}
const levelRow = (label: string, m: Rq1ShortlistMetrics) => ({
  Group: label,
  Profiles: m.profiles,
  'G0 Hit Rate@5': pct(m.g0HitRateAt5),
  'C0 Hit Rate@5': pct(m.c0HitRateAt5),
  'G0 mean matches': m.g0MeanMatches,
  'C0 mean matches': m.c0MeanMatches,
  'G0 Precision@5': m.g0PrecisionAt5,
  'C0 Precision@5': m.c0PrecisionAt5,
  'G0 shortlist recall': m.g0ShortlistRecall,
  'C0 shortlist recall': m.c0ShortlistRecall,
})

/** Downloads <runId>.xlsx with run info, summary, results by level and the 50 profiles. */
export function downloadRq1ShortlistExcel(report: Rq1ShortlistReport, input: Rq1ShortlistExportInput, now: Date = new Date()) {
  const wb = XLSX.utils.book_new()
  const info = [
    { Field: 'Run ID', Value: report.runId },
    { Field: 'Exported at', Value: now.toLocaleString() },
    { Field: 'Profiles file (Step 1)', Value: input.profilesFileName ?? '' },
    { Field: 'Consensus shortlist file (Step 2)', Value: input.shortlistFileName ?? '' },
    { Field: 'Method', Value: report.method },
    { Field: 'Bootstrap', Value: `${report.bootstrapResamples} resamples, seed ${report.seedForBootstrap}` },
    { Field: 'Official run to compare with', Value: `documents/research/results/rq1/${RQ1_OFFICIAL_RUN_ID}/report.json (ignore runId)` },
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(info), '00_Run_Info')

  const o = report.overall
  const p = report.pairedDifferenceG0minusC0
  const w = report.winsTiesLossesOnMatches
  const summary = [
    { Metric: 'Profiles with ≥ 1 match', 'G0 (graph)': `${o.g0Hits}/${o.profiles}`, 'C0 (TF-IDF)': `${o.c0Hits}/${o.profiles}`, 'G0 − C0 (95% CI)': '' },
    { Metric: 'Hit Rate@5', 'G0 (graph)': pct(o.g0HitRateAt5), 'C0 (TF-IDF)': pct(o.c0HitRateAt5), 'G0 − C0 (95% CI)': `${ci(p.hitRateAt5, true)} pp` },
    { Metric: 'Mean matches', 'G0 (graph)': o.g0MeanMatches, 'C0 (TF-IDF)': o.c0MeanMatches, 'G0 − C0 (95% CI)': ci(p.meanMatches) },
    { Metric: 'Precision@5 vs shortlist', 'G0 (graph)': o.g0PrecisionAt5, 'C0 (TF-IDF)': o.c0PrecisionAt5, 'G0 − C0 (95% CI)': '' },
    { Metric: 'Shortlist recall', 'G0 (graph)': o.g0ShortlistRecall, 'C0 (TF-IDF)': o.c0ShortlistRecall, 'G0 − C0 (95% CI)': ci(p.shortlistRecall) },
    { Metric: 'Profiles: G0 more / tie / C0 more matches', 'G0 (graph)': `${w.g0Better} / ${w.tie} / ${w.c0Better}`, 'C0 (TF-IDF)': '', 'G0 − C0 (95% CI)': '' },
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), '01_Summary')

  const levels = [
    levelRow('All', o),
    levelRow('Junior', report.byRoleLevel.Junior),
    levelRow('Middle', report.byRoleLevel.Middle),
    levelRow('Senior', report.byRoleLevel.Senior),
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(levels), '02_By_Role_Level')

  const profiles = report.perProfile.map((r, i) => ({
    No: i + 1,
    'Profile ID': r.profileId,
    'Role Level': r.roleLevel,
    'Gap Count': r.gapCount,
    'Consensus shortlist': r.shortlist.join(', '),
    'G0 Top-5': r.g0Top5.join(', '),
    'C0 Top-5': r.c0Top5.join(', '),
    'G0 matches': r.g0Matches,
    'C0 matches': r.c0Matches,
    'G0 shortlist recall': Number(r.g0ShortlistRecall.toFixed(4)),
    'C0 shortlist recall': Number(r.c0ShortlistRecall.toFixed(4)),
  }))
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(profiles), '03_50_Profiles')

  XLSX.writeFile(wb, `${report.runId}.xlsx`)
}
