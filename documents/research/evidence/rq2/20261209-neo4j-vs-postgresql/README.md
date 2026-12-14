# RQ2 Evidence: Neo4j vs. PostgreSQL Benchmark (2026-12-09)

Execution record for the 9 December 2026 RQ2 8-layer, 9-relationship ontology benchmark comparing **Neo4j 5.26.34** (`allShortestPaths`) and **PostgreSQL 17.6** (`WITH RECURSIVE` over indexed `rq2_benchmark_edge` + 8 normalized tables).

- **Runner:** `PlatformGraphBenchmarkService` + `Rq2BenchmarkSeedBootstrap` (Spring Boot backend inside `compose.dev.yml`)
- **Workload:** 50 warm-ups + 1,000 balanced 3–5-hop queries (`334` × 3-hop, `333` × 4-hop, `333` × 5-hop) per scale and engine
- **Input datasets:** [../../../data/rq2/](../../../data/rq2/)
- **Run outputs:** [../../../results/rq2/20261209-neo4j-vs-postgresql/result-1k.json](../../../results/rq2/20261209-neo4j-vs-postgresql/result-1k.json) and [../../../results/rq2/20261209-neo4j-vs-postgresql/result-10k.json](../../../results/rq2/20261209-neo4j-vs-postgresql/result-10k.json)

| Scale | Nodes / Rels | Engine | Mean (ms) | P50 (ms) | P95 (ms) | StdDev (ms) | Speedup (PG / Neo4j) |
|---|---:|---|---:|---:|---:|---:|---:|
| `1k` | 1,000 / 6,100 | Neo4j 5.26.34 | 4.74 | 4.65 | 6.42 | 1.08 | **4.26x** |
| `1k` | 1,000 / 6,100 | PostgreSQL 17.6 | 20.18 | 19.57 | 25.61 | 2.63 | — |
| `10k` | 10,000 / 511,000 | Neo4j 5.26.34 | 6.10 | 6.14 | 9.32 | 2.01 | **6.91x** |
| `10k` | 10,000 / 511,000 | PostgreSQL 17.6 | 42.13 | 38.15 | 71.67 | 15.90 | — |
