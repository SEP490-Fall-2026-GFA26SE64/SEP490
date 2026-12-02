import type { Rq1ProfilePathwayResult } from './rq1BenchmarkEngine'

// Builds the RQ1 shortlist-agreement report. Shared by the benchmark page export and
// documents/research/tools/run_rq1_shortlist_agreement.mjs, so both write the same structure and numbers.

export const RQ1_BOOTSTRAP_SEED = 20261125
export const RQ1_BOOTSTRAP_RESAMPLES = 10000
export const RQ1_OFFICIAL_RUN_ID = '20261126-final'

export interface Rq1EngineSummary {
  profiles: number
  graph: { profilesWithMatch: number; meanMatches: number }
  cbf: { profilesWithMatch: number; meanMatches: number }
}

export interface Rq1ShortlistProfileRow {
  profileId: string
  roleLevel: string
  gapCount: number
  shortlist: string[]
  g0Top5: string[]
  c0Top5: string[]
  g0ExactGraphMatches: number
  g0Matches: number
  c0Matches: number
  g0Hit: number
  c0Hit: number
  g0PrecisionAt5: number
  c0PrecisionAt5: number
  g0ShortlistRecall: number
  c0ShortlistRecall: number
}

export interface Rq1ShortlistMetrics {
  profiles: number
  g0Hits: number
  c0Hits: number
  g0HitRateAt5: number
  c0HitRateAt5: number
  g0MeanMatches: number
  c0MeanMatches: number
  g0PrecisionAt5: number
  c0PrecisionAt5: number
  g0ShortlistRecall: number
  c0ShortlistRecall: number
}

export interface Rq1PairedDifference { mean: number; ci95Low: number; ci95High: number }

export interface Rq1ShortlistReport {
  runId: string
  method: string
  seedForBootstrap: number
  bootstrapResamples: number
  engineSummary: Rq1EngineSummary
  overall: Rq1ShortlistMetrics
  pairedDifferenceG0minusC0: {
    hitRateAt5: Rq1PairedDifference
    meanMatches: Rq1PairedDifference
    shortlistRecall: Rq1PairedDifference
  }
  winsTiesLossesOnMatches: { g0Better: number; tie: number; c0Better: number }
  byRoleLevel: Record<'Junior' | 'Middle' | 'Senior', Rq1ShortlistMetrics>
  profilesWithFewerThan5ExactGraphCandidates: number
  perProfile: Rq1ShortlistProfileRow[]
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const round = (x: number, d = 4) => Math.round(x * 10 ** d) / 10 ** d

// Seeded Mulberry32 for a reproducible paired percentile bootstrap over profiles.
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function metric(rows: Rq1ShortlistProfileRow[]): Rq1ShortlistMetrics {
  return {
    profiles: rows.length,
    g0Hits: rows.reduce((a, p) => a + p.g0Hit, 0),
    c0Hits: rows.reduce((a, p) => a + p.c0Hit, 0),
    g0HitRateAt5: round(mean(rows.map((p) => p.g0Hit))),
    c0HitRateAt5: round(mean(rows.map((p) => p.c0Hit))),
    g0MeanMatches: round(mean(rows.map((p) => p.g0Matches))),
    c0MeanMatches: round(mean(rows.map((p) => p.c0Matches))),
    g0PrecisionAt5: round(mean(rows.map((p) => p.g0PrecisionAt5))),
    c0PrecisionAt5: round(mean(rows.map((p) => p.c0PrecisionAt5))),
    g0ShortlistRecall: round(mean(rows.map((p) => p.g0ShortlistRecall))),
    c0ShortlistRecall: round(mean(rows.map((p) => p.c0ShortlistRecall))),
  }
}

/**
 * Scores G0/C0 top-5 against the consensus shortlist by exact module ID. The bootstrap stream is consumed in a fixed
 * order (hit rate, mean matches, recall), so the same inputs always give the same intervals.
 */
export function buildRq1ShortlistReport(
  runId: string,
  results: Rq1ProfilePathwayResult[],
  shortlist: Map<string, string[]>,
  engineSummary: Rq1EngineSummary,
): Rq1ShortlistReport {
  const perProfile: Rq1ShortlistProfileRow[] = results.map((r) => {
    const picks = new Set(shortlist.get(r.profileId))
    const g0 = r.g0Top5.map((i) => i.moduleId)
    const c0 = r.c0Top5.map((i) => i.moduleId)
    const g0Matches = g0.filter((id) => picks.has(id)).length
    const c0Matches = c0.filter((id) => picks.has(id)).length
    return {
      profileId: r.profileId,
      roleLevel: r.inputProfile.roleLevel,
      gapCount: r.inputProfile.learningNeeds.length,
      shortlist: [...picks],
      g0Top5: g0,
      c0Top5: c0,
      g0ExactGraphMatches: r.g0Top5.filter((i) => i.exactGraphMatch).length,
      g0Matches,
      c0Matches,
      g0Hit: g0Matches > 0 ? 1 : 0,
      c0Hit: c0Matches > 0 ? 1 : 0,
      // Shortlist-based precision/recall: the shortlist is a consensus subset, not the full relevant set.
      g0PrecisionAt5: g0Matches / 5,
      c0PrecisionAt5: c0Matches / 5,
      g0ShortlistRecall: g0Matches / picks.size,
      c0ShortlistRecall: c0Matches / picks.size,
    }
  })

  const rng = mulberry32(RQ1_BOOTSTRAP_SEED)
  const bootstrap = (diffs: number[]): Rq1PairedDifference => {
    const n = diffs.length
    const means = Array.from({ length: RQ1_BOOTSTRAP_RESAMPLES }, () => {
      let s = 0
      for (let i = 0; i < n; i++) s += diffs[Math.floor(rng() * n)]
      return s / n
    }).sort((a, b) => a - b)
    return {
      mean: round(mean(diffs)),
      ci95Low: round(means[Math.floor(0.025 * (RQ1_BOOTSTRAP_RESAMPLES - 1))]),
      ci95High: round(means[Math.ceil(0.975 * (RQ1_BOOTSTRAP_RESAMPLES - 1))]),
    }
  }

  return {
    runId,
    method: 'Exact-module-ID agreement of G0/C0 top-5 with the consensus priority shortlist (two reviewer submissions)',
    seedForBootstrap: RQ1_BOOTSTRAP_SEED,
    bootstrapResamples: RQ1_BOOTSTRAP_RESAMPLES,
    engineSummary: {
      profiles: engineSummary.profiles,
      graph: engineSummary.graph,
      cbf: engineSummary.cbf,
    },
    overall: metric(perProfile),
    pairedDifferenceG0minusC0: {
      hitRateAt5: bootstrap(perProfile.map((p) => p.g0Hit - p.c0Hit)),
      meanMatches: bootstrap(perProfile.map((p) => p.g0Matches - p.c0Matches)),
      shortlistRecall: bootstrap(perProfile.map((p) => p.g0ShortlistRecall - p.c0ShortlistRecall)),
    },
    winsTiesLossesOnMatches: {
      g0Better: perProfile.filter((p) => p.g0Matches > p.c0Matches).length,
      tie: perProfile.filter((p) => p.g0Matches === p.c0Matches).length,
      c0Better: perProfile.filter((p) => p.g0Matches < p.c0Matches).length,
    },
    byRoleLevel: {
      Junior: metric(perProfile.filter((p) => p.roleLevel === 'Junior')),
      Middle: metric(perProfile.filter((p) => p.roleLevel === 'Middle')),
      Senior: metric(perProfile.filter((p) => p.roleLevel === 'Senior')),
    },
    profilesWithFewerThan5ExactGraphCandidates: perProfile.filter((p) => p.g0ExactGraphMatches < 5).length,
    perProfile,
  }
}

