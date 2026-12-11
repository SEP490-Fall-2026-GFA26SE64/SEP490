# WF-05 — Unit Test Cases (18)

- **Member:** Trần An Quốc
- **Workflow:** `WF-05` — Assessment and Adaptive Learning Pathway
- **Source:** [SEP490_Report5_Unit_Test_WF05_Quoc.xlsx](../SEP490_Report5_Unit_Test_WF05_Quoc.xlsx) and [SEP490_Report5_Test_Cases_WF05_Quoc.xlsx](../SEP490_Report5_Test_Cases_WF05_Quoc.xlsx)
- **How to read the matrix:** Each UTCID is one test. **O** marks the setup, input or expected result used by that test.
- **Results:** P is a verified pass. N, B and A mark normal, boundary and abnormal cases.

## Summary

| Function | Function name | Covers | Passed | Failed | Untested | N / A / B | Total |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| [FR-WF05-01](#fr-wf05-01--validate) | `validate()` | `FR-WF05-01` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF05-02](#fr-wf05-02--choose--pathwayduration) | `choose() / pathwayDuration()` | `FR-WF05-02` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF05-03](#fr-wf05-03--step--readyforinitialapproval) | `step() / readyForInitialApproval()` | `FR-WF05-03` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF05-04](#fr-wf05-04--decide--targetreleased) | `decide() / targetReleased()` | `FR-WF05-04` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF05-05](#fr-wf05-05--select--score) | `select() / score()` | `FR-WF05-05` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF05-06](#fr-wf05-06--score--validategrounded) | `score() / validateGrounded()` | `FR-WF05-06` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| **Total** | | | **18** | **0** | **0** | 6 / 6 / 6 | **18** |

## How to run

```powershell
cd backend
.\mvnw.cmd -Pwf05-ci -Dtest=Report5Wf05UnitTest test
```

---

## FR-WF05-01 — validate()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-01 | **Function Name** | `validate()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-01; Baseline assessment | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Validate question counts, time and passing rules for each Baseline skill. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | Two distinct Foundation groups in a trusted Role scope | O | O | O |
|  | Available questions for Skill A |  |  |  |  |
|  |  | 5 | O | O | O |
|  | Available questions for Skill B |  |  |  |  |
|  |  | 5 | O |  | O |
|  |  | 3 |  | O |  |
|  | Setup step reached |  |  |  |  |
|  |  | 3 | O | O | O |
|  | Questions per skill |  |  |  |  |
|  |  | 3 | O | O | O |
|  |  | 4 |  | O |  |
|  | Correct answers needed |  |  |  |  |
|  |  | 2 | O | O |  |
|  |  | 4 |  |  | O |
|  | Seconds per question |  |  |  |  |
|  |  | 60 | O | O | O |
|  | Seconds before a retake |  |  |  |  |
|  |  | 60 | O | O | O |
|  | Maximum attempts |  |  |  |  |
|  |  | 3 | O | O | O |
| Confirm | Return |  |  |  |  |
|  |  | Policy.groups: A and B, 3 questions / 2 correct, no mandatory or veto | O |  |  |
|  |  | Policy.durationSeconds(6) = 360; wait=60; max=3 | O |  |  |
|  |  | Policy: totalCount=3 for both groups |  | O |  |
|  | Exception |  |  |  |  |
|  |  | AssessmentPolicyService.Failure (422) |  | O | O |
|  | Log / message |  |  |  |  |
|  |  | "QUESTION_COUNT_OUT_OF_RANGE" (totalCount=4) |  | O |  |
|  |  | "INVALID_CORRECT_COUNT" |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT01 | TC-WF05-UT02 | TC-WF05-UT03 |

---

## FR-WF05-02 — choose() / pathwayDuration()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-02 | **Function Name** | `choose() / pathwayDuration()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-02; Choose or change Role | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Use the published role and level, set the time allowed and block changes during an assessment. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | Trusted Employee, published Role and current selection | O |  | O |
|  | Chosen role |  |  |  |  |
|  |  | role-b | O |  | O |
|  |  | role-a (alternate Level) |  |  | O |
|  | Chosen level |  |  |  |  |
|  |  | level-role-b | O |  | O |
|  |  | other |  |  | O |
|  | Current selection |  |  |  |  |
|  |  | Current selection ID | O |  | O |
|  | Request label |  |  |  |  |
|  |  | new-target | O |  |  |
|  |  | role-change |  |  | O |
|  |  | level-change |  |  | O |
|  | Assessment in progress |  |  |  |  |
|  |  | false | O |  |  |
|  |  | true |  |  | O |
|  | target duration (months) |  |  |  |  |
|  |  | 7 |  | O |  |
|  |  | 6 |  | O |  |
|  | assigned duration (months) |  |  |  |  |
|  |  | 6 |  | O |  |
| Confirm | Return |  |  |  |  |
|  |  | Selection {role=role-b, level=level-role-b} | O |  |  |
|  |  | 1 month when target=7 |  | O |  |
|  | Exception |  |  |  |  |
|  |  | RoleBaselineFlow.Failure (409) |  | O | O |
|  | Log / message |  |  |  |  |
|  |  | "TARGET_DURATION_NOT_HIGHER" (target=6) |  | O |  |
|  |  | "ASSESSMENT_IN_PROGRESS" |  |  | O |
|  | State change |  |  |  |  |
|  |  | Store.select called with trusted actor and exact hash | O |  |  |
|  |  | No select; original current selection retained |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT04 | TC-WF05-UT05 | TC-WF05-UT06 |

---

## FR-WF05-03 — step() / readyForInitialApproval()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-03 | **Function Name** | `step() / readyForInitialApproval()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-03; Generate and approve pathway | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Keep eligible module or certificate choices. Ask the Expert to review missing choices. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | No official proof for the requirement | O | O | O |
|  | Learning option type |  |  |  |  |
|  |  | MODULE_ONLY | O | O | O |
|  |  | CERTIFICATE_ONLY | O |  |  |
|  | Step type |  |  |  |  |
|  |  | REQUIRED | O | O | O |
|  | Eligible module choices |  |  |  |  |
|  |  | {A1, A2} | O |  |  |
|  |  | {A1} |  | O | O |
|  |  | {} |  | O |  |
|  | certificate |  |  |  |  |
|  |  | C1 | O |  | O |
|  |  | null (module generation) | O | O |  |
| Confirm | Return |  |  |  |  |
|  |  | Step {modules={A1,A2}, certificate=null, fulfilledEvidenceId=null} | O |  |  |
|  |  | Step {options={}, certificate=C1, state=NEEDS_SUPPLEMENTATION} | O |  |  |
|  |  | true with A1 |  | O |  |
|  |  | false without options, same Step ID, NEEDS_EXPERT_ACTION |  | O |  |
|  | Exception |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |
|  | Log / message |  |  |  |  |
|  |  | "Module and certificate alternatives are exclusive" |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT07 | TC-WF05-UT08 | TC-WF05-UT09 |

---

## FR-WF05-04 — decide() / targetReleased()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-04 | **Function Name** | `decide() / targetReleased()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-04; Learn, recalculate and complete | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Add extra learning, preserve earlier proof and allow a target change after required work. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | MAIN and PREREQUISITE groups for Skill assessment | O |  | O |
|  | Correct main questions |  |  |  |  |
|  |  | 2 | O |  | O |
|  | Correct prerequisite questions |  |  |  |  |
|  |  | 1 | O |  |  |
|  |  | 0 |  |  | O |
|  | Block when all prerequisite answers are wrong |  |  |  |  |
|  |  | false | O |  |  |
|  |  | true |  |  | O |
|  | Earlier approved skill proof |  |  |  |  |
|  |  | {} | O |  |  |
|  |  | {B} |  |  | O |
|  | required step state |  |  |  |  |
|  |  | NEEDS_SUPPLEMENTATION |  | O |  |
|  |  | FULFILLED with exact evidence |  | O |  |
|  | parallel step state |  |  |  |  |
|  |  | NEEDS_SUPPLEMENTATION |  | O |  |
| Confirm | Return |  |  |  |  |
|  |  | Decision {state=WAITING_SUPPLEMENT, supplements={B}} | O |  |  |
|  |  | Plan {steps={A,B}, dependency with source attempt and group} | O |  |  |
|  |  | false while REQUIRED unresolved | O | O |  |
|  |  | true when REQUIRED fulfilled |  | O |  |
|  |  | Decision {state=VETO_RETAKE_REQUIRED, reviews={B}, supplements={}} |  |  | O |
|  | State change |  |  |  |  |
|  |  | Original official set and failed frozen result retained |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT10 | TC-WF05-UT11 | TC-WF05-UT12 |

---

## FR-WF05-05 — select() / score()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-05 | **Function Name** | `select() / score()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-05; Configure Skill provision and assessment | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Choose questions and check that required answers are correct before awarding a pass. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | Candidates match exact Skill and knowledge versions | O | O | O |
|  | Number of questions |  |  |  |  |
|  |  | 3 | O | O | O |
|  | Correct answers needed |  |  |  |  |
|  |  | 2 | O | O | O |
|  | Required questions |  |  |  |  |
|  |  | 1 | O | O | O |
|  | mandatory candidates |  |  |  |  |
|  |  | 2 | O |  |  |
|  |  | 1 |  | O | O |
|  |  | 0 |  | O |  |
|  | ordinary candidates |  |  |  |  |
|  |  | 3 | O | O |  |
|  |  | 2 |  | O | O |
|  |  | 1 |  | O |  |
|  | mandatory answer |  |  |  |  |
|  |  | incorrect |  |  | O |
|  | ordinary answers |  |  |  |  |
|  |  | both correct |  |  | O |
| Confirm | Return |  |  |  |  |
|  |  | Group {3 unique candidates, 1 mandatory} | O |  |  |
|  |  | Group {all 3 exact candidates} |  | O |  |
|  |  | GroupResult {correctCount=2, mandatorySatisfied=false, passed=false} |  |  | O |
|  | Exception |  |  |  |  |
|  |  | IllegalArgumentException |  | O |  |
|  | Log / message |  |  |  |  |
|  |  | "Insufficient mandatory bank" |  | O |  |
|  |  | "Insufficient ordinary bank" |  | O |  |
|  |  | MANDATORY_NOT_SATISFIED |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT13 | TC-WF05-UT14 | TC-WF05-UT15 |

---

## FR-WF05-06 — score() / validateGrounded()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF05-06 | **Function Name** | `score() / validateGrounded()` |
| **Created By** | Trần An Quốc | **Executed By** | Trần An Quốc |
| **Covers** | FR-WF05-06; RIASEC and Local AI | **Test file** | [Report5Wf05UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/Report5Wf05UnitTest.java) |
| **Test requirement** | Score all six interests and accept AI suggestions only for jobs in the list. | **Result** | [JUnit report](../../evidence/TC-WF05/runs/2026-12-11-architecture-boundaries/TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| Condition | Precondition |  |  |  |  |
|  |  | 60 inventory IDs R01–C10 with all six sections | O | O |  |
|  |  | AI response is otherwise structurally valid |  |  | O |
|  | answers, each value |  |  |  |  |
|  |  | 2 | O |  |  |
|  |  | 0 |  | O |  |
|  |  | 4 |  | O |  |
|  | catalog positions |  |  |  |  |
|  |  | {JOB-1} |  |  | O |
|  | Suggested job |  |  |  |  |
|  |  | unknown |  |  | O |
| Confirm | Return |  |  |  |  |
|  |  | Scores {R=20,I=20,A=20,S=20,E=20,C=20} | O |  |  |
|  |  | All six Scores=0 |  | O |  |
|  |  | All six Scores=40 |  | O |  |
|  | Exception |  |  |  |  |
|  |  | IllegalArgumentException |  |  | O |
|  | Log / message |  |  |  |  |
|  |  | "AI_INVALID_POSITION" |  |  | O |
|  | State change |  |  |  |  |
|  |  | No replacement recommendation produced |  |  | O |
| Result | Type (N: Normal, A: Abnormal, B: Boundary) |  | N | B | A |
|  | Passed/Failed |  | P | P | P |
|  | Executed Date |  | 2026-12-11 | 2026-12-11 | 2026-12-11 |
|  | Defect ID |  |  |  |  |
|  | TC ID (if counted) |  | TC-WF05-UT16 | TC-WF05-UT17 | TC-WF05-UT18 |
