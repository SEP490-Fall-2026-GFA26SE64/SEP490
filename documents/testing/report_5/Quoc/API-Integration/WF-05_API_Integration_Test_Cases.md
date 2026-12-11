# WF-05 — API Integration Test Cases (12)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx) (sheet *Test Cases*)
- **Results:** The workbook dates come from saved test reports.

Each feature has two checks for rejected input and missing permission.

**Total:** 12 cases — Passed 12 · Failed 0 · Pending 0

## 1. Test case list

| TC ID | Description | Covers | Type | Auto/Manual | Final result |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF05-IT01](#tc-wf05-it01--rejected-input-an-answer-belongs-to-a-different-question) | Rejected input: an answer belongs to a different question | `FR-WF05-01` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT02](#tc-wf05-it02--missing-permission-another-employee-opens-a-private-baseline) | Missing permission: another Employee opens a private Baseline | `FR-WF05-01` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT03](#tc-wf05-it03--rejected-input-the-chosen-level-belongs-to-a-different-role) | Rejected input: the chosen level belongs to a different role | `FR-WF05-02` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT04](#tc-wf05-it04--missing-permission-a-non-employee-tries-to-change-a-target) | Missing permission: a non-Employee tries to change a target | `FR-WF05-02` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT05](#tc-wf05-it05--rejected-input-an-expert-approves-an-earlier-pathway-version) | Rejected input: an Expert approves an earlier pathway version | `FR-WF05-03` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT06](#tc-wf05-it06--missing-permission-an-unassigned-expert-opens-a-pathway) | Missing permission: an unassigned Expert opens a pathway | `FR-WF05-03` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT07](#tc-wf05-it07--rejected-input-the-employee-skips-the-learning-for-the-chosen-module) | Rejected input: the Employee skips the learning for the chosen module | `FR-WF05-04` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT08](#tc-wf05-it08--missing-permission-another-employee-opens-a-private-pathway) | Missing permission: another Employee opens a private pathway | `FR-WF05-04` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT09](#tc-wf05-it09--rejected-input-a-skill-assessment-rule-asks-for-too-many-correct-answers) | Rejected input: a Skill Assessment rule asks for too many correct answers | `FR-WF05-05` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT10](#tc-wf05-it10--missing-permission-an-unassigned-user-updates-assessment-rules) | Missing permission: an unassigned user updates assessment rules | `FR-WF05-05` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT11](#tc-wf05-it11--rejected-input-riasec-answers-are-invalid-or-incomplete) | Rejected input: RIASEC answers are invalid or incomplete | `FR-WF05-06` | Feature: exception or permission | Auto | Passed |
| [TC-WF05-IT12](#tc-wf05-it12--missing-permission-another-user-tries-to-access-a-riasec-result) | Missing permission: another user tries to access a RIASEC result | `FR-WF05-06` | Feature: exception or permission | Auto | Passed |

## 2. How to run

```powershell
cd backend
.\mvnw.cmd -Pwf05-ci -Dtest=Report5Wf05ApiIntegrationTest test
```

[Run notes and evidence](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/README.md)

## 3. Test case details

### TC-WF05-IT01 — Rejected input: an answer belongs to a different question

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-01` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

The Employee has an open Baseline.

**Procedure**

1. Send the wrong choice.
2. Read the saved answers again.

**Test data**

An answer choice from another question

**Expected result**

The choice is rejected. Saved answers stay the same, and the answer key stays private.

---

### TC-WF05-IT02 — Missing permission: another Employee opens a private Baseline

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-01` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

One Employee owns the attempt.

**Procedure**

1. Try to view and answer the attempt as each Employee.

**Test data**

Another Employee in the same organization and one outside it

**Expected result**

Both Employees are denied. The original attempt stays the same.

---

### TC-WF05-IT03 — Rejected input: the chosen level belongs to a different role

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-02` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

Two roles are available.

**Procedure**

1. Submit the mismatched role and level.

**Test data**

Role A with a level from Role B

**Expected result**

The choice is rejected. The saved target stays the same.

---

### TC-WF05-IT04 — Missing permission: a non-Employee tries to change a target

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-02` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

An Employee has a saved target.

**Procedure**

1. Try changing the target as each user.

**Test data**

L&D Manager and signed-out user

**Expected result**

Both requests are denied. No selection is added or changed.

---

### TC-WF05-IT05 — Rejected input: an Expert approves an earlier pathway version

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-03` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

The Expert is assigned to the learner.

**Procedure**

1. Save a change.
2. Try to approve the earlier version.

**Test data**

A saved edit and an earlier version

**Expected result**

Approval is rejected. The latest saved version remains in review.

---

### TC-WF05-IT06 — Missing permission: an unassigned Expert opens a pathway

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-03` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

A pathway is waiting for review.

**Procedure**

1. Try to view and approve as each Expert.

**Test data**

Unassigned Expert and Expert from another organization

**Expected result**

Both are denied. The pathway and decisions stay private.

---

### TC-WF05-IT07 — Rejected input: the Employee skips the learning for the chosen module

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-04` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

Two modules cover the same skill.

**Procedure**

1. Try to start the assessment for Module B.

**Test data**

Module A complete, Module B unfinished

**Expected result**

The assessment cannot start until Module B has been completed.

---

### TC-WF05-IT08 — Missing permission: another Employee opens a private pathway

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-04` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

One Employee owns the pathway.

**Procedure**

1. Try to open the pathway as each Employee.

**Test data**

Another Employee in the same organization and one outside it

**Expected result**

Both are denied. The pathway and progress remain private.

---

### TC-WF05-IT09 — Rejected input: a Skill Assessment rule asks for too many correct answers

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-05` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

An assigned Expert has an active rule.

**Procedure**

1. Try to save and activate the rule.

**Test data**

3 questions, 4 correct required

**Expected result**

The rule is rejected. The active rule stays the same.

---

### TC-WF05-IT10 — Missing permission: an unassigned user updates assessment rules

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-05` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

A role has saved assessment rules.

**Procedure**

1. Try to update the rules as each user.

**Test data**

Employee and unassigned Expert

**Expected result**

Both requests are denied. No rule or draft changes.

---

### TC-WF05-IT11 — Rejected input: RIASEC answers are invalid or incomplete

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-06` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

The Employee has a saved RIASEC draft.

**Procedure**

1. Try saving each invalid answer.
2. Try submitting the incomplete draft.

**Test data**

Answer 5, answer 2.5, 59 answers

**Expected result**

Each request is rejected. No result is created.

---

### TC-WF05-IT12 — Missing permission: another user tries to access a RIASEC result

| Property | Value |
| :--- | :--- |
| Covers | `FR-WF05-06` |
| Type | Feature: exception or permission |
| Level | Integration |
| Technique | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [Report5Wf05ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05ApiIntegrationTest.java) |
| Final result | Passed (2026-12-11, Trần An Quốc) |
| Results | [Test report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |

**Pre-conditions**

One Employee owns the RIASEC result.

**Procedure**

1. Try viewing or changing RIASEC data with each account.

**Test data**

Signed-out user, L&D Manager and another Employee

**Expected result**

Private data stays hidden and the owner's result stays the same.

---
