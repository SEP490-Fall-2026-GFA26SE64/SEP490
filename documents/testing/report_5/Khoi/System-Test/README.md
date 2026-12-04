# Khoi — System-Test (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role & Competency Ontology (`FR-WF02-01`..`FR-WF02-04`)
- **BM04 Minimum Target:** `8` use-case system tests (`4 features × 2`: main path + alternative/exception flow)
- **Current Count:**
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`System` / `Feature: main path` + `Feature: alternative flow`):** **`10`** (`5` main + `5` alternative)
  - **Automated Playwright UI/System Tests in Repo:** **`32`** tests across `7` WF-02 Playwright specs

---

## 1. How Each System Test Works & Traceability

Playwright drives a real Chromium browser against the React UI (either with the deterministic WF-02 API harness or against the live Docker Compose stack at `http://127.0.0.1:8088`), verifying user flows, modal validation, toasts, and persisted DOM updates.

| TC ID | Feature | Flow Type | Playwright Spec | How It Works (User Steps & Verified UI/API Outcome) |
| :--- | :--- | :--- | :--- | :--- |
| `TC-01` | `FR-WF02-01` | Main path | `REQ-WF02-report5-flow.spec.ts` | Opens **Ontology → Competencies**, clicks **Create**, fills code/title/description, submits → modal closes and new competency row renders. |
| `TC-02` | `FR-WF02-01` | Alternative flow | `REQ-WF02-report5-flow.spec.ts` | Clicks **Edit** on an existing competency, updates code/title, saves → updated values persist in the table. |
| `TC-05` | `FR-WF02-02` | Main path | `REQ-WF02-report5-flow.spec.ts` + `REQ-012-microskill-knowledge-validation.spec.ts` | Opens **Ontology → Micro-skills → Create**, configures `Module and assessment` / `Certificate` for all 3 knowledge levels (verified blocked if any level is unconfigured on live Docker → `201 Created` once all 3 are set). |
| `TC-06` | `FR-WF02-02` | Alternative flow | `REQ-WF02-report5-flow.spec.ts` | Edits an existing micro-skill's title, description, or knowledge verification mode and saves updates. |
| `TC-10` | `FR-WF02-03` | Main path | `REQ-WF02-report5-flow.spec.ts` | `LD_MANAGER` opens **Roles → Create**, enters role metadata, defines levels & durations, assigns an eligible `DOMAIN_EXPERT`, and dispatches. |
| `TC-11` | `FR-WF02-03` | Alternative flow | `REQ-WF02-report5-flow.spec.ts` | `LD_MANAGER` edits an existing `DRAFT`/`STAGED` role before dispatch and saves changes. |
| `TC-12` | `FR-WF02-03` | Main path | `REQ-WF02-report5-flow.spec.ts` + `REQ-011-F02-expert-sent-role-visibility.spec.ts` | `DOMAIN_EXPERT` opens an assigned `SENT` role, maps competencies and micro-skills with knowledge levels per level, and submits. |
| `TC-14` | `FR-WF02-03` | Alternative flow | `REQ-WF02-report5-flow.spec.ts` | `DOMAIN_EXPERT` opens a `REJECTED` role, reads the manager's revision feedback banner, updates missing mappings, and resubmits. |
| `TC-18` | `FR-WF02-04` | Main path | `REQ-WF02-report5-flow.spec.ts` | Opens **Ontology → Explore Graph**, loads ontology nodes/edges, and verifies Role/Competency/MicroSkill graph rendering & zoom/fit controls. |
| `TC-36` | `FR-WF02-04` | Alternative flow | `REQ-017-F02-ontology-explore-graph.spec.ts` | Opens **Explore Graph** on a Target Role, filters by level and searches by skill keyword, verifying displayed nodes/edges match the role configuration. |

---

## 2. Source Files & Evidence

- `frontend/system-tests/REQ-WF02-report5-flow.spec.ts` (`20` tests)
- `frontend/system-tests/REQ-012-microskill-knowledge-validation.spec.ts` (`1` live Docker test — `RUN-06` in `Test Runs`: `1/1` passed)
- `frontend/system-tests/REQ-017-F01-ontology-and-roles-flow.spec.ts` (`2` tests)
- `frontend/system-tests/REQ-017-F02-ontology-explore-graph.spec.ts` (`2` tests)
- `frontend/system-tests/REQ-011-F01-role-lifecycle-approved-and-excel-import.spec.ts` (`3` tests)
- `frontend/system-tests/REQ-011-F02-expert-sent-role-visibility.spec.ts` (`1` test)
- `frontend/system-tests/REQ-018-target-role-authoring-and-graph.spec.ts` (`3` tests)
- Evidence artifacts: `documents/testing/report_5/evidence/TC-WF02/results.json` & `documents/testing/report_5/evidence/TC-WF02/screenshots/`

## 3. How to Reproduce
```powershell
# Live Docker Compose stack required for live specs (http://127.0.0.1:8088)
docker compose -f compose.dev.yml up -d
cd frontend; npx playwright test --config=playwright.system.config.ts system-tests/REQ-WF02-report5-flow.spec.ts system-tests/REQ-012-microskill-knowledge-validation.spec.ts system-tests/REQ-017-F02-ontology-explore-graph.spec.ts
```
