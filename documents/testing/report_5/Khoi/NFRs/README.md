# Khoi — NFRs (`WF-02` / `NFR-P02` / `FR-RQ02-01`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Neo4j Graph Query Latency (`NFR-P02` / `NFR-WF02-01` / `FR-RQ02-01`)
- **BM04 Minimum Target:** `1` NFR test (`NFR-P02`)
- **Current Count:**
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`System` / `NFR`):** **`1`** (`TC-40`)
  - **Automated Playwright NFR Benchmark Tests:** **`3`** (`REQ-RQ2-graph-latency-benchmark.spec.ts`) + backend service tests (`PlatformGraphBenchmarkServiceTest.java`)

---

## 1. How the NFR Benchmark Test Works & Traceability

- **Local-Only Seeding:** `Rq2BenchmarkSeedBootstrap` runs automatically on startup when `rq2-benchmark.seed-enabled=true` (enabled by default in `application-local.yml` for local Docker Compose; disabled in `application.yml` and `compose.deploy.yml` so production Neo4j is never polluted). It pre-warms isolated `1k`, `5k`, and `10k` synthetic ontology partitions across all 8 node labels (`Department`, `JobPosition`, `TargetRole`, `Level`, `Competency`, `MicroSkill`, `LearningModule`, `Certificate`).
- **Benchmark Execution (`TC-40`):**

| Spec Test | How It Works (Steps, Scale & Assertions) |
| :--- | :--- |
| `renders Experiment 2 (RQ2) page with runtime statistics and scale profiles` | Authenticates as Platform Admin (`platform.admin@adaptlearngraph.com`), navigates to `/platform-admin/graph-benchmark`, verifies the **Monitor** 4-step query illustration and **Benchmark Setup** cards (`Runtime`, `Mean Latency`, `P95 Latency`, `1k/5k/10k Nodes`, `1,000 samples`, `50 warm-up runs`). |
| `executes benchmark, displays 4-step breakdown, scale matrix, and Capstone defense arguments` | Selects `5k Nodes` + fixture set, triggers **Run Benchmark**, waits for live Neo4j 3–5-hop traversal execution (`1,000` queries), and asserts Mean/P95 latency, 4-step breakdown, scale matrix, and export JSON readiness. |
| `sidebar displays Graph Benchmark (RQ2) link under Platform Admin` | Verifies Platform Admin navigation integration for the RQ2 benchmark page. |

---

## 2. Source Files & Evidence

- `frontend/system-tests/REQ-RQ2-graph-latency-benchmark.spec.ts` (`3/3` passed on live local Docker Compose `http://127.0.0.1:8088`)
- `backend/src/main/java/com/adaptlearngraph/config/Rq2BenchmarkSeedBootstrap.java`
- `backend/src/main/java/com/adaptlearngraph/services/PlatformGraphBenchmarkService.java`
- `backend/src/test/java/com/adaptlearngraph/services/PlatformGraphBenchmarkServiceTest.java`

## 3. How to Reproduce (Local Docker Compose)
```powershell
docker compose -f compose.dev.yml up -d
cd frontend; npx playwright test --config=playwright.system.config.ts system-tests/REQ-RQ2-graph-latency-benchmark.spec.ts
```
