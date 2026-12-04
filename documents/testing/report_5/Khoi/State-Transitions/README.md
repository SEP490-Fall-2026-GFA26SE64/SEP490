# Khoi — State-Transitions (`WF-02`)

- **Member:** Nguyễn Anh Khôi
- **Workflow Scope:** `WF-02` — Target Role Lifecycle (`TR-01`..`TR-09`)
- **BM04 Minimum Target:** `1` state transition test (minimum per BM04)
- **Current Count:**
  - **`SEP490_Report5_Test_Cases_v2.xlsx` (`Integration` / `State transition`):** **`9`** (`TC-22`..`TC-30`)
  - **Automated Playwright + Backend Transition Tests:** **`9`** Playwright state-transition tests (`REQ-WF02-state-transitions.spec.ts`) + controller/service transition assertions

---

## 1. How Each State Transition Test Works & Traceability

Each test executes a real Target Role lifecycle transition through the UI/API harness, asserts the persisted status change (or rejection on invalid transition), and verifies actor visibility (`LD_MANAGER` vs. `DOMAIN_EXPERT`).

| TC ID | Transition ID | Transition | How It Works (Actor, Action & Verified Outcome) |
| :--- | :--- | :--- | :--- |
| `TC-22` | `TR-01` | `DRAFT -> DRAFT` | `LD_MANAGER` creates or edits a `DRAFT` role (title/description/levels) and saves without dispatching → remains `DRAFT`. |
| `TC-23` | `TR-02` | `DRAFT -> SENT` | `LD_MANAGER` assigns an eligible `DOMAIN_EXPERT` to a `DRAFT` role and clicks **Send to Expert** → status becomes `SENT` and appears in the Expert's queue. |
| `TC-24` | `TR-03` | `STAGED -> SENT` | `LD_MANAGER` assigns an eligible `DOMAIN_EXPERT` to an imported `STAGED` role and dispatches → status becomes `SENT`. |
| `TC-25` | `TR-04` | `SENT -> SUBMITTED` | Assigned `DOMAIN_EXPERT` configures ≥1 competency and ≥1 micro-skill with knowledge levels on every role level and clicks **Submit to L&D Manager** → status becomes `SUBMITTED`. |
| `TC-26` | `TR-05` | `SUBMITTED -> REJECTED` | `LD_MANAGER` reviews a `SUBMITTED` role, enters revision feedback (`rejectionReason`), and returns it → status becomes `REJECTED` with feedback visible to the Expert. |
| `TC-27` | `TR-06` | `REJECTED -> SUBMITTED` | Assigned `DOMAIN_EXPERT` updates missing configurations on a `REJECTED` role and resubmits → status returns to `SUBMITTED`. |
| `TC-28` | `TR-07` | `SUBMITTED -> PUBLISHED` | `LD_MANAGER` reviews a complete `SUBMITTED` role and clicks **Approve & Publish** → status becomes `ACTIVE`/`PUBLISHED` and direct editing locks. |
| `TC-29` | `TR-08` | `PUBLISHED -> UNPUBLISHED` | `LD_MANAGER` unpublishes an active role → status becomes `UNPUBLISHED` (hidden from new learner selections while preserving historical pathways). |
| `TC-30` | `TR-09` | `PUBLISHED/UNPUBLISHED -> DRAFT` | `LD_MANAGER` or `DOMAIN_EXPERT` clicks **Create Successor Draft** → creates a new `DRAFT` version (`v+1`) while keeping the published revision isolated. |

---

## 2. Source Files & Evidence

- `frontend/system-tests/REQ-WF02-state-transitions.spec.ts` (`9` Playwright tests)
- `backend/src/test/java/com/adaptlearngraph/apis/OrganizationTargetRoleControllerTest.java` (HTTP transition & `403`/`422` guards)
- `backend/src/test/java/com/adaptlearngraph/services/OrganizationTargetRoleApplicationServiceTest.java` (service transition logic)
- Evidence artifacts: `documents/testing/report_5/evidence/TC-WF02/results.json` & `SEP490_Report5_Test_Cases_v2.xlsx` (`RUN-02`, `RUN-03`, `RUN-04`)

## 3. How to Reproduce
```powershell
cd frontend; npx playwright test --config=playwright.system.config.ts system-tests/REQ-WF02-state-transitions.spec.ts
```
