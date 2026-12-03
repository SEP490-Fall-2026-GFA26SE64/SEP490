// RQ3 replay: reads the saved policy event logs of a finished Rq3SimulationRunner run and replays one learner.
// Nothing is re-simulated, so every number shown equals the run that the protocol reports.
// Fixture: /fixtures/rq3-replay/<runId>.json.gz, built and parity-checked by
// documents/research/tools/build_rq3_replay_fixture.py.

export type Rq3Policy = 'S0' | 'A0' | 'S1'
export const RQ3_POLICIES: Rq3Policy[] = ['S0', 'A0', 'S1']
export type Rq3ReplayMode = 'BUDGET' | 'UNTIL_COMPLETION'

export const RQ3_REPLAY_RUNS: Array<{ runId: string; mode: Rq3ReplayMode; labelVi: string; labelEn: string }> = [
  { runId: '20261125-r2-runtime-parity', mode: 'BUDGET', labelVi: 'Ngân sách 40 (kết quả đã đăng ký)', labelEn: 'Budget 40 (registered result)' },
  { runId: '20261129-until-completion', mode: 'UNTIL_COMPLETION', labelVi: 'Chạy tới khi hoàn thành (phân tích phụ)', labelEn: 'Until completion (secondary analysis)' },
]

export type Rq3ActionKind = 'LEARN' | 'ASSESS' | 'RETAKE' | 'STOP'
const ACTION_BY_CODE: Record<string, Rq3ActionKind> = { L: 'LEARN', A: 'ASSESS', R: 'RETAKE', S: 'STOP' }

type PackedEvent = [string, number, number, number, number | null, number | null, string, number, number, number[], number[], number]

export interface Rq3CompletionOutcome {
  policy: Rq3Policy
  runs: number
  completedCount: number
  safetyCapCount: number
  meanAssignedModules: number
  meanRetakes: number
  meanTotalSteps: number
  medianTotalSteps: number
  stallRate: number
  meanWastedHours: number
  meanOfficialTargetDistance: number
}

export interface Rq3ReplayData {
  format: 'rq3-replay-1'
  runId: string
  experimentId: string
  baseSeed: number
  replicates: number
  budget: number
  untilCompletion: boolean
  checkpoints: number[]
  primaryParameters: Record<string, number | boolean>
  sourceEventsSha256: string
  requirements: string[]
  modules: string[]
  skillNames: Record<string, string>
  moduleTitles: Record<string, string>
  profiles: Record<string, {
    roleLevel: string
    gapBand: string
    targetRequirementCount: number
    initialGapCount: number
    baselineTargetDistance: number
    runs: Record<Rq3Policy, PackedEvent[][]>
    reportFinal: Record<Rq3Policy, number>
  }>
  completion: null | {
    safetyCap: number
    hoursPerRetake: number
    tieTolerance: number
    totalStepsDefinition: string
    outcomes: Rq3CompletionOutcome[]
    headToHead: Array<{ comparison: string; a0Wins: number; ties: number; a0Losses: number; deltaTotalSteps: { mean: number; ci95Low: number; ci95High: number } }>
  }
}

export interface Rq3Requirement {
  code: string
  skillId: string
  skillName: string
  level: string
}

export interface Rq3ReplayEvent {
  seq: number
  action: Rq3ActionKind
  requirement: Rq3Requirement | null
  moduleId: string | null
  moduleTitle: string | null
  budgetUsed: number
  dBefore: number | null
  dAfter: number | null
  /** MAIN_FAILED / READY / WAITING_SUPPLEMENT for assessments; PATHWAY_RELEASED / BUDGET_EXHAUSTED for STOP. */
  decision: string
  attempt: number
  /** null when the event is not an assessment. */
  mainPassed: boolean | null
  supplementsAdded: Rq3Requirement[]
  evidenceAdded: Rq3Requirement[]
  planSteps: number
}

export function parseRq3Replay(text: string): Rq3ReplayData {
  const data = JSON.parse(text) as Rq3ReplayData
  if (data.format !== 'rq3-replay-1') throw new Error(`Unsupported RQ3 replay format: ${String(data.format)}`)
  return data
}

async function gunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

/** Loads a replay fixture. Accepts both the raw gzip bytes and a body the server already decompressed. */
export async function fetchRq3Replay(runId: string): Promise<Rq3ReplayData> {
  const res = await fetch(`/fixtures/rq3-replay/${runId}.json.gz`)
  if (!res.ok) throw new Error(`Unable to load RQ3 replay ${runId} (HTTP ${res.status})`)
  const bytes = new Uint8Array(await res.arrayBuffer())
  const text = bytes[0] === 0x1f && bytes[1] === 0x8b ? await gunzip(bytes) : new TextDecoder().decode(bytes)
  return parseRq3Replay(text)
}

export function requirementOf(data: Rq3ReplayData, index: number): Rq3Requirement | null {
  if (index < 0) return null
  const code = data.requirements[index]
  const [skillId, level] = code.split('|')
  return { code, skillId, skillName: data.skillNames[skillId] ?? skillId, level }
}

export function replayEvents(data: Rq3ReplayData, profileId: string, policy: Rq3Policy, replicate: number): Rq3ReplayEvent[] {
  const profile = data.profiles[profileId]
  if (!profile) throw new Error(`Unknown profile ${profileId}`)
  const packed = profile.runs[policy][replicate - 1]
  if (!packed) throw new Error(`Replicate ${replicate} is outside 1..${data.replicates}`)
  return packed.map((e, i) => {
    const moduleId = e[2] >= 0 ? data.modules[e[2]] : null
    return {
      seq: i + 1,
      action: ACTION_BY_CODE[e[0]],
      requirement: requirementOf(data, e[1]),
      moduleId,
      moduleTitle: moduleId ? data.moduleTitles[moduleId] ?? moduleId : null,
      budgetUsed: e[3],
      dBefore: e[4],
      dAfter: e[5],
      decision: e[6],
      attempt: e[7],
      mainPassed: e[8] < 0 ? null : e[8] === 1,
      supplementsAdded: e[9].map(x => requirementOf(data, x)!).filter(Boolean),
      evidenceAdded: e[10].map(x => requirementOf(data, x)!).filter(Boolean),
      planSteps: e[11],
    }
  })
}

/** D(u, b): target distance after the last non-STOP event that fits within budget b. */
export function distanceAt(events: Rq3ReplayEvent[], baseline: number, budget: number): number {
  let d = baseline
  for (const e of events) {
    if (e.action === 'STOP' || e.budgetUsed > budget) continue
    d = e.dAfter ?? d
  }
  return d
}

export interface Rq3ReplaySummary {
  learn: number
  assessments: number
  retakes: number
  supplements: number
  evidence: number
  budgetUsed: number
  finalDistance: number
  stopReason: string | null
  released: boolean
}

export function summarizeReplay(events: Rq3ReplayEvent[], baseline: number, upToBudget = Infinity): Rq3ReplaySummary {
  const shown = events.filter(e => e.budgetUsed <= upToBudget)
  const stop = shown.find(e => e.action === 'STOP') ?? null
  return {
    learn: shown.filter(e => e.action === 'LEARN').length,
    assessments: shown.filter(e => e.action === 'ASSESS').length,
    retakes: shown.filter(e => e.action === 'RETAKE').length,
    supplements: shown.reduce((s, e) => s + e.supplementsAdded.length, 0),
    evidence: shown.reduce((s, e) => s + e.evidenceAdded.length, 0),
    budgetUsed: shown.reduce((m, e) => Math.max(m, e.budgetUsed), 0),
    finalDistance: distanceAt(shown, baseline, upToBudget),
    stopReason: stop?.decision ?? null,
    released: stop?.decision === 'PATHWAY_RELEASED',
  }
}

/** The largest budget any policy reaches for this learner and replicate; the replay cursor runs from 0 to it. */
export function replayHorizon(data: Rq3ReplayData, profileId: string, replicate: number): number {
  return Math.max(0, ...RQ3_POLICIES.map(p => Math.max(0, ...replayEvents(data, profileId, p, replicate).map(e => e.budgetUsed))))
}

/** Mean final D over all replicates, used to show that the replay matches the report. */
export function meanFinalDistance(data: Rq3ReplayData, profileId: string, policy: Rq3Policy): number {
  const p = data.profiles[profileId]
  let sum = 0
  for (let r = 1; r <= data.replicates; r++) sum += distanceAt(replayEvents(data, profileId, policy, r), p.baselineTargetDistance, Infinity)
  return sum / data.replicates
}
