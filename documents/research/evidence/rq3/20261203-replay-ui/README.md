# RQ3 page: replay of saved runs, 2026-12-03

This page records software verification of the RQ3 page redesign (`/platform-admin/rq3-benchmark`). **It is not a new research result.** The page re-simulates nothing. It replays the event logs that `Rq3SimulationRunner` saved for runs already reported in the protocol.

## What changed
- **Run configuration bar.** It replaces the "Reload saved results" button, which looked like a run button but only reloaded a JSON file. The bar has:
  - Mode: *Budget 40* (registered run `20261125-r2-runtime-parity`) or *Until completion* (secondary analysis `20261129-until-completion`).
  - Learner: one of 100, or all.
  - Replicate: 1–30.
  - A "Run simulation" button and a status line naming the run, seed, learner and replicate.
- **One learner.** S0, A0 and S1 appear as three lanes on a shared budget cursor, with Play / Step / To end / Reset and a speed setting. Each event shows learn, assess or retake (pass/fail), added prerequisites, recorded evidence, budget used and the change in D. A D(b) chart covers all three policies.
- **All learners.**
  - Budget mode keeps the existing aggregate tabs.
  - Until-completion mode shows the runner's completion summary unchanged: total steps, retakes, stall rate, wasted hours, and A0 vs S0 head-to-head.

## Data and parity
- `documents/research/tools/build_rq3_replay_fixture.py` packs `results/rq3/<runId>/events.jsonl.gz` into `frontend/public/fixtures/rq3-replay/<runId>.json.gz`:

  | Fixture | Size | sha256 prefix |
  |---|---|---|
  | r2 | 0.65 MB | `57036d36ed91` |
  | until completion | 1.17 MB | `a931efb1f016` |

  The output is deterministic (gzip mtime 0). Each fixture records the sha256 of its source events and report.
- **Parity check before writing.** For every profile and policy:
  - the mean over 30 replicates of D(u, b) at every checkpoint (0/10/20/30/40) must equal the run's `report.json`;
  - so must the mean final D.
  - Tolerance is 5.1e-5, because the report rounds to 4 decimals.
  - Both runs passed: 100 profiles × 3 policies × 30 replicates.
- The first build version kept full event dictionaries in memory and stalled under memory pressure. The script now packs events as it reads them: 20 s and 326 MB peak.

## Checks run on 2026-12-03

| Level | Command / scope | Result |
|---|---|---|
| Unit | `rq3ReplayEngine.test.ts`: report checkpoints and final D reproduced for all 100 profiles and 3 policies; ≤ 40 budget and one STOP per run; until-completion runs all released; decoding of names and fields | Passed |
| Component | `PlatformRq3BenchmarkPage.test.tsx`: run bar states that nothing is re-simulated; Run shows the status line; aggregate tabs unchanged | Passed |
| Typecheck / lint | `tsc --noEmit -p tsconfig.app.json`; `oxlint --deny-warnings` on changed files | Passed |
| System (Playwright) | `REQ-RQ3-pathway-efficiency-benchmark.spec.ts`, dev stack `127.0.0.1:8088`, Chrome on macOS | 2/2 passed. The existing aggregate test was updated for the run bar. The new test replays learner `SYN-76155D6F7B2C` replicate 1 in budget mode (three lanes, cursor ≤ 40, every lane stops), then until completion (every lane ends "hoàn tất lộ trình"), then all learners until completion (3000/3000 completed). |

**Harness change.** The RQ3 spec's login helper now waits for the login form or the tab list before it checks the URL, as the RQ1 helper does. Without the wait, the first run failed both RQ3 tests at login.

**Layout fix found by screenshot.** In Tailwind, `text-card` resolves to the card colour (white) rather than the 16 px size, so new card titles were invisible. The new components use `text-base` instead.
