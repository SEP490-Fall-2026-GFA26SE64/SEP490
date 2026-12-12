# RQ2 Neo4j vs. PostgreSQL Benchmark (2026-12-09)

Side-by-side 8-layer, 9-relationship competency ontology benchmark executed via `PlatformGraphBenchmarkService` and `Rq2BenchmarkSeedBootstrap` on **Neo4j 5.26.34** (`allShortestPaths`) and **PostgreSQL 17.6** (`WITH RECURSIVE` over indexed `rq2_benchmark_edge` + 8 normalized tables).

## Workload
- **Warm-up:** 50 queries per scale and engine
- **Measured:** 1,000 balanced 3–5-hop queries per scale and engine (`334` × 3-hop, `333` × 4-hop, `333` × 5-hop)
- **Input datasets & node pairs:** [../../../../data/rq2/](../../../../data/rq2/) and [rq2-defense-data.json](../../../../data/rq2/rq2-defense-data.json)

## Results Summary

| Scale | Nodes / Rels | Engine | Mean (ms) | P50 (ms) | P95 (ms) | Min / Max (ms) | StdDev (ms) | Total (ms) | Speedup (PG / Neo4j) | File |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| `1k` | 1,000 / 6,100 | Neo4j 5.26.34 | 4.74 | 4.65 | 6.42 | 2.87 / 16.71 | 1.08 | 4,742.15 | **4.26x** | [result-1k.json](result-1k.json) |
| `1k` | 1,000 / 6,100 | PostgreSQL 17.6 | 20.18 | 19.57 | 25.61 | 15.50 / 36.34 | 2.63 | 20,184.93 | — | [result-1k.json](result-1k.json) |
| `10k` | 10,000 / 511,000 | Neo4j 5.26.34 | 6.10 | 6.14 | 9.32 | 2.65 / 18.91 | 2.01 | 6,096.65 | **6.91x** | [result-10k.json](result-10k.json) |
| `10k` | 10,000 / 511,000 | PostgreSQL 17.6 | 42.13 | 38.15 | 71.67 | 19.23 / 106.03 | 15.90 | 42,129.95 | — | [result-10k.json](result-10k.json) |

> **Note on earlier folders:** `20261124-standalone/`, `20261125-rerun/`, and `20261126-rerun/` are historical Neo4j-only (`5.26.33`) `MicroSkill` pilot runs preserved unchanged with their original SHA-256 manifests.
