# WF-05 — NFR Test Case (1)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

This test records how long the system takes to create a pathway and apply approved certificate evidence.

**Total:** 1 cases — Passed 1 · Failed 0 · Pending 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-NFR01](#tc-wf05-nfr01--nfr-p04-measure-pathway-creation-and-certificate-updates) | NFR-P04: Measure pathway creation and certificate updates | `NFR-P04` | NFR | Auto | Passed |

## 2. How to run

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
npx playwright test --config=playwright.report5-wf05.config.ts system-tests/EVIDENCE-WF05-nfr-pathway-processing.spec.ts
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-05-revision-2/README.md)

## 3. Test case details

### TC-WF05-NFR01 — NFR-P04: Measure pathway creation and certificate updates

| Property | Value |
| :--- | :--- |
| Covers | `NFR-P04` |
| Type | NFR |
| Level | System |
| Technique | Performance measurement |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-nfr-pathway-processing.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-nfr-pathway-processing.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Measurement report | [TC-WF05-NFR01-pathway-processing.md](TC-WF05-NFR01-pathway-processing.md) |

**Pre-conditions**

Six independent requests with a valid certificate route are ready.

**Procedure**

1. Time each pathway request until the result is saved.
2. Time each certificate approval until the requirement updates.
3. Report sample times and any errors.

**Test data**

One practice run and five timed runs for each action

**Expected result**

The report shows all measurements, median, p95 and error counts.

---
