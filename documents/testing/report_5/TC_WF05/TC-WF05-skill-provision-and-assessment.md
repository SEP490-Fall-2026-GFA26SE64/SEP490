# Skill Provision and Assessment – Test Cases

| Item | Value |
| --- | --- |
| Feature | Skill Provision and Assessment |
| Test requirement | Check Skill Assessment settings, successful completion and mandatory-question failures. New settings apply to new assessments; started assessments and history remain unchanged. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F13` – `TC-WF05-F15` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-15` – `UT-WF05-17` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F13 | Configure Skill Assessments for assigned Roles | 1. Open the feature using an account with the permissions listed below.<br>2. Set question counts and pass marks by knowledge level, including prerequisite questions.<br>3. Save a draft, activate it, and compare new and already started assessments.<br>4. Reopen the affected page and compare the saved result and history. | One shared configuration applies to Skills in the Expert's assigned Roles. Invalid settings are blocked. New assessments use the active version. Started assessments keep their settings, and attempt history is unchanged. | Expert has assigned Roles and enough Published questions for the required Skill levels. |
| TC-WF05-F14 | Complete a Skill Assessment successfully | 1. Open the feature using an account with the permissions listed below.<br>2. Complete the module and take its Skill Assessment.<br>3. Reach the passing score and answer every mandatory question correctly. Reopen the saved result.<br>4. Reopen the affected page and compare the saved result and history. | The assessment passes when the score, mandatory questions and prerequisite requirements are met. The Skill achievement is recorded once and the pathway requirement is updated. Answers and results remain saved. | Employee has an approved module, completed learning and an available assessment with mandatory questions. |
| TC-WF05-F15 | Fail when a mandatory question is answered incorrectly | 1. Open the feature using an account with the permissions listed below.<br>2. Reach the passing score but answer one mandatory question incorrectly.<br>3. Keep prerequisite answers correct and compare the result with existing achievements.<br>4. Reopen the affected page and compare the saved result and history. | The assessment fails even though the total score is high enough. No new achievement is awarded. Completed learning, saved results and previous valid achievements remain available. | Employee can take an assessment containing a mandatory question. Other correct answers are enough to reach the passing score. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F13 | `UT-WF05-15`, `UT-WF05-16` |
| TC-WF05-F14 | `UT-WF05-16`, `UT-WF05-17` |
| TC-WF05-F15 | `UT-WF05-17` |

| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S01 | DRAFT → ACTIVE; invalid activation keeps the previous version | `UT-WF05-15` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-15](#ut-wf05-15--activate-assessment-settings) | Activate assessment settings | Verify valid drafts become active and invalid activation keeps the previous settings. | The Expert has assigned Roles and a current draft. | `SharedSkillAssessmentService / ScopedAssessmentPolicyService` | `command(), activate()` | 6 | 2 | 4 | 0 |
| [UT-WF05-16](#ut-wf05-16--select-questions-for-a-skill-assessment) | Select questions for a Skill Assessment | Verify the paper includes the required number of mandatory and ordinary questions. | The group requires 3 questions, including 1 mandatory question. | `RuleAssessment` | `select()` | 3 | 1 | 2 | 0 |
| [UT-WF05-17](#ut-wf05-17--check-score-and-mandatory-answers) | Check score and mandatory answers | Verify a Skill group passes only when the pass mark and mandatory questions are satisfied. | The group has 3 questions, a pass mark of 2, and mandatory checking enabled. | `RuleAssessment` | `score()` | 3 | 0 | 1 | 2 |
| **Total** | | | | | | **12** | 3 | 7 | 2 |

### 2.3 Unit Test Specifications

#### UT-WF05-15 – Activate assessment settings

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-15 |
| Function Name | Activate assessment settings |
| Class Name | `SharedSkillAssessmentService / ScopedAssessmentPolicyService` |
| Method Signature | `Workspace command(Command command); Workspace activate(Purpose purpose,String key,Activate command)` |
| Test Class | `SharedSkillAssessmentServiceTest`; `ScopedAssessmentPolicyServiceTest` |
| Test Requirement | Verify valid drafts become active and invalid activation keeps the previous settings. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 53 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 2 | 4 | 0 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | The Expert has assigned Roles and a current draft. | O | O | O |  |  |  |
|  |  | The bank has 5 available questions for the configured level. | O | O |  |  |  |  |
|  |  | The draft has changed since it was opened. |  |  | O |  |  |  |
|  |  | A valid Baseline draft is DRAFT; an earlier active version exists. |  |  |  | O |  |  |
|  |  | The Baseline draft has no completed settings; an earlier active version exists. |  |  |  |  | O |  |
|  |  | The Baseline draft requires 3 questions; only 2 are available. |  |  |  |  |  | O |
|  | **action** | SAVE_ACTIVATE | O | O | O |  |  |  |
|  |  | ACTIVATE |  |  |  | O | O | O |
|  | **totalCount** | 3 | O |  | O |  |  |  |
|  |  | 6 |  | O |  |  |  |  |
|  | **method** | command | O | O | O |  |  |  |
|  |  | activate |  |  |  | O | O | O |
|  | **purpose** | BASELINE |  |  |  | O | O | O |
| **Confirm** | **Return** | Active settings and saved version history | O |  |  |  |  |  |
|  |  | Draft becomes ACTIVE; the previous version remains in history |  |  |  | O |  |  |
|  | **State after failure** | Draft stays DRAFT; the previous ACTIVE version is unchanged |  |  |  |  | O | O |
|  | **Exception** | None | O |  |  | O |  |  |
|  |  | Failure – QUESTION_COUNT_OUT_OF_RANGE |  | O |  |  |  |  |
|  |  | Failure – STALE_POLICY_DRAFT |  |  | O |  |  |  |
|  |  | Failure – POLICY_CONFIGURATION_REQUIRED |  |  |  |  | O |  |
|  |  | Failure – QUESTION_COUNT_OUT_OF_RANGE |  |  |  |  |  | O |
|  | **Log Message** | QUESTION_COUNT_OUT_OF_RANGE |  | O |  |  |  |  |
|  |  | STALE_POLICY_DRAFT |  |  | O |  |  |  |
|  |  | POLICY_CONFIGURATION_REQUIRED |  |  |  |  | O |  |
|  |  | QUESTION_COUNT_OUT_OF_RANGE |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | N | A | A |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |

Source: [SharedSkillAssessmentService](../../../../backend/src/main/java/com/adaptlearngraph/services/SharedSkillAssessmentService.java#L114).
Additional method: [ScopedAssessmentPolicyService](../../../../backend/src/main/java/com/adaptlearngraph/services/ScopedAssessmentPolicyService.java#L251).

#### UT-WF05-16 – Select questions for a Skill Assessment

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-16 |
| Function Name | Select questions for a Skill Assessment |
| Class Name | `RuleAssessment` |
| Method Signature | `Group select(Requirement requirement,GroupRole role,GroupRule rule,List<Candidate> available,Random random)` |
| Test Class | `RuleAssessmentTest` |
| Test Requirement | Verify the paper includes the required number of mandatory and ordinary questions. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 19 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The group requires 3 questions, including 1 mandatory question. | O | O | O |
|  |  | The bank has 1 mandatory and 2 ordinary questions. | O |  |  |
|  |  | The bank has no mandatory questions. |  | O |  |
|  |  | The bank has 1 mandatory and 1 ordinary question. |  |  | O |
|  | **mandatoryCount** | 1 | O | O | O |
|  | **totalCount** | 3 | O | O | O |
| **Confirm** | **Return** | Group with 3 questions, including 1 mandatory question | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | IllegalArgumentException – Insufficient mandatory bank |  | O |  |
|  |  | IllegalArgumentException – Insufficient ordinary bank |  |  | O |
|  | **Log Message** | Insufficient mandatory bank |  | O |  |
|  |  | Insufficient ordinary bank |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RuleAssessment](../../../../backend/src/main/java/com/adaptlearngraph/entities/domain/RuleAssessment.java#L137).

#### UT-WF05-17 – Check score and mandatory answers

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-17 |
| Function Name | Check score and mandatory answers |
| Class Name | `RuleAssessment` |
| Method Signature | `List<GroupResult> score(Paper paper,Map<UUID,String> answers)` |
| Test Class | `RuleAssessmentTest` |
| Test Requirement | Verify a Skill group passes only when the pass mark and mandatory questions are satisfied. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 0 | 1 | 2 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The group has 3 questions, a pass mark of 2, and mandatory checking enabled. | O | O | O |
|  |  | The mandatory question is correct. | O |  | O |
|  |  | The mandatory question is wrong. |  | O |  |
|  | **answers** | 2 correct answers | O | O |  |
|  |  | 1 correct answer |  |  | O |
| **Confirm** | **Return** | Group passed | O |  |  |
|  |  | Group failed: mandatory answer is wrong |  | O |  |
|  |  | Group failed: below the pass mark |  |  | O |
|  | **Exception** | None | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | B | A | B |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RuleAssessment](../../../../backend/src/main/java/com/adaptlearngraph/entities/domain/RuleAssessment.java#L157).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.
