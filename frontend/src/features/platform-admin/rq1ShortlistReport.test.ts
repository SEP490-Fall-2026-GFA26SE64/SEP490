import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Rq1ProfilePathwayResult } from './rq1BenchmarkEngine'
import { RQ1_OFFICIAL_RUN_ID, buildRq1ShortlistReport, type Rq1ShortlistReport } from './rq1ShortlistReport'
import { demoStamp } from './researchDemoStamp'

const official: Rq1ShortlistReport = JSON.parse(
  readFileSync(resolve(__dirname, `../../../../documents/research/results/rq1/${RQ1_OFFICIAL_RUN_ID}/report.json`), 'utf8'),
)

// Rebuild the engine's per-profile output from the official per-profile rows.
function resultsFromOfficial(): Rq1ProfilePathwayResult[] {
  return official.perProfile.map((row) => ({
    profileId: row.profileId,
    inputProfile: { roleLevel: row.roleLevel, learningNeeds: Array.from({ length: row.gapCount }, () => ({})) },
    g0Top5: row.g0Top5.map((moduleId, i) => ({ moduleId, exactGraphMatch: i < row.g0ExactGraphMatches })),
    c0Top5: row.c0Top5.map((moduleId) => ({ moduleId })),
  })) as unknown as Rq1ProfilePathwayResult[]
}

describe('buildRq1ShortlistReport', () => {
  it('reproduces the official RQ1 report, bootstrap intervals included, apart from runId', () => {
    const shortlist = new Map(official.perProfile.map((row) => [row.profileId, row.shortlist]))
    const report = buildRq1ShortlistReport('rq1-web-test', resultsFromOfficial(), shortlist, official.engineSummary)

    expect(report.runId).toBe('rq1-web-test')
    expect({ ...report, runId: official.runId }).toEqual(official)
    expect(report.overall.g0Hits).toBe(48)
    expect(report.overall.c0Hits).toBe(41)
  })

  it('keeps only the three engine summary fields when the reference carries the shortlist', () => {
    const shortlist = new Map(official.perProfile.map((row) => [row.profileId, row.shortlist]))
    const report = buildRq1ShortlistReport('x', resultsFromOfficial(), shortlist, { ...official.engineSummary, shortlist } as never)
    expect(Object.keys(report.engineSummary)).toEqual(['profiles', 'graph', 'cbf'])
  })
})

describe('demoStamp', () => {
  it('formats local time as yyyyMMdd-HHmmss', () => {
    expect(demoStamp(new Date(2026, 11, 1, 8, 5, 9))).toBe('20261201-080509')
  })
})
