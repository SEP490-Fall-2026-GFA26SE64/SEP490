# Adaptive Learning – Test Cases

| Item | Value |
| --- | --- |
| Feature | Adaptive Learning |
| Test requirement | Check module progress, shared assessment limits, prerequisite learning and fresh retakes while preserving completed work and achievements. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F10` – `TC-WF05-F12` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-12` – `UT-WF05-14` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F10 | Keep module progress separate and share test limits | 1. Open the feature using an account with the permissions listed below.<br>2. Complete and assess one module, then compare another module for the same Skill and level.<br>3. Check shared attempts and waiting time. Reopen started content after an update.<br>4. Reopen the affected page and compare the saved result and history. | Each module keeps its own progress and assessment result. Finishing content alone does not award a Skill. Attempt limits and waiting time are shared. Started content keeps its original version. | An approved pathway has two modules for the same Skill, level and version, with active assessment settings. |
| TC-WF05-F11 | Complete missing prerequisite Skills before retaking | 1. Open the feature using an account with the permissions listed below.<br>2. Pass the main Skill but fail a prerequisite Skill with some correct answers.<br>3. Complete the assigned prerequisite requirement, then pass a new main assessment.<br>4. Reopen the affected page and compare the saved result and history. | The missing prerequisite Skill is added to the pathway. Retake stays blocked until it is completed, even when waiting time is zero. A new passing assessment is required. Old results and completed learning remain. | An approved module has a prerequisite requirement that Employee has not achieved. Retake attempts are available. |
| TC-WF05-F12 | Handle all-wrong prerequisite answers and keep achievements | 1. Open the feature using an account with the permissions listed below.<br>2. Pass the main Skill but answer every prerequisite question incorrectly.<br>3. Repeat with an existing valid achievement and compare the results and history.<br>4. Reopen the affected page and compare the saved result and history. | The all-wrong rule is always enabled. The new attempt requires prerequisite learning or review and a full retake. Existing valid achievements and earlier results are not removed. | Active assessment settings and separate cases with and without an existing prerequisite achievement are available. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F10 | `UT-WF05-12`, `UT-WF05-13` |
| TC-WF05-F11 | `UT-WF05-14` |
| TC-WF05-F12 | `UT-WF05-14` |

| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S05 | NEEDS_SUPPLEMENTATION → FULFILLED; fresh main assessment still required | `UT-WF05-14` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-12](#ut-wf05-12--save-lesson-progress) | Save lesson progress | Verify a lesson can be completed only after its reading or viewing requirement is met. | The lesson belongs to the current learning version. | `LearningContentService` | `progress()` | 3 | 1 | 2 | 0 |
| [UT-WF05-13](#ut-wf05-13--record-completed-module-learning) | Record completed module learning | Verify module completion is recorded only when every lesson is completed. | The module teaches one Skill. | `SkillLearningService` | `recordCompletion()` | 3 | 3 | 0 | 0 |
| [UT-WF05-14](#ut-wf05-14--update-prerequisite-learning) | Update prerequisite learning | Verify prerequisite learning is added once and fulfilled only with matching achievement evidence. | An assessment identified a failed prerequisite Skill. | `RequirementPathwayRecalculationService / RequirementPathwayPlanningService` | `supplement(), refresh()` | 6 | 5 | 1 | 0 |
| **Total** | | | | | | **12** | 9 | 3 | 0 |

### 2.3 Unit Test Specifications

#### UT-WF05-12 – Save lesson progress

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-12 |
| Function Name | Save lesson progress |
| Class Name | `LearningContentService` |
| Method Signature | `Progress progress( String id, String lessonId, double position, Double segmentStart, Double segmentEnd, boolean reachedEnd, boolean complete, int expectedRevision)` |
| Test Class | `LearningContentServiceUnitTest` |
| Test Requirement | Verify a lesson can be completed only after its reading or viewing requirement is met. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 86 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The lesson belongs to the current learning version. | O | O |  |
|  |  | A newer learning version exists. |  |  | O |
|  |  | The text lesson has reached its end. | O |  |  |
|  |  | The text lesson has not reached its end. |  | O |  |
|  | **complete** | true | O | O | O |
|  | **expectedRevision** | Current revision | O | O |  |
|  |  | Old revision |  |  | O |
| **Confirm** | **Return** | Saved completed lesson | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – Meet the lesson requirements before marking it completed |  | O |  |
|  |  | Failure – Learning version changed. Reload the lesson. |  |  | O |
|  | **Log Message** | Meet the lesson requirements before marking it completed |  | O |  |
|  |  | Learning version changed. Reload the lesson. |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [LearningContentService](../../../../backend/src/main/java/com/adaptlearngraph/services/LearningContentService.java#L84).

#### UT-WF05-13 – Record completed module learning

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-13 |
| Function Name | Record completed module learning |
| Class Name | `SkillLearningService` |
| Method Signature | `void recordCompletion(Actor a,String module,Revision revision,LearningContentPort learning)` |
| Test Class | `SkillLearningServiceUnitTest` |
| Test Requirement | Verify module completion is recorded only when every lesson is completed. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 15 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 3 | 0 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The module teaches one Skill. | O | O | O |
|  |  | All lessons are completed. | O |  |  |
|  |  | One lesson is unfinished. |  | O |  |
|  |  | The module has no lessons. |  |  | O |
|  | **module** | Valid module ID | O | O | O |
| **Confirm** | **Return** | void; record one module completion | O |  |  |
|  |  | void; no module completion |  | O | O |
|  | **Exception** | None | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [SkillLearningService](../../../../backend/src/main/java/com/adaptlearngraph/services/SkillLearningService.java#L120).

#### UT-WF05-14 – Update prerequisite learning

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-14 |
| Function Name | Update prerequisite learning |
| Class Name | `RequirementPathwayRecalculationService / RequirementPathwayPlanningService` |
| Method Signature | `Plan supplement(UUID request,Plan original,Step parent,UUID attemptId,List<FailedPrerequisite> failed); Plan refresh(RequirementPathwayJpaRepository.Row row,Plan plan)` |
| Test Class | `RequirementPathwayPlanningServiceTest` |
| Test Requirement | Verify prerequisite learning is added once and fulfilled only with matching achievement evidence. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 95 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 5 | 1 | 0 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | An assessment identified a failed prerequisite Skill. | O | O | O |  |  |  |
|  |  | No matching requirement exists yet. | O |  |  |  |  |  |
|  |  | The matching requirement and dependency already exist. |  | O |  |  |  |  |
|  |  | The same Skill and level already exist with a different Skill version. |  |  | O |  |  |  |
|  |  | Prerequisite learning is NEEDS_SUPPLEMENTATION; compatible achievement evidence is now available. |  |  |  | O |  |  |
|  |  | Prerequisite learning is FULFILLED; no new passing main assessment exists. |  |  |  |  | O |  |
|  |  | Prerequisite learning is FULFILLED; a fresh passing main assessment produced compatible achievement evidence. |  |  |  |  |  | O |
|  | **failed** | One failed prerequisite | O | O | O |  |  |  |
|  | **method** | supplement | O | O | O |  |  |  |
|  |  | refresh |  |  |  | O | O | O |
|  | **plan** | Current pathway |  |  |  | O | O | O |
| **Confirm** | **Return** | Plan with the prerequisite requirement and dependency | O |  |  |  |  |  |
|  |  | Plan reuses the requirement; no duplicate dependency |  | O |  |  |  |  |
|  |  | Prerequisite becomes FULFILLED; previous learning remains saved |  |  |  | O |  |  |
|  |  | Prerequisite stays FULFILLED; main requirement stays unfinished |  |  |  |  | O |  |
|  |  | Main requirement becomes FULFILLED; earlier assessment and learning records remain |  |  |  |  |  | O |
|  | **Exception** | None | O | O |  | O | O | O |
|  |  | Failure – SUPPLEMENT_SCOPE_CONFLICT |  |  | O |  |  |  |
|  | **Log Message** | SUPPLEMENT_SCOPE_CONFLICT |  |  | O |  |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | N | N | N |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |

Source: [RequirementPathwayRecalculationService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayRecalculationService.java#L60).
Additional method: [RequirementPathwayPlanningService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayPlanningService.java#L16).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.
