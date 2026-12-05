# WF-05 — System Test Cases (12)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

Each feature has a main flow and an alternative flow checked in the browser.

**Total:** 12 cases — Passed 12 · Failed 0 · Pending 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-ST01](#tc-wf05-st01--main-flow-an-employee-resumes-and-submits-a-saved-baseline) | Main flow: An Employee resumes and submits a saved Baseline | `FR-WF05-01` | Feature: main path | Auto | Passed |
| [TC-WF05-ST02](#tc-wf05-st02--alternative-flow-a-baseline-ends-when-time-runs-out) | Alternative flow: A Baseline ends when time runs out | `FR-WF05-01` | Feature: alternative flow | Auto | Passed |
| [TC-WF05-ST03](#tc-wf05-st03--main-flow-an-employee-changes-to-a-published-role-and-level) | Main flow: An Employee changes to a published role and level | `FR-WF05-02` | Feature: main path | Auto | Passed |
| [TC-WF05-ST04](#tc-wf05-st04--alternative-flow-an-employee-cannot-change-a-locked-target) | Alternative flow: An Employee cannot change a locked target | `FR-WF05-02` | Feature: alternative flow | Auto | Passed |
| [TC-WF05-ST05](#tc-wf05-st05--main-flow-the-assigned-expert-approves-a-saved-pathway) | Main flow: The assigned Expert approves a saved pathway | `FR-WF05-03` | Feature: main path | Auto | Passed |
| [TC-WF05-ST06](#tc-wf05-st06--alternative-flow-a-failed-request-can-be-retried-and-a-rejected-pathway-keeps-its-history) | Alternative flow: A failed request can be retried and a rejected pathway keeps its history | `FR-WF05-03` | Feature: alternative flow | Auto | Passed |
| [TC-WF05-ST07](#tc-wf05-st07--main-flow-an-employee-completes-extra-learning-after-missing-a-prerequisite) | Main flow: An Employee completes extra learning after missing a prerequisite | `FR-WF05-04` | Feature: main path | Auto | Passed |
| [TC-WF05-ST08](#tc-wf05-st08--alternative-flow-two-module-choices-keep-separate-learning-progress) | Alternative flow: Two module choices keep separate learning progress | `FR-WF05-04` | Feature: alternative flow | Auto | Passed |
| [TC-WF05-ST09](#tc-wf05-st09--main-flow-skill-assessment-and-certificate-approval-complete-requirements) | Main flow: Skill Assessment and certificate approval complete requirements | `FR-WF05-05` | Feature: main path | Auto | Passed |
| [TC-WF05-ST10](#tc-wf05-st10--alternative-flow-an-employee-corrects-rejected-certificate-evidence) | Alternative flow: An Employee corrects rejected certificate evidence | `FR-WF05-05` | Feature: alternative flow | Auto | Passed |
| [TC-WF05-ST11](#tc-wf05-st11--main-flow-an-employee-saves-riasec-results-and-sees-job-suggestions) | Main flow: An Employee saves RIASEC results and sees job suggestions | `FR-WF05-06` | Feature: main path | Auto | Passed |
| [TC-WF05-ST12](#tc-wf05-st12--alternative-flow-an-employee-resumes-a-riasec-draft-and-recovers-a-result) | Alternative flow: An Employee resumes a RIASEC draft and recovers a result | `FR-WF05-06` | Feature: alternative flow | Auto | Passed |

## 2. How to run

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
npx playwright test --config=playwright.report5-wf05.config.ts system-tests/EVIDENCE-WF05-system-tests.spec.ts
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-05-revision-2/README.md)

## 3. Test case details

### TC-WF05-ST01 — Main flow: An Employee resumes and submits a saved Baseline

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-01` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-full/TC-WF05-ST01.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST01-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-baseline-assessment.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F02-resumed.png) |

**Pre-conditions**

An L&D Manager and an Employee can access a published role.

**Procedure**

1. Set up and activate the Baseline.
2. Choose the role and start the assessment.
3. Answer a question, leave and reopen the assessment.
4. Submit and open the result and history.

**Test data**

3 questions per group, 2 correct, 60 seconds per question

**Expected result**

The same questions, answer and deadline return. The result appears once in history.

---

### TC-WF05-ST02 — Alternative flow: A Baseline ends when time runs out

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-01` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-middle/TC-WF05-ST02.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST02-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-baseline-assessment.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-S02-deadline.png) |

**Pre-conditions**

A valid Baseline is active.

**Procedure**

1. Try saving the invalid count.
2. Start the short Baseline and wait for it to end.
3. Try to answer after time runs out.

**Test data**

An invalid question count and a short deadline

**Expected result**

The valid rule remains active. The saved result does not change after the deadline.

---

### TC-WF05-ST03 — Main flow: An Employee changes to a published role and level

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-02` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-full/TC-WF05-ST03.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST03-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-role-selection.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F06-nonempty-evidence-preserved.png) |

**Pre-conditions**

An Employee has completed required work and has earlier proof.

**Procedure**

1. Open role selection.
2. Choose the new role and level.
3. Reload and open earlier proof.

**Test data**

Two published target choices

**Expected result**

The new target stays selected and earlier proof remains available.

---

### TC-WF05-ST04 — Alternative flow: An Employee cannot change a locked target

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-02` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-full/TC-WF05-ST04.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST04-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-role-selection.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F05-target-locked.png) |

**Pre-conditions**

An Employee has chosen a role and level.

**Procedure**

1. Try to change the target during the Baseline.
2. Submit and request the pathway.
3. Try to change the target again.

**Test data**

An open Baseline and a pending pathway

**Expected result**

Both changes are blocked. The original target and request remain.

---

### TC-WF05-ST05 — Main flow: The assigned Expert approves a saved pathway

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-03` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-scenarios-fresh/TC-WF05-ST05.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST05-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-pathway-generation-and-review.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F08-approved.png) |

**Pre-conditions**

An Employee has Baseline gaps and an assigned Expert.

**Procedure**

1. Send the pathway request.
2. Open it as the Expert and remove one unused choice.
3. Check and approve the saved pathway.
4. Open the pathway as the Employee.

**Test data**

A requirement with two eligible modules

**Expected result**

The Employee sees the approved pathway and the saved module choices.

---

### TC-WF05-ST06 — Alternative flow: A failed request can be retried and a rejected pathway keeps its history

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-03` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-retry-exhausted/TC-WF05-ST06.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST06-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-pathway-generation-and-review.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-S04-03-retry-succeeded.png) |

**Pre-conditions**

Two Employees have separate pathway requests.

**Procedure**

1. Open the failed request and choose Retry.
2. Reload and check the same request.
3. Reject the other request as the Expert.
4. Reopen the rejected request as the Employee.

**Test data**

One failed request and one request waiting for review

**Expected result**

The failed request recovers under the same ID. The rejected request stays in history.

---

### TC-WF05-ST07 — Main flow: An Employee completes extra learning after missing a prerequisite

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-04` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-scenarios-fresh/TC-WF05-ST07.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST07-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-adaptive-learning.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F11-fresh-pass.png) |

**Pre-conditions**

An approved pathway includes a module with a prerequisite.

**Procedure**

1. Finish the main module and take its assessment.
2. Open and complete the added learning step.
3. Take a fresh main assessment and reload.

**Test data**

Main questions passed, prerequisite missed

**Expected result**

The pathway reaches Completed and keeps the first result.

---

### TC-WF05-ST08 — Alternative flow: Two module choices keep separate learning progress

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-04` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-veto-fresh/TC-WF05-ST08.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST08-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-adaptive-learning.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F10-old-content-after-update.png) |

**Pre-conditions**

An approved pathway includes a skill with two module choices.

**Procedure**

1. Pass the separate skill to earn proof.
2. Finish one module choice and miss its prerequisite on the assessment.
3. Compare learning progress and retry limits for both choices.
4. Reopen the pathway and check earlier proof.

**Test data**

Two choices for one skill and a separate skill that can be passed

**Expected result**

The two modules keep separate progress, share the retry limit and retain earlier proof.

---

### TC-WF05-ST09 — Main flow: Skill Assessment and certificate approval complete requirements

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-05` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-qualification-verified/TC-WF05-ST09.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST09-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-certificate-submission-and-review.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-S07-approved-fulfilled.png) |

**Pre-conditions**

An Expert can set up rules and review the certificate.

**Procedure**

1. Activate the Skill Assessment rule.
2. Finish the module and pass the assessment.
3. Submit a certificate as Employee and approve it as Expert.

**Test data**

One module and one certificate requirement

**Expected result**

The pathway shows credit for the skill and the approved certificate.

---

### TC-WF05-ST10 — Alternative flow: An Employee corrects rejected certificate evidence

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-05` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-certificate-review/TC-WF05-ST10.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST10-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-certificate-submission-and-review.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-S06-rejected.png) |

**Pre-conditions**

The pathway includes a required question and certificate submission.

**Procedure**

1. Take the assessment and miss the required question.
2. Submit certificate evidence and reject it with a reason.
3. Submit a corrected link.

**Test data**

One missed required question and a corrected certificate link

**Expected result**

The failed skill attempt gives no credit. The original rejection remains and the correction is pending.

---

### TC-WF05-ST11 — Main flow: An Employee saves RIASEC results and sees job suggestions

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-06` |
| Type | Feature: main path |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-middle/TC-WF05-ST11.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST11-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-riasec.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F18-real-ai-suggestions.png) |

**Pre-conditions**

The Employee has access to RIASEC and the local AI is available.

**Procedure**

1. Answer one question and reopen the draft.
2. Finish and submit all 60 answers.
3. Wait for job suggestions and reopen history.

**Test data**

60 answers with a score of 2

**Expected result**

The six scores are 20. Suggestions match available jobs and the target role stays the same.

---

### TC-WF05-ST12 — Alternative flow: An Employee resumes a RIASEC draft and recovers a result

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-06` |
| Type | Feature: alternative flow |
| Level | System |
| Technique | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF05-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF05-system-tests.spec.ts) |
| Final result | Passed (2026-12-05, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-05-revision-2/playwright-revision-2-z-final-complete.json) |
| Current evidence | [Open test recording](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-full/TC-WF05-ST12.webm) · [Open test screenshot](../../evidence/TC-WF05/runs/2026-12-05-revision-2/revision-2-z-final-complete/TC-WF05-ST12-verified.png) |
| Historical demo | [Open recording](../../evidence/TC-WF05/videos/TC-WF05-riasec.webm) · [Open screenshot](../../evidence/TC-WF05/screenshots/TC-WF05-F17-history-recovered.png) |

**Pre-conditions**

A separate Employee has an AI suggestion failure.

**Procedure**

1. Open a saved draft from a second tab.
2. Try to update it from the first tab.
3. Deactivate and recover the result.
4. Check that another Employee cannot access it.
5. Retry suggestions for the recovered current result.

**Test data**

Two browser tabs and an existing failed suggestion

**Expected result**

The old tab cannot overwrite the draft. Recovery and retry keep the same scores private.

---
