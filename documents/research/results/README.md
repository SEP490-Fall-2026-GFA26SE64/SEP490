# Research results

Immutable empirical run outputs recorded for the manuscript ([../RESEARCH_MANUSCRIPT.md](../RESEARCH_MANUSCRIPT.md) / [../RESEARCH_MANUSCRIPT.docx](../RESEARCH_MANUSCRIPT.docx)):

- **RQ1 (shortlist agreement, 50 held-out profiles)**:
  - [rq1/20261125-rerun/](rq1/20261125-rerun/report.json), from [RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx](../RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx) and [RQ1_Golden_Set_50_Dong_Thuan.xlsx](../RQ1_Golden_Set_50_Dong_Thuan.xlsx). G0 Hit Rate@5 `96%` (48/50), mean overlap `2.30/5`. C0 `82%` (41/50), `1.28/5`. Paired G0 − C0 `+14 pp` [+6, +24].
- **RQ2 (directed 3–5-hop shortest path, Neo4j 5.26.34 vs. indexed PostgreSQL 17.6 `WITH RECURSIVE`, 8-layer ontology, 50 warm-up + 1,000 balanced queries per scale; input datasets in [../data/rq2/](../data/rq2/))**:
  - [rq2/20261209-neo4j-vs-postgresql/](rq2/20261209-neo4j-vs-postgresql/):
    - `1k` (1,000 nodes / 6,100 rels): Neo4j mean `4.74` ms (P50 `4.65`, P95 `6.42`, stdDev `1.08`) vs. PostgreSQL mean `20.18` ms (P50 `19.57`, P95 `25.61`) — **4.26x** speedup.
    - `10k` (10,000 nodes / 511,000 rels): Neo4j mean `6.10` ms (P50 `6.14`, P95 `9.32`, stdDev `2.01`) vs. PostgreSQL mean `42.13` ms (P50 `38.15`, P95 `71.67`) — **6.91x** speedup.
- **RQ3 (Adaptive pathway efficiency on 100 profiles × 30 seeded replicates, 40-unit activity budget)**:
  - Current run r2 (runtime parity): [rq3/20261125-r2-runtime-parity/](rq3/20261125-r2-runtime-parity/report.json). `S0` final target distance `0.6128`, `A0` `0.5701`, `S1` `0.5565`; ΔD(40) S0 − A0 = `+0.0427`, 95% CI `[+0.0342, +0.0520]`; S1 − A0 = `−0.0136`; release `49.40%` / `61.83%` / `64.40%`. Includes the policy-facing event log, evaluator-only hidden state, run manifest with engine/input SHA-256, and `SHA256SUMS.txt`.
  - Superseded run r1: [rq3/20261125-r1-superseded/report.json](rq3/20261125-r1-superseded/report.json). Its A0 reimplemented supplementation inside the runner. Kept for history only.
  - Verification record: [../evidence/rq3/20261125/README.md](../evidence/rq3/20261125/README.md).
