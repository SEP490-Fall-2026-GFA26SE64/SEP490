# Demo runs and result exports: evidence (2026-12-01)

Change: research tools no longer overwrite the official runs. A run without a run id (RQ1, RQ3) or an output path (RQ2) writes a new timestamped folder under `documents/research/results/demo/` (git-ignored) and compares itself with the official run. The RQ1 page now exports the consensus-shortlist result as JSON and Excel, and RQ3 exports carry a timestamp. Usage is in [tools/README.md](../../../tools/README.md#demo-runs).

Base commit `f79f1a42` with the uncommitted changes of this slice. Machine: Apple M1, 8 GB RAM, JDK 24.0.1, Node 22.16.0.

| Check | Command | Expected | Actual | Status |
|---|---|---|---|---|
| RQ3 unit suite | `mvn -o -f backend/pom.xml -Dtest='Rq3*' -Dsurefire.failIfNoSpecifiedTests=false test` | all pass | 25 tests, 0 failures (`Rq3SimulationRunnerTest` 16, `Rq3RuntimeTransitionTest` 7, `Rq3DistanceTest` 2). New: demo folder path, refusal of an existing folder, comparison outcomes | Passed |
| RQ3 registered demo run | `java -cp backend/target/classes:<deps> com.adaptlearngraph.research.Rq3SimulationRunner <repo> f79f1a42+uncommitted` | new demo folder, official run and frontend fixture unchanged, results match | `results/demo/rq3-registered-20261201-084919/`, 335 s. `report.json` MATCH (only `engineSourceSha256` differs), `events.jsonl.gz` MATCH, `hidden-state.jsonl.gz` MATCH. `git status` showed no change under `results/rq3/` or `frontend/public/fixtures/` | Passed |
| RQ3 until-completion demo run | same, third argument `until-completion` | as above | Not run in this slice | Not run |
| RQ1 demo run | `node documents/research/tools/run_rq1_shortlist_agreement.mjs` | new demo folder, report matches `20261126-final` | `results/demo/rq1-20261201-085006/`, `report.json` MATCH (runId ignored). Confirms the shared builder `rq1ShortlistReport.ts` reproduces the official numbers | Passed |
| RQ1 overwrite refusal | `node documents/research/tools/run_rq1_shortlist_agreement.mjs 20261126-final` | refuse, exit 1 | "Output folder already exists, refusing to overwrite it", exit 1 | Passed |
| RQ2 comparison step | comparison block of `run-rq2-standalone.sh` on a copy of `20261126-final/rq2-1k-round1.json` | prints P50/P95/mean against the official range | three lines, all "within official range" | Passed |
| RQ2 full demo run | `RQ2_NEO4J_PASSWORD=<local> bash documents/research/tools/run-rq2-standalone.sh 1k` | demo folder and comparison | Not run: needs Docker and the local Neo4j password | Not run |
| Frontend type-check and lint | `npx tsc --noEmit -p tsconfig.app.json`, `npx oxlint --deny-warnings src/features/platform-admin` | no errors | no errors | Passed |
| Frontend unit tests | `npx vitest run` on the RQ1/RQ3 page, engine and `rq1ShortlistReport` tests | all pass | 5 files, 24 tests. New: the shared builder reproduces `20261126-final` exactly (bootstrap intervals included) apart from `runId` | Passed |
| Playwright RQ1 (isolated page, port 4180) | `node documents/research/tools/serve_rq1_browser_review.mjs`, then `SYSTEM_TEST_BASE_URL=http://127.0.0.1:4180 RQ1_REVIEW_PAGE=http://127.0.0.1:4180/rq1-review.html npx --prefix frontend playwright test --config=frontend/playwright.system.config.ts frontend/system-tests/REQ-RQ1-recommendation-relevance-benchmark.spec.ts` | exports work after the consensus upload | 2 passed. JSON `rq1-web-<timestamp>.json` equals the official report apart from `runId`; Excel has 4 sheets and 50 profile rows; 0 page errors | Passed |
| Playwright RQ3 (isolated page, port 4183) | same with `serve_rq3_browser_review.mjs`, port 4183 and the RQ3 spec | timestamped export names | 1 passed; JSON and CSV names end in `-web-<yyyyMMdd-HHmmss>` | Passed |

Limits: the authenticated `/platform-admin/rq1-benchmark` and `/platform-admin/rq3-benchmark` routes on the full stack were not exercised, only the isolated review pages. The RQ3 page still shows the precomputed registered run; it does not rerun the simulation.
