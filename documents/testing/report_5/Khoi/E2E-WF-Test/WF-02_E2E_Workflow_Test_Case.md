# WF-02 — End-to-End Workflow Test Case (1)

- **Thành viên:** Nguyễn Anh Khôi
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF02_Khoi.xlsx](../SEP490_Report5_Test_Cases_WF02_Khoi.xlsx)

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## Chi tiết

### TC-WF02-E2E01 — End-to-end WF-02: Expert creates Competency & Micro-skill -> L&D Manager creates Target Role -> Knowledge Graph verified

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `WF-02` |
| Loại | E2E workflow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Anh Khôi (local run)) |
| Test & Evidence | `frontend/system-tests/EVIDENCE-WF02-e2e.spec.ts | Evidence: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-E2E01.webm` |

**Pre-conditions:** Isolated WF-02 Docker stack running with seeded TechNova accounts

**Procedure:** 1. Expert creates Competency and Micro-skill in Ontology. 2. L&D Manager creates Target Role and dispatches to Expert. 3. Expert opens Explore Graph to verify Ontology Knowledge Graph.

**Test data:** Competency: COMP-E2E-xxxxx; Skill: MS-E2E-xxxxx; Role: E2E Ontology Role xxxxx

**Expected result:** All entities persist in Neo4j and Knowledge Graph renders cleanly

---
