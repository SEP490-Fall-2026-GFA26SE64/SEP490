# Quoc — UAT

- **Member:** Trần An Quốc
- **Scope:** WF-05 (`FR-WF05-01`..`FR-WF05-06`)
- **Target:** UAT scenarios assigned for `WF-05`

Test documentation, reports and evidence for `UAT`.

| Scenario | Main steps | Expected result | Evidence |
| :--- | :--- | :--- | :--- |
| DS-05a — Complete an approved pathway | L&D Manager activates the Baseline and Expert sets Skill Assessment rules → Employee selects a role and level, saves and resumes the Baseline, and submits it → reviews skills to improve and requests a pathway → Expert approves → Employee finishes the first module and passes its assessment → finishes the second module and misses a prerequisite on its assessment → submits a certificate → Expert approves → Employee completes the extra learning and passes a new main assessment → opens Completed and History | The pathway is Completed. Skill and certificate proof are saved. The Baseline and earlier failed assessment stay in history. | [E2E spec](../../../../../frontend/system-tests/EVIDENCE-WF05-e2e.spec.ts), [historical video](../../evidence/TC-WF05/videos/TC-WF05-e2e.webm), [completion screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-E01-11-pathway-completed.png) |
| DS-05b — Correct rejected certificate evidence | Miss a required answer in the Skill Assessment → Employee submits certificate evidence → Expert rejects it with a reason → Employee submits a corrected link | The failed assessment gives no credit. The original rejection stays in history and the correction is pending review. | [System spec](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts), [certificate video](../../evidence/TC-WF05/videos/TC-WF05-certificate-submission-and-review.webm) |
| DS-05c — Finish extra learning and retake an assessment | Finish the main module and miss a prerequisite → open the added learning step → finish and pass that step → take a fresh main assessment → check completion and history | The target can change after the required work is complete. The earlier failed attempt remains visible. | [System spec](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts), [adaptive learning video](../../evidence/TC-WF05/videos/TC-WF05-adaptive-learning.webm) |

- [Review 2 Commitment](../../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md#65-workflow-wf-05)
- [Demo Scenarios in the Test Cases workbook](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx)
- [Current E2E recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-e2e-complete/TC-WF05-E2E01.webm) and [completed pathway in History](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-e2e-complete/TC-WF05-E2E01-history.png)
