# Rule assessment deadline finalization: parked integrity failures and seed without paperless attempts — 2026-12-10

## Problem observed
The `alg-report5-an` stack logged `Rule attempt … needs finalization retry (Failure)` about 930 times in 30 minutes.
- The log came from 17 BASELINE attempts in Saigon Pay (`5eed0000-…0005`).
- Each attempt was IN_PROGRESS, past its deadline since 2026-12-06, and had 0 groups, 0 items and 0 answers.
- `expireDue()` hit `ASSESSMENT_INTEGRITY_FAILURE` on every pass, retried every 30 s and raised `revision` by 1 each time (about 2,240 by now).
- Source: `DemoOrganizationsSeedBootstrap` seeded `BASELINE_RUNNING` attempts with no paper. Only Lotus (a detailed seed) has a question bank, so these organizations cannot have a real paper. The deadline was refreshed on each start only while the dev seed was enabled, and this stack runs with `WORKSPACE_DEVSEED_ENABLED=false`.

## Changes
- `RuleAssessmentAttemptService.expireDue()`:
  - Logs the domain failure code instead of the exception class.
  - On `ASSESSMENT_INTEGRITY_FAILURE` it logs at ERROR once and parks the attempt with `RuleAssessmentAttemptJpaRepository.parkFinalization`: `next_finalization_at = 'infinity'` and `finalization_error_code` set to the code.
  - Other failures keep the 30 s retry, which now records the real code.
- `DemoOrganizationsSeedBootstrap`: `BASELINE_RUNNING` no longer inserts an attempt (approved option: target chosen, baseline not started). Each run removes an earlier paperless seed attempt for that learner, guarded by:
  - `context_key = 'seed:baseline:<learner>'`
  - IN_PROGRESS
  - no groups
  - no knowledge review

## Verification (actual results)
| Check | Command | Result |
|---|---|---|
| Parked integrity failure (new test `deadlineWorkerParksAnUnscorablePaperInsteadOfRetryingForever`) | `sh ./mvnw -q -o test -Dtest=RuleAssessmentAttemptPersistenceTest` | Passed: 8 tests, 0 failures. The attempt stays IN_PROGRESS with failures = 1 after two worker passes, is parked, and has no finalized outbox event |
| Seed invariant (new test `seedNeverLeavesARunningAssessmentWithoutAPaper`) | `-Dtest=DemoOrganizationsSeedBootstrapIntegrationTest` | Passed: 2 tests |
| Service unit tests | `-Dtest=RuleAssessmentAttemptServiceTest` | Passed: 19 tests |
| Architecture | `-Dtest=LayeredArchitectureTest` | 2 failures, both pre-existing in unchanged `apis` controllers (for example `RuleAssessmentController` constructor). None are in the changed files |

## Limitations
- The seed test asserts the invariant after seeding. It does not replay an old paperless row through the cleanup statement, because seed IDs are private to the bootstrap.
- The running 8088 stack keeps its 17 rows until the API is rebuilt. After rebuild the worker parks each row once and the log flood stops. The rows are removed only if the dev seed runs or someone deletes them with approval.
