# Baseline Assessment – Test Cases

| Item | Value |
| --- | --- |
| Feature | Baseline Assessment |
| Test requirement | Verify that L&D can configure Baseline and Employees can resume or finish a frozen assessment without losing saved answers or changing official Skill achievements. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F01` – `TC-WF05-F03` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-01` – `UT-WF05-04` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F01 | Verify that L&D can configure and activate Baseline settings for a Role, and invalid settings are rejected. | 1. Sign in as L&D and open **Baseline assessments** (`/ld-manager/baseline-assessments`).<br>2. Find a Published Role with all required question groups available and open its configuration.<br>3. Configure each required Skill/knowledge-level group with **3 questions** and **2 required correct answers**.<br>4. Set **60 seconds per question**, **60 seconds retake waiting time**, and **3 maximum attempts**.<br>5. Save and activate the configuration, then reopen it to compare the saved values and the Levels covered by the Role.<br>6. In a new draft, try a question count of **0**, a pass mark of **0**, and a pass mark of **4** for a 3-question group. Try saving or activating each invalid draft.<br>7. Restore valid values and activate the corrected draft.<br>8. As an eligible Employee with a selected Role and Level, start a new Baseline and compare its question counts and timer with the active settings. | - Valid settings are saved and activated for the Role's Levels.<br>- Invalid counts and pass marks are rejected with validation feedback; the previous active version remains available.<br>- The new assessment uses the active group counts and pass marks.<br>- Its initial duration is the number of selected questions multiplied by 60 seconds.<br>- Changes to settings apply to new assessments. | - Application is running and the English UI is selected.<br>- L&D has permission to configure Baseline in the organization.<br>- The Role is Published and its required Skill/knowledge-level groups each have at least 3 eligible approved questions.<br>- An Employee in the same organization has selected an eligible Role and Level and has an available attempt. |
| TC-WF05-F02 | Verify that an Employee can leave and resume an unfinished Baseline with the same questions, saved answers and deadline, while another Employee cannot access it. | 1. Sign in as Employee A, open **Roles** (`/employee/upskilling?tab=roles`), select an eligible Role and Level, and start Baseline.<br>2. Record the attempt URL, question count, question order and remaining time.<br>3. Select answers for two questions and move to the next question after each choice. Wait until the saved choices are acknowledged.<br>4. Leave the assessment page.<br>5. As L&D, activate a new configuration for the same Role with a different time per question or question count.<br>6. Before the original deadline, sign in again as Employee A and reopen the recorded attempt URL.<br>7. Compare its questions, saved choices and remaining time with the original attempt.<br>8. In a separate session signed in as Employee B, open Employee A's attempt URL. | - Employee A resumes the same attempt with the same questions, order and acknowledged saved answers.<br>- The original deadline is retained and time spent away is deducted; the timer does not restart.<br>- L&D's new configuration does not replace the started paper or its deadline.<br>- Employee B receives no access to Employee A's questions, answers or result. | - Application is running and the English UI is selected.<br>- Employee A owns an IN_PROGRESS Baseline with enough time to leave and return.<br>- L&D can activate a replacement configuration for the same Role.<br>- Employee B is a different Employee account without ownership of A's attempt.<br>- Only choices acknowledged as saved are used for the comparison. |
| TC-WF05-F03 | Verify that submitting Baseline or reaching its deadline finalizes the assessment once and retains results without awarding or removing official Skill achievements. | 1. Record Employee A's existing official Skill achievements before taking Baseline.<br>2. Start an eligible Baseline, answer some questions and wait for the choices to be saved.<br>3. Submit the assessment and confirm submission. Record the completed result and per-Skill gaps.<br>4. Refresh and reopen the completed attempt; repeat the submission request with the same idempotency key and payload using the browser's request replay facility.<br>5. With a separate eligible attempt or Employee, save some answers, leave at least one question unanswered, and let the original deadline expire.<br>6. Reopen the expired attempt and inspect its result.<br>7. Replay a previously captured answer request for that expired attempt after the deadline, then reopen the result.<br>8. Compare both results and the official Skill achievements with the records from step 1. | - Manual submission finalizes once with reason SUBMITTED; an attempt that reaches its deadline finalizes with reason DEADLINE.<br>- Results use accepted saved answers; unanswered questions contribute no correct answer.<br>- Refreshing, reopening or replaying requests does not create duplicate results or change the completed result.<br>- Late answers cannot alter the expired result.<br>- Baseline records Skill gaps without awarding new official achievements or removing existing achievements. | - Application is running and the English UI is selected.<br>- Eligible Employees and attempts are available for separate submission and timeout scenarios; retake limits and waiting periods are satisfied.<br>- Active Baseline settings and approved question banks are available.<br>- Official Skill achievements are known before the scenarios.<br>- Browser developer tools can preserve and replay the relevant requests in the same authenticated owner session. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F01 – Baseline configuration | `UT-WF05-01`, `UT-WF05-02` |
| TC-WF05-F02 – Resume saved assessment | `UT-WF05-03` |
| TC-WF05-F03 – Submission and timeout | `UT-WF05-03`, `UT-WF05-04` |


| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S01 | New assessments use the active settings; started assessments keep their saved paper and deadline | `UT-WF05-02`, `UT-WF05-03` (activation: `UT-WF05-15`) |
| TC-WF05-S02 | IN_PROGRESS → FINALIZED by submission or timeout; completed results are retained | `UT-WF05-03`, `UT-WF05-04` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-01](#ut-wf05-01--validate-baseline-question-counts-against-bank-capacity) | Validate Baseline question counts against bank capacity | Verify that totalCount is at least 1 and does not exceed the eligible question-bank capacity. | Valid Baseline scope; bank capacity is known. | `BaselinePolicyEditor` | `validate()` | 7 | 1 | 1 | 5 |
| [UT-WF05-02](#ut-wf05-02--start-a-baseline-assessment) | Start a Baseline assessment | Verify that an eligible Employee can start Baseline and policy, bank capacity and retake limits are enforced. | Employee has a selected Role/Level and an available Baseline attempt. | `RuleAssessmentAttemptService` | `start()` | 7 | 2 | 2 | 3 |
| [UT-WF05-03](#ut-wf05-03--resume-a-saved-baseline-assessment) | Resume a saved Baseline assessment | Verify resuming uses frozen questions, saved answers and deadline, enforces ownership, and finalizes an expired attempt. | Employee owns a saved Baseline attempt. | `RuleAssessmentAttemptService` | `resume()` | 5 | 3 | 1 | 1 |
| [UT-WF05-04](#ut-wf05-04--submit-or-finalize-a-baseline-assessment) | Submit or finalize a Baseline assessment | Verify submission and timeout finalize once, retain results, and do not directly award or remove achievements. | Employee owns a Baseline paper with saved answers. | `RuleAssessmentAttemptService` | `submit()` | 7 | 3 | 2 | 2 |
| **Total** | | | | | | **26** | 9 | 6 | 11 |

### 2.3 Unit Test Specifications

#### UT-WF05-01 – Validate Baseline question counts against bank capacity

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-01 |
| Function Name | Validate Baseline question counts against bank capacity |
| Class Name | `BaselinePolicyEditor` |
| Method Signature | `Policy validate(UUID organization, Scope scope, Progress progress)` |
| Test Class | `BaselinePolicyEditorTest` |
| Test Requirement | Verify that totalCount is at least 1 and does not exceed the eligible question-bank capacity. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 38 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 1 | 1 | 5 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | A valid Baseline scope is provided; only the question count is being validated. | O | O | O | O | O | O | O |
|  |  | The required Skill has 5 eligible bank questions. | O | O | O | O | O |  |  |
|  |  | The required Skill has no eligible bank questions. |  |  |  |  |  | O |  |
|  |  | Two required Skills share the knowledge level; their banks have 5 and 3 eligible questions. |  |  |  |  |  |  | O |
|  | **totalCount** | 3 | O |  |  |  |  |  |  |
|  |  | 1 |  | O |  |  |  | O |  |
|  |  | 5 |  |  | O |  |  |  |  |
|  |  | 0 |  |  |  | O |  |  |  |
|  |  | 6 |  |  |  |  | O |  |  |
|  |  | 4 |  |  |  |  |  |  | O |
| **Confirm** | **Return** | null (draft validation accepted) | O | O | O |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |
|  |  | AssessmentPolicyService.Failure – QUESTION_COUNT_OUT_OF_RANGE |  |  |  | O | O | O | O |
|  | **Log Message** | QUESTION_COUNT_OUT_OF_RANGE |  |  |  | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | B | A | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

Source: [BaselinePolicyEditor](../../../../backend/src/main/java/com/adaptlearngraph/services/BaselinePolicyEditor.java#L49).

#### UT-WF05-02 – Start a Baseline assessment

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-02 |
| Function Name | Start a Baseline assessment |
| Class Name | `RuleAssessmentAttemptService` |
| Method Signature | `View start(Start command, UUID key)` |
| Test Class | `RuleAssessmentAttemptServiceTest` |
| Test Requirement | Verify that an eligible Employee can start Baseline and policy, bank capacity and retake limits are enforced. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 99 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 2 | 2 | 3 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | A Role and Level are selected. | O | O | O | O | O | O | O |
|  |  | No previous request uses this key. | O |  | O | O | O | O | O |
|  |  | The same request was already accepted. |  | O |  |  |  |  |  |
|  |  | No previous assessment exists. | O |  | O | O |  |  |  |
|  |  | The maximum of 3 attempts has been reached. |  |  |  |  | O |  |  |
|  |  | The last attempt ended 59 seconds ago; retake wait is 60 seconds. |  |  |  |  |  | O |  |
|  |  | The last attempt ended 60 seconds ago; retake wait is 60 seconds. |  |  |  |  |  |  | O |
|  |  | Active settings and enough questions are available. | O |  |  |  |  |  | O |
|  |  | No active settings exist. |  |  | O |  |  |  |  |
|  |  | 3 questions are required, but only 2 are available. |  |  |  | O |  |  |  |
|  | **purpose** | BASELINE | O | O | O | O | O | O | O |
|  | **expectedSelectionId** | Current selection ID | O | O | O | O | O | O | O |
|  | **expectedSelectionRevision** | Current selection revision | O | O | O | O | O | O | O |
|  | **previousAttemptId** | null | O | O | O | O |  |  |  |
|  |  | Latest finalized attempt ID |  |  |  |  | O | O | O |
|  | **key** | Valid UUID K1 | O | O | O | O | O | O | O |
| **Confirm** | **Return** | New IN_PROGRESS assessment | O |  |  |  |  |  | O |
|  |  | Previously returned assessment |  | O |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  | O |
|  |  | AssessmentPolicyService.Failure – ASSESSMENT_POLICY_REQUIRED |  |  | O |  |  |  |  |
|  |  | AssessmentPolicyService.Failure – INSUFFICIENT_APPROVED_GROUP_BANK |  |  |  | O |  |  |  |
|  |  | AssessmentPolicyService.Failure – RETAKE_LIMIT_REACHED |  |  |  |  | O |  |  |
|  |  | AssessmentPolicyService.Failure – RETAKE_NOT_YET_AVAILABLE |  |  |  |  |  | O |  |
|  | **Log Message** | ASSESSMENT_POLICY_REQUIRED |  |  | O |  |  |  |  |
|  |  | INSUFFICIENT_APPROVED_GROUP_BANK |  |  |  | O |  |  |  |
|  |  | RETAKE_LIMIT_REACHED |  |  |  |  | O |  |  |
|  |  | RETAKE_NOT_YET_AVAILABLE |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | B | B | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

Source: [RuleAssessmentAttemptService](../../../../backend/src/main/java/com/adaptlearngraph/services/RuleAssessmentAttemptService.java#L144).

#### UT-WF05-03 – Resume a saved Baseline assessment

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-03 |
| Function Name | Resume a saved Baseline assessment |
| Class Name | `RuleAssessmentAttemptService` |
| Method Signature | `View resume(UUID id)` |
| Test Class | `RuleAssessmentAttemptServiceTest` |
| Test Requirement | Verify resuming uses frozen questions, saved answers and deadline, enforces ownership, and finalizes an expired attempt. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 3 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 3 | 1 | 1 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | An unfinished assessment has saved questions and answers. | O | O |  | O |  |
|  |  | 30 seconds remain before the deadline. | O | O |  |  |  |
|  |  | Settings changed after the assessment started. |  | O |  |  |  |
|  |  | The assessment belongs to another user. |  |  | O |  |  |
|  |  | The deadline has just been reached. |  |  |  | O |  |
|  |  | The assessment is already finalized. |  |  |  |  | O |
|  | **id** | Valid assessment ID | O | O | O | O | O |
| **Confirm** | **Return** | Saved IN_PROGRESS assessment with original questions, answers and deadline | O | O |  |  |  |
|  |  | FINALIZED assessment, reason DEADLINE |  |  |  | O |  |
|  |  | Saved FINALIZED assessment and results |  |  |  |  | O |
|  | **Exception** | None | O | O |  | O | O |
|  |  | AssessmentPolicyService.Failure – NOT_FOUND |  |  | O |  |  |
|  | **Log Message** | NOT_FOUND |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | N |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |

Source: [RuleAssessmentAttemptService](../../../../backend/src/main/java/com/adaptlearngraph/services/RuleAssessmentAttemptService.java#L262).

#### UT-WF05-04 – Submit or finalize a Baseline assessment

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-04 |
| Function Name | Submit or finalize a Baseline assessment |
| Class Name | `RuleAssessmentAttemptService` |
| Method Signature | `View submit(UUID id, long revision, UUID key)` |
| Test Class | `RuleAssessmentAttemptServiceTest` |
| Test Requirement | Verify submission and timeout finalize once, retain results, and do not directly award or remove achievements. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 12 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 7 | 0 | 0 | 3 | 2 | 2 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | An unfinished assessment has saved answers; current revision is 3. | O | O | O |  |  |  | O |
|  |  | The deadline has not been reached. | O |  | O |  |  |  |  |
|  |  | The deadline has just been reached. |  | O |  |  |  |  |  |
|  |  | The same submission was already accepted. |  |  |  | O |  |  |  |
|  |  | The assessment is already finalized. |  |  |  |  | O |  |  |
|  |  | The assessment belongs to another user. |  |  |  |  |  | O |  |
|  |  | The deadline has passed. |  |  |  |  |  |  | O |
|  | **id** | Valid assessment ID | O | O | O | O | O | O | O |
|  | **revision** | 3 | O | O |  | O | O | O |  |
|  |  | 2 |  |  | O |  |  |  | O |
|  | **key** | New valid key | O | O | O |  | O | O | O |
|  |  | Previously used key |  |  |  | O |  |  |  |
| **Confirm** | **Return** | FINALIZED assessment, reason SUBMITTED; result based on saved answers | O |  |  |  |  |  |  |
|  |  | FINALIZED assessment, reason DEADLINE; result based on saved answers |  | O |  |  |  |  | O |
|  |  | Previously returned completed assessment |  |  |  | O |  |  |  |
|  |  | Saved FINALIZED assessment and results |  |  |  |  | O |  |  |
|  | **Exception** | None | O | O |  | O | O |  | O |
|  |  | AssessmentPolicyService.Failure – STALE_ATTEMPT_REVISION |  |  | O |  |  |  |  |
|  |  | AssessmentPolicyService.Failure – NOT_FOUND |  |  |  |  |  | O |  |
|  | **Log Message** | STALE_ATTEMPT_REVISION |  |  | O |  |  |  |  |
|  |  | NOT_FOUND |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | N | N | A | B |
|  | **Passed / Failed** |  | P | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |  |

Source: [RuleAssessmentAttemptService](../../../../backend/src/main/java/com/adaptlearngraph/services/RuleAssessmentAttemptService.java#L402).

### 2.4 Sources and limits

- Reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit#gid=1021557046 (Baseline assessment, TC-WF05-F01–F03). Existing functional execution records were not copied into unit results. In the reference-style Log Message rows, values denote expected exception messages/codes, not emitted log assertions.
- Source checkout: `336a95aa`. LOC counts nonblank, non-comment-only lines in each specified method/compact constructor, including declaration and braces.
- UT-WF05-01 calls validate() once per case with an unfinished step-1 draft (completed=false); requiredCorrectCount is unset and other fields are valid. Bank counts are mocked. A successful validation returns null. This isolates question-count validation; save/activation and pass-mark validation are outside this unit specification. Achievement preservation is a direct-service no-write expectation; downstream processing is outside these unit specifications.
