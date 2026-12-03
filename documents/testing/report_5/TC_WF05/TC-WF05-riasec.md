# RIASEC – Test Cases

| Item | Value |
| --- | --- |
| Feature | RIASEC |
| Test requirement | Check RIASEC answers and scores, saved drafts and private history, and AI Job Position suggestions with permitted retries. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F16` – `TC-WF05-F18` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-18` – `UT-WF05-21` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F16 | Complete RIASEC and check interest scores | 1. Open the feature using an account with the permissions listed below.<br>2. Submit all 60 answers and check the six interest scores.<br>3. Reopen the result and try incomplete or invalid answers.<br>4. Reopen the affected page and compare the saved result and history. | Only 60 valid answers from 0 to 4 can be submitted. Each interest score totals ten answers, from 0 to 40. Results remain saved without duplicates. No Skill achievement or target Role is automatically assigned. | Employee can access RIASEC. Expected scores for the selected answers are known. |
| TC-WF05-F17 | Resume RIASEC drafts and manage history | 1. Open the feature using an account with the permissions listed below.<br>2. Save some answers, leave, then return. Switch editing between two tabs.<br>3. Review personal history and deactivate, restore or permanently delete a test result.<br>4. Reopen the affected page and compare the saved result and history. | Saved answers return and older tabs cannot overwrite newer edits. History is private. Deactivated results can be restored within seven days. Expired or permanently deleted results cannot be restored. AI processing blocks conflicting actions. | Employee has a draft and disposable results. Another Employee and expired-result cases are available. |
| TC-WF05-F18 | Review AI Job Position suggestions and retry failures | 1. Open the feature using an account with the permissions listed below.<br>2. Submit RIASEC and review the AI processing status and suggestions.<br>3. Check invalid or failed AI responses and retry the current failed result.<br>4. Reopen the affected page and compare the saved result and history. | Up to three valid, distinct Job Positions are suggested with explanations. Invalid responses fail visibly without invented suggestions. Only the current failed result can be retried. Interest scores stay unchanged and no Role is automatically selected. | RIASEC scores, eligible Job Positions and working AI are available. Controlled failure cases are available for comparison. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F16 | `UT-WF05-18` |
| TC-WF05-F17 | `UT-WF05-19` |
| TC-WF05-F18 | `UT-WF05-20`, `UT-WF05-21` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-18](#ut-wf05-18--submit-riasec-answers) | Submit RIASEC answers | Verify complete answers produce saved interest scores once. | A current RIASEC draft is open. | `RiasecService` | `submit()` | 3 | 2 | 1 | 0 |
| [UT-WF05-19](#ut-wf05-19--save-a-riasec-draft) | Save a RIASEC draft | Verify draft answers are saved and old edits cannot replace newer answers. | The current draft is open in this editing tab. | `RiasecService` | `save()` | 3 | 1 | 2 | 0 |
| [UT-WF05-20](#ut-wf05-20--check-ai-job-position-suggestions) | Check AI Job Position suggestions | Verify AI suggestions use available Job Positions and valid interest comparisons. | Interest scores and eligible Job Positions are available. | `RiasecAiClient` | `validateGrounded()` | 3 | 1 | 2 | 0 |
| [UT-WF05-21](#ut-wf05-21--retry-failed-ai-suggestions) | Retry failed AI suggestions | Verify only the current failed result can be retried. | No AI task is running. | `RiasecService` | `retry()` | 3 | 1 | 2 | 0 |
| **Total** | | | | | | **12** | 5 | 7 | 0 |

### 2.3 Unit Test Specifications

#### UT-WF05-18 – Submit RIASEC answers

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-18 |
| Function Name | Submit RIASEC answers |
| Class Name | `RiasecService` |
| Method Signature | `UUID submit(Edit edit)` |
| Test Class | `RiasecServiceTest` |
| Test Requirement | Verify complete answers produce saved interest scores once. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 2 | 1 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | A current RIASEC draft is open. | O | O |  |
|  |  | All 60 saved answers have value 2. | O |  |  |
|  |  | Only 59 answers are saved. |  | O |  |
|  |  | The same draft was already submitted. |  |  | O |
|  | **draftId** | Valid draft ID | O | O | O |
| **Confirm** | **Return** | Result ID; all six scores are 20 | O |  |  |
|  |  | Existing result ID; no duplicate result |  |  | O |
|  | **Exception** | None | O |  | O |
|  |  | Failure – INCOMPLETE_ANSWERS |  | O |  |
|  | **Log Message** | INCOMPLETE_ANSWERS |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | N |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RiasecService](../../../../backend/src/main/java/com/adaptlearngraph/services/RiasecService.java#L43).

#### UT-WF05-19 – Save a RIASEC draft

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-19 |
| Function Name | Save a RIASEC draft |
| Class Name | `RiasecService` |
| Method Signature | `Workspace save(Edit edit)` |
| Test Class | `RiasecServiceTest` |
| Test Requirement | Verify draft answers are saved and old edits cannot replace newer answers. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 4 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The current draft is open in this editing tab. | O | O |  |
|  |  | Another tab saved a newer draft revision. |  |  | O |
|  | **answers** | One answer with value 3 | O |  | O |
|  |  | One answer with value 5 |  | O |  |
|  | **revision** | Current revision | O | O |  |
|  |  | Old revision |  |  | O |
| **Confirm** | **Return** | Draft with the saved answer | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – INVALID_ANSWERS |  | O |  |
|  |  | Failure – DRAFT_CHANGED |  |  | O |
|  | **Log Message** | INVALID_ANSWERS |  | O |  |
|  |  | DRAFT_CHANGED |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RiasecService](../../../../backend/src/main/java/com/adaptlearngraph/services/RiasecService.java#L39).

#### UT-WF05-20 – Check AI Job Position suggestions

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-20 |
| Function Name | Check AI Job Position suggestions |
| Class Name | `RiasecAiClient` |
| Method Signature | `List<Map<String,Object>> validateGrounded(JsonNode root,List<Position> positions,Map<String,Integer> scores)` |
| Test Class | `RiasecAiClientTest` |
| Test Requirement | Verify AI suggestions use available Job Positions and valid interest comparisons. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 20 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | Interest scores and eligible Job Positions are available. | O | O | O |
|  |  | The explanation meets the required format. | O | O | O |
|  | **root** | Known Job Position; two distinct interest types | O |  |  |
|  |  | Unknown Job Position |  | O |  |
|  |  | Known Job Position; repeated interest type |  |  | O |
| **Confirm** | **Return** | Validated suggestions with the original scores | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | IllegalArgumentException – AI_INVALID_POSITION |  | O |  |
|  |  | IllegalArgumentException – AI_UNGROUNDED_SCORES |  |  | O |
|  | **Log Message** | AI_INVALID_POSITION |  | O |  |
|  |  | AI_UNGROUNDED_SCORES |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RiasecAiClient](../../../../backend/src/main/java/com/adaptlearngraph/services/RiasecAiClient.java#L65).

#### UT-WF05-21 – Retry failed AI suggestions

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-21 |
| Function Name | Retry failed AI suggestions |
| Class Name | `RiasecService` |
| Method Signature | `void retry(UUID id)` |
| Test Class | `RiasecServiceTest` |
| Test Requirement | Verify only the current failed result can be retried. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | No AI task is running. | O | O | O |
|  |  | The current result has failed AI processing. | O |  |  |
|  |  | The current result already has successful suggestions. |  | O |  |
|  |  | A failed result is no longer the current result. |  |  | O |
|  | **id** | Valid result ID | O | O | O |
| **Confirm** | **Return** | void; AI processing is queued again | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – NOT_RETRYABLE |  | O | O |
|  | **Log Message** | NOT_RETRYABLE |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RiasecService](../../../../backend/src/main/java/com/adaptlearngraph/services/RiasecService.java#L57).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.
