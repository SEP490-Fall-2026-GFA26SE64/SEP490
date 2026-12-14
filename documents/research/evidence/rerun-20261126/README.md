# RQ1–RQ3 rerun, 2026-11-26

All three experiments were rerun from commit `74be9cfd` (working tree with unrelated `Demo/` changes only) on Apple M1, 8 GB RAM, macOS 26.5, JDK 24.0.1, Docker 29.2.0. Earlier runs were not overwritten. These remain **pilot** results: expert review of the catalog, RQ1 labels and the RQ3 simulator is still open.

## RQ1: shortlist agreement

- Command: `node documents/research/tools/run_rq1_shortlist_agreement.mjs 20261126-rerun`
- Output: [results/rq1/20261126-rerun/](../../results/rq1/20261126-rerun/report.json)
- Outcome: identical to `20261125-rerun` apart from `runId`. G0 Hit Rate@5 48/50 (96%), C0 41/50 (82%); paired G0 − C0 +0.14 [+0.06, +0.24]; matches per profile G0 better 29, tied 21, worse 0.

## RQ2: directed 3–5-hop shortest path

- Superseded and removed in favor of the **9 December 2026** 8-layer, 9-relationship **Neo4j 5.26.34 vs. PostgreSQL 17.6 (`WITH RECURSIVE`)** 1,000-query benchmark in [results/rq2/20261209-neo4j-vs-postgresql/](../../results/rq2/20261209-neo4j-vs-postgresql/) and [evidence/rq2/20261209-neo4j-vs-postgresql/](../rq2/20261209-neo4j-vs-postgresql/).

## RQ3: pathway efficiency simulation

- Command: `java -cp backend/target/classes:<maven classpath> com.adaptlearngraph.research.Rq3SimulationRunner <scratch root> 74be9cfd`. The scratch root links to `backend/` and `documents/research/data/`, so the runner's fixed output directory did not overwrite `results/rq3/20261125-r2-runtime-parity/`.
- Outcome: `report.json`, `events.jsonl.gz` (decompressed) and `hidden-state.jsonl.gz` (decompressed) are byte-identical to `20261125-r2-runtime-parity`. `run-manifest.json` differs only in `generatedAt`, `runtimeSeconds` and `gitCommit`. Copies of the report, manifest and checksums are in [results/rq3/20261126-rerun-verify/](../../results/rq3/20261126-rerun-verify/); the identical event logs were not duplicated.
- Headline: D(40) S0 0.6128, A0 0.5701, S1 0.5565. ΔD(40) S0 − A0 = +0.0427 [+0.0342, +0.0520]; S1 − A0 = −0.0136 [−0.0177, −0.0098]. A0 wins 72, ties 27, loses 1. Release 49.40% / 61.83% / 64.40%.
