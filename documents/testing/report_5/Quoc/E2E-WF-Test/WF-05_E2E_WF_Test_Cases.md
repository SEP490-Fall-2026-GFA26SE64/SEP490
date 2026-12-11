# WF-05 — E2E Workflow Test Case (1)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

This test follows one Employee from role selection through an approved and completed pathway.

Current verification: [2026-12-11 results and limits](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/README.md). All documented cases below passed on the current application with isolated data; previous media have been superseded.

**Current total (2026-12-11):** 1 case ? Passed 1 ? Failed 0 ? Skipped 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-E2E01](#tc-wf05-e2e01--main-workflow-an-employee-completes-an-approved-learning-pathway) | Main workflow: An Employee completes an approved learning pathway | `WF-05` | E2E workflow | Auto | Passed |

## 2. How to run

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
$env:WF05_FIXTURE_FILE = '<absolute path to fresh isolated fixture JSON>'
npx playwright test --config=playwright.report5-wf05.config.ts system-tests/EVIDENCE-WF05-e2e.spec.ts
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/README.md)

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
| Final result | Passed (2026-12-11) |
| Results | [Current test report](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/verification-summary.json) |
| Current evidence | [Verified screenshot](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/screenshots/TC-WF05-E2E01-history.png) |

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
8. Confirm approval alone adds no proof; take and pass the assessment bound to the approved submission.
9. Complete the required extra learning and pass a fresh main assessment.
10. Reload the pathway and check completion and history.

**Test data**

One Employee, one L&D Manager and an assigned Expert

**Expected result**

The pathway is Completed. Each fulfilled requirement has its own proof, including the assessment of the approved certificate. The Baseline and first failed result remain in history.

---
