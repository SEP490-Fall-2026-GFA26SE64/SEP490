# Khoi — UAT & Demo Scenarios (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role & Competency Ontology (`FR-WF02-01`..`FR-WF02-04`)
- **BM04 Target:** `3` Demo / UAT scenarios for `WF-02` (`1` Main + `2` Exception; UAT scenarios are tracked separately and not counted in the `188` team test-case total)
- **Current Count:** **`3`** documented Demo/UAT scenarios (`DS-02a`, `DS-02b`, `DS-02c`) in `SEP490_Report5_Test_Cases_v2.xlsx` (`Demo Scenarios` tab)

---

## 1. How Each Demo / UAT Scenario Works & Traceability

| Scenario ID | Type | Actors | How It Works (Live Demo Steps & Acceptance Verification) |
| :--- | :--- | :--- | :--- |
| `DS-02a` | **Main** | `LD_MANAGER`, `DOMAIN_EXPERT` | 1. `LD_MANAGER` creates a Target Role under a job position, assigns an eligible `DOMAIN_EXPERT`, and dispatches.<br>2. `DOMAIN_EXPERT` imports/links competencies, micro-skills (with 3-level Module/Certificate verification), and prerequisite edges via **Explore Graph**.<br>3. `DOMAIN_EXPERT` configures per-level competencies/micro-skills on the `SENT` role and submits.<br>4. `LD_MANAGER` reviews and publishes (`ACTIVE`/`PUBLISHED`). |
| `DS-02b` | **Exception** | `LD_MANAGER`, `DOMAIN_EXPERT` | 1. `LD_MANAGER` reviews a `SUBMITTED` role with incomplete/missing level configuration, enters revision feedback, and returns it (`REJECTED`).<br>2. `DOMAIN_EXPERT` views the revision feedback banner, completes the missing competency/micro-skill mappings, and resubmits.<br>3. `LD_MANAGER` approves and publishes. |
| `DS-02c` | **Exception** | `LD_MANAGER`, `DOMAIN_EXPERT` | 1. Attempts direct editing of a `PUBLISHED` Target Role → verifies direct edits are locked and uses **Create Successor Draft** (`v+1` in `DRAFT` status).<br>2. Attempts deleting an in-use micro-skill referenced by a published role → verifies deletion is blocked (`409 Conflict` + destructive warning toast). |

---

## 2. Source Files & Evidence

- `SWP490_R2_BM04_Review2_Commitment_1.docx` (WF-02 Demo Scenarios)
- `SEP490_Report5_Test_Cases_v2.xlsx` (`Demo Scenarios` sheet)
- Automated UI verification & screenshots: `frontend/system-tests/REQ-WF02-report5-flow.spec.ts` and `documents/testing/report_5/evidence/TC-WF02/`
