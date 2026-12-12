# WF-05 — State Transition Test Cases (7)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

These tests check how saved work moves through its main stages.

**Total:** 7 cases — Passed 7 · Failed 0 · Pending 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-STT01](#tc-wf05-stt01--activate-a-baseline-and-replace-it-with-an-updated-rule) | Activate a Baseline and replace it with an updated rule | `TR-WF05-01` | State transition | Auto | Passed |
| [TC-WF05-STT02](#tc-wf05-stt02--finish-a-baseline-by-submission-or-when-time-runs-out) | Finish a Baseline by submission or when time runs out | `TR-WF05-02` | State transition | Auto | Passed |
| [TC-WF05-STT03](#tc-wf05-stt03--change-a-target-only-after-required-work-is-complete) | Change a target only after required work is complete | `TR-WF05-03` | State transition | Auto | Passed |
| [TC-WF05-STT04](#tc-wf05-stt04--retry-a-failed-pathway-request-and-record-the-experts-decision) | Retry a failed pathway request and record the Expert's decision | `TR-WF05-04` | State transition | Auto | Passed |
| [TC-WF05-STT05](#tc-wf05-stt05--complete-extra-learning-and-pass-a-fresh-assessment) | Complete extra learning and pass a fresh assessment | `TR-WF05-05` | State transition | Auto | Passed |
| [TC-WF05-STT06](#tc-wf05-stt06--reject-a-certificate-and-accept-a-corrected-submission-for-review) | Reject a certificate and accept a corrected submission for review | `TR-WF05-06` | State transition | Auto | Passed |
| [TC-WF05-STT07](#tc-wf05-stt07--approve-a-certificate-and-complete-the-matching-requirement) | Approve a certificate and complete the matching requirement | `TR-WF05-07` | State transition | Auto | Passed |

## 2. How to run

```powershell
cd backend
.\mvnw.cmd -Pwf05-ci -Dtest=Report5Wf05StateTransitionIntegrationTest test
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/README.md)

## 3. Test case details

### TC-WF05-STT01 — Activate a Baseline and replace it with an updated rule

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-01` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

The role has a question bank.

**Procedure**

1. Try to activate the incomplete draft.
2. Activate a complete draft and then a valid update.

**Test data**

Incomplete draft, then two valid versions

**Expected result**

Only valid versions become active. A paper already started keeps its rules.

---

### TC-WF05-STT02 — Finish a Baseline by submission or when time runs out

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-02` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

Two Employees have started a Baseline.

**Procedure**

1. Submit the first paper.
2. Let the second time out.
3. Try to change the expired paper.

**Test data**

One submitted paper and one expired paper

**Expected result**

Each paper has one saved result. A late answer cannot change it.

---

### TC-WF05-STT03 — Change a target only after required work is complete

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-03` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

The Employee has an active target.

**Procedure**

1. Try changing the target during each open stage.
2. Approve the certificate and verify that the target is still locked without assessment evidence.
3. Pass its Skill Assessment, complete the required work and change the target.

**Test data**

Open paper, pending pathway and completed work

**Expected result**

The change succeeds after completion. History and earlier proof remain.

---

### TC-WF05-STT04 — Retry a failed pathway request and record the Expert's decision

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-04` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

An initial request is ready to process.

**Procedure**

1. Wait for the failure and retry the request.
2. Try approval as the wrong Expert.
3. Review the successful request and the separate rejection.

**Test data**

One recoverable failure and a separate rejection

**Expected result**

The retry uses the same request. Only the assigned Expert can approve the current version.

---

### TC-WF05-STT05 — Complete extra learning and pass a fresh assessment

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-05` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

An Employee missed a prerequisite.

**Procedure**

1. Finish and pass the extra learning step.
2. Take and pass a new main assessment.

**Test data**

A failed prerequisite and a related learning module

**Expected result**

The pathway reaches Completed. The earlier failed result is still in history.

---

### TC-WF05-STT06 — Reject a certificate and accept a corrected submission for review

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-06` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

The Employee can submit a certificate.

**Procedure**

1. Try the invalid evidence.
2. Reject the first valid submission with a reason.
3. Submit a corrected link.

**Test data**

Invalid links, rejected submission and corrected link

**Expected result**

The correction is pending and the original rejection stays in history.

---

### TC-WF05-STT07 — Approve a certificate and complete the matching requirement

| Property | Value |
| :--- | :--- |
| Covers | `TR-WF05-07` |
| Type | State transition |
| Level | Integration |
| Technique | State transition |
| Auto / Manual | Auto |
| Test source | [Report5Wf05StateTransitionIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05StateTransitionIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

**Pre-conditions**

A certificate is waiting for review.

**Procedure**

1. Try review as an unassigned Expert.
2. Approve as the assigned Expert and repeat the same decision.
3. Verify that approval creates no knowledge evidence or assessment attempt and keeps the target locked.
4. Pass the certificate Skill Assessment and process its outcome; reopen the saved requirement.

**Test data**

Assigned and unassigned Experts

**Expected result**

Only one approval is saved. Approval enables Skill Assessment without awarding knowledge evidence. A qualifying assessment outcome creates one matching certificate proof and fulfills the requirement. Replaying the decision or outcome does not duplicate evidence; the original decision remains in history.

---
