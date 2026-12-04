# Khoi — E2E-WF-Test (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role & Competency Ontology (`FR-WF02-01`..`FR-WF02-04`)
- **BM04 Minimum Target:** `1` E2E workflow test (`WF-02`)
- **Current Count:**
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`System` / `E2E workflow`):** **`1`** (`TC-21`)
  - **Automated Playwright E2E Tests in Repo:** **`2`** (`REQ-WF02-e2e-workflow.spec.ts` + `REQ-018-neo4j-persistence-crud.spec.ts`)

---

## 1. How the E2E Workflow Test Works & Traceability

| TC ID | Spec File | How It Works (Cross-Actor End-to-End Flow) |
| :--- | :--- | :--- |
| `TC-21` (`TC-WF02-F21`) | `frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts` | 1. **L&D Manager** logs in, opens **Roles**, validates the Create modal (`2–128` char bounds), and dispatches a role to the assigned Domain Expert.<br>2. **Domain Expert** switches to the Expert portal, opens the `SENT` role, configures per-level Competencies and Micro-skills with required knowledge levels (`FOUNDATION`/`ADVANCED`), and submits.<br>3. **L&D Manager** opens **View Details** on the `SUBMITTED` role, verifies completeness, and clicks **Approve & Publish**, asserting the role transitions to `ACTIVE`/`PUBLISHED`. |
| *(Supporting Neo4j E2E)* | `frontend/system-tests/REQ-018-neo4j-persistence-crud.spec.ts` | Verifies full-stack Neo4j persistence across ontology CRUD operations against the live database containers. |

---

## 2. Source Files & Evidence

- `frontend/system-tests/REQ-WF02-e2e-workflow.spec.ts` (`1` test)
- `frontend/system-tests/REQ-018-neo4j-persistence-crud.spec.ts` (`1` test)
- Evidence artifacts: `documents/testing/report_5/evidence/TC-WF02/` & `SEP490_Report5_Test_Cases_v2.xlsx` (`TC-21`)

## 3. How to Reproduce
```powershell
cd frontend; npx playwright test --config=playwright.system.config.ts system-tests/REQ-WF02-e2e-workflow.spec.ts
```
