# RQ3 until-completion and exam-memory analysis, 2026-11-29

Secondary analysis. The registered result is still run r2 (`20261125-r2-runtime-parity`, budget 40). This run keeps the same inputs, seeds and learner model. It changes two things only: each run continues until the pathway is released, and extra rows model exam memory with a finite question bank.

## What changed in the simulator

`backend/src/main/java/com/adaptlearngraph/research/Rq3SimulationRunner.java`:

- `SimParams` has three new settings. JSON omits them at their defaults, so the registered parameters serialize unchanged.
  - `untilCompletion`: `budget` becomes a safety cap (`COMPLETION_SAFETY_CAP = 1000` activity units), not a horizon. A run that reaches the cap stops with `SAFETY_CAP_REACHED` and is still counted.
  - `poolSize`: each group's two questions come from a bank of N questions per skill and knowledge level, so questions can repeat across attempts. `0` gives a fresh paper on every attempt, as registered. The seeded bank (`backend/src/main/resources/db/seed/knowledge-question-bank.json`) has 3 questions per skill and level, and every seeded question has 4 options.
  - `memoryRate` (μ): learners never see the correct answer. They see their own choices and each group's correct count. Only a 0/2 group proves that both chosen options were wrong. After such a group, the learner remembers each question with probability μ and excludes the wrong option they chose the next time that question appears. A learner who does not know the answer then guesses among the options left: `g = 1 / (4 − excluded)`, and `g = guess = 0.2` while nothing is excluded. Hidden knowledge z changes only through study.
- New report block `completion` (omitted in the registered mode). It holds per-policy outcomes, per-profile head-to-head, Junior/Middle/Senior strata and the exam-memory rows. The definitions are:
  - total steps = distinct assigned modules + retakes
  - stall rate = retakes / total steps
  - wasted hours = retakes × 2 h. This is an illustrative assumption, not data.
  - head-to-head compares each profile's mean total steps over 30 replicates. A difference under 0.5 steps is a tie. A 95% bootstrap CI over profiles is reported.
  - passes via elimination counts passed assessments where at least one main-group question was correct only because an option had been excluded, that is, it would have been wrong on the same draw with memory off.
- `main` accepts a third argument, `until-completion`, which writes `results/rq3/20261129-until-completion/`. It leaves the registered run and its frontend fixture untouched.

## Learner state per replicate

Each of the 30 replicates starts a fresh simulated learner. All learner state is local to one `simulateOne(profile, policy, replicate, seed, …)` call and is discarded when the call returns:
- hidden knowledge z
- official evidence
- attempt counts
- the pathway plan
- the exam memory, that is, the wrong options remembered per question

Nothing carries over between replicates or between policies. The runner has no mutable static state, and its instance fields are final and unmodifiable.

Within one run, exam memory does build up across that learner's attempts. That is the effect being modelled.

Each replicate r uses the seed `20261125 + r × 1009`. The three policies share that seed (common random numbers), but each policy runs on its own fresh state.

The test `everyReplicateStartsFromAFreshLearnerWithNoCarriedExamMemory` checks two things:
- Replicate 5 with full exam memory (μ = 1) gives the identical run whether it is simulated alone or after replicates 1–4.
- Different replicates still give different runs.

## Checks

| Check | Procedure | Expected | Actual | Status |
|---|---|---|---|---|
| RQ3 unit suite | `mvn -o -f backend/pom.xml -Dtest='Rq3*' -Dsurefire.failIfNoSpecifiedTests=false test` | all pass | 23 tests, 0 failures (`Rq3SimulationRunnerTest` 14, `Rq3RuntimeTransitionTest` 7, `Rq3DistanceTest` 2). The replicate-reset test was added after the run. The runner source is unchanged, so the recorded engine hash still matches. | Passed |
| Registered-run parity | `runFullExperiment(20261125, 30, SimParams.defaults(), NONE, true)` with the new code, serialized with the runner's mapper, then `diff` against `results/rq3/20261126-final/report.json` | identical apart from the runner's own source hash | only line 24 differs: the `Rq3SimulationRunner.java` hash, `da0db2b5…` → `fb21013f…` | Passed |
| Architecture | `mvn -o -f backend/pom.xml -Dtest=LayeredArchitectureTest,StarterCatalogArchitectureTest test` | no research violations | 10 run, 2 failures: `webDoesNotDependOnEntitiesOrRepositories` and `webSignaturesUseNoEntities`. Both are in `apis/` controllers (`DemoCheckpointController`, `RuleAssessmentController`, `BaselineQuestionRequestController`, `CertificateAuthoringController`). The report mentions no `research` class. | Failed (pre-existing, unrelated) |
| Until-completion run | `java -cp backend/target/classes:<deps> com.adaptlearngraph.research.Rq3SimulationRunner <repo> c39661a4+uncommitted until-completion` | artifacts written, no run at the cap | 203 s, 370,618 policy and 361,618 hidden events, 0 runs at the cap, 0 blocked runs | Passed |
| Reproducibility, 3 reruns per mode | `runFullExperiment(20261125, 30, …, NONE, true)` 3× for `untilCompletionDefaults()` and 3× for `defaults()`, run one after another (6 parallel JVMs stalled on an 8 GB machine and were stopped), then SHA-256 and `diff` against the stored reports | identical | Until completion: all three `8e307b6f…`, equal to `20261129-until-completion/report.json`. Budget 40: all three `7af3a0fd…`; the diff against `20261126-final/report.json` is only the runner source hash (line 24). | Passed |
| Budget probe (exploratory, before the change) | Registered code, primary row only, budgets 40/80/120/160/200/300 | — | Runs not released, S0 / A0 / S1: 1518/1145/1068 (40), 564/128/92 (80), 202/1/0 (120), 74/0/0 (160), 26/0/0 (200), 1/0/0 (300) | Informational |

The engine hash change is expected: this run's manifest records `fb21013f…` for the runner. Earlier manifests keep `da0db2b5…`. The parity check shows that the registered output does not change.

## Results (100 profiles × 30 replicates, 3,000 runs per policy, all released)

| Policy | Assigned modules | Retakes | Total steps (mean / median / p90) | Stall rate | Wasted hours (2 h/retake) |
|---|---:|---:|---:|---:|---:|
| S0 | 4.32 | 20.96 | 25.28 / 21 / 53 | 82.9% | 41.9 |
| A0 | 5.59 | 12.35 | 17.94 / 16 / 34 | 68.8% | 24.7 |
| S1 | 5.67 | 11.37 | 17.04 / 15 / 32 | 66.7% | 22.7 |

Head-to-head on per-profile mean total steps (tie below 0.5):

- A0 vs S0: A0 shorter for 72 profiles, 28 ties, 0 longer. S0 − A0 = +7.34 steps, 95% CI [+5.80, +9.05].
- A0 vs S1: A0 shorter for 0 profiles, 41 ties, 59 longer. S1 − A0 = −0.90 steps, 95% CI [−1.08, −0.73].

The pattern is the same for Junior, Middle and Senior (see `completion.byRoleLevel`).

Exam memory (finite bank, μ applied to all three policies):

| Bank size, μ | S0 steps | A0 steps | S1 steps | S0 − A0 [95% CI] | A0 W/T/L vs S0 | S1 − A0 | S0 passes via elimination per run |
|---|---:|---:|---:|---:|---|---:|---:|
| none (primary) | 25.28 | 17.94 | 17.04 | +7.34 [+5.80, +9.05] | 72/28/0 | −0.90 | 0 |
| 2, 0.3 | 21.99 | 17.56 | 16.74 | +4.43 [+3.56, +5.38] | 71/29/0 | −0.82 | 0.18 |
| 2, 0.6 | 20.16 | 17.21 | 16.46 | +2.95 [+2.35, +3.60] | 67/32/1 | −0.75 | 0.35 |
| 3 (seeded), 0.3 | 22.75 | 17.67 | 16.82 | +5.08 [+4.07, +6.18] | 72/28/0 | −0.85 | 0.13 |
| 3 (seeded), 0.6 | 21.20 | 17.41 | 16.62 | +3.79 [+3.03, +4.62] | 70/30/0 | −0.79 | 0.25 |
| 6, 0.3 | 23.72 | 17.80 | 16.94 | +5.91 [+4.70, +7.23] | 72/28/0 | −0.87 | 0.06 |
| 6, 0.6 | 22.69 | 17.69 | 16.85 | +4.99 [+3.98, +6.10] | 72/28/0 | −0.84 | 0.11 |

Exam memory helps S0 most, because S0 retakes most. It narrows S0's gap to A0 but never closes it. The S1 vs A0 result does not change.

## Limits

- In until-completion mode every run ends released, so the evidence-based distance D at stop mostly reflects which requirements can be certified. The distance sensitivity rows (η, λ, assessment cost, equal knowledge) therefore collapse to almost the same values. Use the step outcomes in this mode. The horizon rows (budget 20/80) are skipped.
- The "true knowledge" distance (mean 1 − z over target requirements) is about 0.385 for every policy and every memory row. The memory effect shows mainly in steps and in passes via elimination.
- The 2 h per retake is an assumption for illustration. The simulator and rubric are still `SIMULATOR_AND_RUBRIC_PENDING_EXPERT_REVIEW`.

Artifacts: [report](../../../results/rq3/20261129-until-completion/report.json), [manifest](../../../results/rq3/20261129-until-completion/run-manifest.json), [SHA256SUMS](../../../results/rq3/20261129-until-completion/SHA256SUMS.txt), policy-facing [events](../../../results/rq3/20261129-until-completion/events.jsonl.gz), evaluator-only [hidden state](../../../results/rq3/20261129-until-completion/hidden-state.jsonl.gz).
