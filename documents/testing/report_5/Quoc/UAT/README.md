# Quoc — UAT

- **Member:** Trần An Quốc
- **Scope:** WF-05 (`FR-WF05-01`..`FR-WF05-06`)
- **Target:** UAT scenarios assigned for `WF-05`

Test documentation, reports and evidence for `UAT`.

| Scenario | Main steps | Expected result | Evidence |
| :--- | :--- | :--- | :--- |
| DS-05a - Complete an approved pathway | Configure Baseline/Skill Assessment -> choose Role/level -> save/resume/submit Baseline -> request and approve pathway -> learn and assess modules -> discover and fulfill supplementation -> submit/approve certificate -> explicitly pass its bound assessment -> open completion/history | Required roots have distinct proof; approval alone awards no proof; original diagnostic and failed papers remain readable. | [E2E spec](../../../../../frontend/system-tests/EVIDENCE-WF05-e2e.spec.ts), [verified completion](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/screenshots/TC-WF05-E2E01-history.png) |
| DS-05b - Correct rejected certificate evidence | Fail a mandatory answer -> submit certificate -> reject with reason -> submit corrected evidence | Assessment gives no credit; rejection history remains and replacement is pending. | [System spec](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts), [verified result](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/screenshots/TC-WF05-ST10-verified.png) |
| DS-05c - Finish supplementation and reassess | Complete main learning -> fail prerequisite -> learn and assess supplementary requirement -> take a fresh main paper -> reload completion/history | Original failed outcome remains immutable; accepted evidence fulfills the required work. | [System spec](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts), [verified result](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/screenshots/TC-WF05-ST07-verified.png) |

- [Review 2 Commitment](../../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md#65-workflow-wf-05)
- [Demo Scenarios in the Test Cases workbook](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx)
- [Current results and evidence](../../evidence/TC-WF05/runs/2026-12-11-ui-alignment/README.md)
