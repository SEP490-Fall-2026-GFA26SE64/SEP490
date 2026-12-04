# WF-02 — NFR Test Case (1)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Báo cáo đo:** [TC-WF02-NFR01-response-time.md](./TC-WF02-NFR01-response-time.md)

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## Chi tiết

### TC-WF02-NFR01 — Graph query execution latency of representative WF-02 Neo4j-backed endpoints (NFR-P02)

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `NFR-P02` |
| Loại | NFR |
| Level | System |
| Kỹ thuật | Performance measurement |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-nfr-response-time.spec.ts | Evidence: documents/testing/report_5/Khoi/NFRs/TC-WF02-NFR01-response-time.md` |

**Pre-conditions:** Isolated WF-02 Docker stack running

**Procedure:** EVIDENCE-WF02-nfr-response-time.spec.ts: 5 warm-up + 30 sequential requests on competencies, micro-skills, target-roles, and target-role graph

**Test data:** 30 samples per endpoint

**Expected result:** 0 errors; min, median, p95, and max timings recorded in TC-WF02-NFR01-response-time.md

---
