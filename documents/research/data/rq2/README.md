# RQ2 Benchmark Datasets (`1k` & `10k`)

Input datasets for the 9 December 2026 **RQ2** 8-layer competency ontology benchmark comparing **Neo4j 5.26.34** against **PostgreSQL 17.6** (`WITH RECURSIVE`), including the combined bundle [rq2-defense-data.json](rq2-defense-data.json).

## Structure

- **`db/neo4j/`** — Neo4j 5.26.34 graph snapshots (`db-neo4j.json`, plus `1k/` and `10k/` split by 8 node layers under `nodes/` and 9 relationship types under `relationships/`):
  - `1k`: `1,000` nodes, `6,100` relationships
  - `10k`: `10,000` nodes, `511,000` relationships
  - 8 node layers: `Department`, `JobPosition`, `TargetRole`, `Level`, `Competency`, `MicroSkill`, `LearningModule`, `Certificate`
  - 9 relationship types: `HAS_JOB_POSITION`, `HAS_ROLE`, `HAS_LEVEL`, `HAS_COMPETENCY`, `HAS_SKILL`, `REQUIRES_SKILL`, `TEACHES`, `HAS_SKILL_PREREQUISITE`, `REQUIRES_CERTIFICATE`
- **`db/postgresql/`** — PostgreSQL 17.6 relational snapshots (`db-postgresql.json`, plus `1k/` and `10k/` split by 8 normalized tables under `tables/` and indexed `rq2_benchmark_edge` chunks under `edges/`).
- **`node-pairs/`** — Identical 1,000-pair query workloads per scale (`node-pairs-1k.json`, `node-pairs-10k.json`, and per-hop splits `1k/{3,4,5}-hop.json` & `10k/{3,4,5}-hop.json` with balanced 334 / 333 / 333 allocation).

## Benchmark Results

Measured latency outputs (`result-1k.json`, `result-10k.json`) are stored in:
- [../../results/rq2/20261209-neo4j-vs-postgresql/](../../results/rq2/20261209-neo4j-vs-postgresql/)
