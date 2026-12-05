# WF-05 — E2E Workflow Test Case (1)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

This test follows one Employee from role selection through an approved and completed pathway.

**Total:** 1 cases — Passed 1 · Failed 0 · Pending 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-E2E01](#tc-wf05-e2e01--main-workflow-an-employee-completes-an-approved-learning-pathway) | Main workflow: An Employee completes an approved learning pathway | `WF-05` | E2E workflow | Auto | Passed |

## 2. How to run

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
npx playwright test --config=playwright.report5-wf05.config.ts system-tests/EVIDENCE-WF05-e2e.spec.ts
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-05-revision-2/README.md)

## 3. Test case details

### TC-WF05-E2E01 — Main workflow: An Employee completes an approved learning pathway

| Property | Value |
| :--- | :--- |
| Covers | `WF-05` |
| Type | E2E workflow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-e2e.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-e2e.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-e2e-complete/TC-WF05-E2E01.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-E2E01-history.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-e2e.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-E01-11-pathway-completed.png) |

**Pre-conditions**

A published role has learning modules, a prerequisite and a certificate requirement.

**Procedure**

1. Activate the Baseline as L&D Manager and set Skill Assessment rules as Expert.
2. Choose a role and level, start the Baseline, save one answer, reopen and submit.
3. Review the skills to improve and send the pathway request.
4. Open the saved pathway as Expert and approve it.
5. Complete the first module and pass its Skill Assessment.
6. Complete the second module and miss a prerequisite in its assessment.
7. Submit certificate evidence and approve it as the Expert.
8. Complete the required extra learning and pass a fresh main assessment.
9. Reload the pathway and check completion and history.

**Test data**

One Employee, one L&D Manager and an assigned Expert

**Expected result**

The pathway is Completed. Each approved requirement has its own proof. The Baseline and first failed result remain in history.

---
