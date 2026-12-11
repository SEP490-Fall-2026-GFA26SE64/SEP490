# WF-05 — Report 5

- **Member:** Trần An Quốc
- **Scope:** Assessment and Adaptive Learning Pathway

| Test group | Cases | Documentation |
| :--- | ---: | :--- |
| Unit | 18 | [Unit tests](Unit-Test/README.md) |
| API integration | 12 | [API integration tests](API-Integration/README.md) |
| State transitions | 7 | [State transition tests](State-Transitions/README.md) |
| System | 12 | [System tests](System-Test/README.md) |
| Performance | 1 | [NFR test](NFRs/README.md) |
| End-to-end | 1 | [E2E workflow test](E2E-WF-Test/README.md) |

- [Test Cases workbook](SEP490_Report5_Test_Cases_WF05_Quoc.xlsx)
- [Unit Test workbook](SEP490_Report5_Unit_Test_WF05_Quoc.xlsx)
- [Checklist](WF-05_Test_Checklist.md)
- [Test runs and evidence](../evidence/TC-WF05/runs/2026-12-11-ui-alignment/README.md)
- [Demo scenarios](UAT/README.md)

## Current verification

[Backend maintenance and CI verification](../evidence/TC-WF05/runs/2026-12-11-test-maintenance/README.md):266 WF05 checks Passed, including9 unchanged architecture checks. The existing18/12/7 Report5 IDs and24-unit/101-scenario service register remain preserved. All212 remaining backend test/fixture sources compile.

Use `./mvnw -B -ntp -Pwf05-ci test` from `backend`. The profile compiles52 current sources/fixtures and executes45 test classes. New WF05 tests must be added to both source and execution lists. Docker/Testcontainers is required; `WF05_JDBC_URL` is rejected. Other workflow commands remain unchanged and their existing CI selections were checked successfully.

[UI/system/real-AI verification](../evidence/TC-WF05/runs/2026-12-11-ui-alignment/README.md): frontend47/47, browser UI12/12, actual API system12/12, E2E1/1. Certificate approval requires its exact assessment before qualification. The frontend CI workflow is prepared. The known TanStack observer warning and isolated runtime boundaries are recorded with the evidence.

Retired WF05 tests/recorders and superseded media were removed by explicit approval. Current screenshots and canonical cases remain. Workbooks/raw historical reports retain their dated scope. NFR checks were not rerun. GitHub verification of the new working tree remains pending commit/push approval.
