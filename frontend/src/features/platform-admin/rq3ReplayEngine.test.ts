import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  distanceAt,
  meanFinalDistance,
  parseRq3Replay,
  RQ3_POLICIES,
  RQ3_REPLAY_RUNS,
  replayEvents,
  replayHorizon,
  summarizeReplay,
} from './rq3ReplayEngine'

const pub = join(__dirname, '../../../public/fixtures')
const load = (runId: string) => parseRq3Replay(gunzipSync(readFileSync(join(pub, 'rq3-replay', `${runId}.json.gz`))).toString('utf8'))
const report = JSON.parse(readFileSync(join(pub, 'rq3-samples/rq3-pilot100-20261125-r2-runtime-parity.json'), 'utf8')) as {
  replicates: number
  checkpoints: number[]
  profiles: Array<Record<string, unknown> & { profileId: string; baselineTargetDistance: number }>
}

describe('RQ3 replay engine', { timeout: 60_000 }, () => {
  const budget = load(RQ3_REPLAY_RUNS[0].runId)
  const completion = load(RQ3_REPLAY_RUNS[1].runId)

  it('replays the registered budget-40 run and reproduces the report checkpoints for every profile and policy', () => {
    expect(budget.untilCompletion).toBe(false)
    expect(budget.budget).toBe(40)
    expect(Object.keys(budget.profiles)).toHaveLength(100)
    for (const p of report.profiles) {
      for (const pol of RQ3_POLICIES) {
        const traj = p[`${pol.toLowerCase()}TargetTrajectory`] as Record<string, number>
        for (const cp of report.checkpoints) {
          let sum = 0
          for (let r = 1; r <= report.replicates; r++) sum += distanceAt(replayEvents(budget, p.profileId, pol, r), p.baselineTargetDistance, cp)
          expect(Math.abs(sum / report.replicates - traj[String(cp)])).toBeLessThan(5.1e-5)
        }
        expect(Math.abs(meanFinalDistance(budget, p.profileId, pol) - (p[`${pol.toLowerCase()}FinalTargetDistance`] as number))).toBeLessThan(5.1e-5)
      }
    }
  })

  it('never spends more than the budget and ends every run with one STOP event', () => {
    for (const pid of Object.keys(budget.profiles).slice(0, 20)) {
      for (const pol of RQ3_POLICIES) {
        for (let r = 1; r <= budget.replicates; r++) {
          const ev = replayEvents(budget, pid, pol, r)
          expect(ev.filter(e => e.action === 'STOP')).toHaveLength(1)
          expect(ev[ev.length - 1].action).toBe('STOP')
          expect(Math.max(...ev.map(e => e.budgetUsed))).toBeLessThanOrEqual(40)
        }
      }
    }
  })

  it('until-completion run releases every pathway and carries the runner summary', () => {
    expect(completion.untilCompletion).toBe(true)
    expect(completion.completion?.outcomes.map(o => o.policy)).toEqual(['S0', 'A0', 'S1'])
    const pid = Object.keys(completion.profiles)[0]
    for (const pol of RQ3_POLICIES) {
      const s = summarizeReplay(replayEvents(completion, pid, pol, 1), completion.profiles[pid].baselineTargetDistance)
      expect(s.released).toBe(true)
    }
    expect(replayHorizon(completion, pid, 1)).toBeGreaterThan(0)
  })

  it('decodes events with names and readable fields, and cuts a summary at a budget cursor', () => {
    const pid = Object.keys(budget.profiles)[0]
    const ev = replayEvents(budget, pid, 'A0', 1)
    const learn = ev.find(e => e.action === 'LEARN')!
    expect(learn.moduleTitle).toBeTruthy()
    expect(learn.requirement?.skillName).toBeTruthy()
    const assess = ev.find(e => e.action === 'ASSESS')!
    expect(typeof assess.mainPassed).toBe('boolean')
    const early = summarizeReplay(ev, budget.profiles[pid].baselineTargetDistance, 2)
    expect(early.budgetUsed).toBeLessThanOrEqual(2)
    expect(early.stopReason).toBeNull()
    expect(() => replayEvents(budget, pid, 'A0', 31)).toThrow()
  })
})
