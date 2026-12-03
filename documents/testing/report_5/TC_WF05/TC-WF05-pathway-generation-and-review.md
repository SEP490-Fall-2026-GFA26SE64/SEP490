# Pathway Generation and Review – Test Cases

| Item | Value |
| --- | --- |
| Feature | Pathway Generation and Review |
| Test requirement | Check pathway requests from Baseline results, assigned Expert approval or rejection, and prevention of duplicate requests. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F07` – `TC-WF05-F09` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-08` – `UT-WF05-11` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F07 | Request a pathway from Baseline results | 1. Open the feature using an account with the permissions listed below.<br>2. Review Skill gaps from the latest completed Baseline.<br>3. Request a pathway and check the pending request as Employee and Expert.<br>4. Reopen the affected page and compare the saved result and history. | Employee sees Skill gaps before approval. The request uses the latest Baseline for the selected Role and Level. Learning resources become available to Employee only after Expert approval. | Employee has completed Baseline, has Skill gaps and has no current request or pathway. |
| TC-WF05-F08 | Review and approve or reject a pathway | 1. Open the feature using an account with the permissions listed below.<br>2. As assigned Expert, review Skills and include or exclude learning resources.<br>3. Check the plan, then test approval and rejection on separate requests.<br>4. Reopen the affected page and compare the saved result and history. | Only the assigned Expert can approve a saved, valid plan. Approval opens the reviewed resources for Employee. Rejection keeps its reason, prevents later approval and allows a new request or target choice. | Pending requests, eligible learning resources and the assigned Expert are available. |
| TC-WF05-F09 | Prevent duplicate pathway requests | 1. Open the feature using an account with the permissions listed below.<br>2. Try requesting again while a request or pathway exists.<br>3. Try again after rejection or archive, including two requests sent together.<br>4. Reopen the affected page and compare the saved result and history. | A current request or pathway blocks another one. Request pathway shows the reason and View pathway remains available. Rejected or archived pathways allow a new request. Repeated or simultaneous submissions create only one new request. | Employee has completed Baseline. Current, rejected and archived pathway cases are available. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F07 | `UT-WF05-08`, `UT-WF05-09` |
| TC-WF05-F08 | `UT-WF05-10`, `UT-WF05-11` |
| TC-WF05-F09 | `UT-WF05-08` |

| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S04 | PENDING → GENERATING → SUCCEEDED; failed generation → PENDING on retry | `UT-WF05-09` |
| TC-WF05-S04 | AWAITING_EXPERT_REVIEW → APPROVED / REJECTED | `UT-WF05-10`, `UT-WF05-11` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-08](#ut-wf05-08--request-a-pathway) | Request a pathway | Verify a request uses completed Baseline results and avoids duplicate requests. | A Role and Level are selected; request details are current. | `RequirementPathwayAdmissionService` | `confirm()` | 3 | 2 | 1 | 0 |
| [UT-WF05-09](#ut-wf05-09--generate-a-pathway-and-retry-failures) | Generate a pathway and retry failures | Verify generation succeeds or can be retried after failure without losing request history. | One required Skill is missing. | `RequirementPathwayGenerationService / RequirementPathwayAdmissionService` | `initialPlan(), runOne(), retry()` | 6 | 5 | 1 | 0 |
| [UT-WF05-10](#ut-wf05-10--approve-a-pathway) | Approve a pathway | Verify only a valid pending plan can be approved. | The assigned Expert reviews the current plan. | `RequirementPathwayReviewService` | `approve()` | 3 | 1 | 2 | 0 |
| [UT-WF05-11](#ut-wf05-11--reject-a-pathway) | Reject a pathway | Verify rejection requires a reason and preserves the review decision. | The assigned Expert reviews a saved plan. | `RequirementPathwayReviewService` | `reject()` | 3 | 1 | 2 | 0 |
| **Total** | | | | | | **15** | 9 | 6 | 0 |

### 2.3 Unit Test Specifications

#### UT-WF05-08 – Request a pathway

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-08 |
| Function Name | Request a pathway |
| Class Name | `RequirementPathwayAdmissionService` |
| Method Signature | `Receipt confirm(String key,Confirm command)` |
| Test Class | `RequirementPathwayAdmissionServiceTest` |
| Test Requirement | Verify a request uses completed Baseline results and avoids duplicate requests. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 33 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 2 | 1 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | A Role and Level are selected; request details are current. | O | O | O |
|  |  | Baseline is completed and no request exists. | O |  |  |
|  |  | The same request was already accepted. |  | O |  |
|  |  | Baseline is still required. |  |  | O |
|  | **key** | New valid key | O |  | O |
|  |  | Previously used key |  | O |  |
| **Confirm** | **Return** | Accepted pathway request | O |  |  |
|  |  | Previously accepted request |  | O |  |
|  | **Exception** | None | O | O |  |
|  |  | Failure – BASELINE_REQUIRED |  |  | O |
|  | **Log Message** | BASELINE_REQUIRED |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RequirementPathwayAdmissionService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayAdmissionService.java#L101).

#### UT-WF05-09 – Generate a pathway and retry failures

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-09 |
| Function Name | Generate a pathway and retry failures |
| Class Name | `RequirementPathwayGenerationService / RequirementPathwayAdmissionService` |
| Method Signature | `Plan initialPlan(UUID request,RequirementPathwayAdmissionService.Input input); void runOne(); Receipt retry(UUID id,String key)` |
| Test Class | `RequirementPathwayGenerationServiceTest`; `RequirementPathwayGenerationPersistenceTest` |
| Test Requirement | Verify generation succeeds or can be retried after failure without losing request history. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 60 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 0 | 0 | 5 | 1 | 0 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | One required Skill is missing. | O | O | O |  |  |  |
|  |  | A matching learning module is available. | O |  |  |  |  |  |
|  |  | No learning module or certificate is available. |  | O |  |  |  |  |
|  |  | A retained additional requirement has no available resource. |  |  | O |  |  |  |
|  |  | A PENDING request has valid requirements and the selected target is unchanged. |  |  |  | O |  |  |
|  |  | A request is ready to generate; saving the generated plan fails. |  |  |  |  | O |  |
|  |  | The current request is FAILED_RETRYABLE. |  |  |  |  |  | O |
|  | **input** | Required Skill with a module | O |  |  |  |  |  |
|  |  | Required Skill without a resource |  | O |  |  |  |  |
|  |  | Required Skill plus unavailable additional requirement |  |  | O |  |  |  |
|  | **method** | initialPlan | O | O | O |  |  |  |
|  |  | runOne |  |  |  | O | O |  |
|  |  | retry |  |  |  |  |  | O |
|  | **key** | New valid key |  |  |  |  |  | O |
|  | **id** | Valid pathway request ID |  |  |  |  |  | O |
| **Confirm** | **Return** | Plan contains the required Skill and module | O |  |  |  |  |  |
|  |  | Plan retains the required Skill for Expert action |  | O |  |  |  |  |
|  |  | Required Skill is kept; unavailable additional item is omitted |  |  | O |  |  |  |
|  |  | void; PENDING → GENERATING → SUCCEEDED; review becomes AWAITING_EXPERT_REVIEW |  |  |  | O |  |  |
|  |  | Request returns to PENDING; previous attempt history is retained |  |  |  |  |  | O |
|  | **State after failure** | Generation becomes FAILED_RETRYABLE; no successful plan is published |  |  |  |  | O |  |
|  | **Exception** | None | O | O | O | O |  | O |
|  |  | IllegalStateException – Controlled generation failure |  |  |  |  | O |  |
|  | **Log Message** | Controlled generation failure |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | N | A | N |
|  | **Passed / Failed** |  | P | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |  |

Source: [RequirementPathwayGenerationService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayGenerationService.java#L70).
Additional method: [RequirementPathwayGenerationService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayGenerationService.java#L25).
Additional method: [RequirementPathwayAdmissionService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayAdmissionService.java#L140).

#### UT-WF05-10 – Approve a pathway

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-10 |
| Function Name | Approve a pathway |
| Class Name | `RequirementPathwayReviewService` |
| Method Signature | `Receipt approve(UUID id,String key,Expected expected)` |
| Test Class | `RequirementPathwayReviewServiceTest` |
| Test Requirement | Verify only a valid pending plan can be approved. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 21 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The assigned Expert reviews the current plan. | O | O | O |
|  |  | The plan is awaiting review. | O | O |  |
|  |  | The saved plan passes validation. | O |  |  |
|  |  | The plan fails validation. |  | O |  |
|  |  | The plan is already approved. |  |  | O |
|  | **id** | Valid pathway ID | O | O | O |
| **Confirm** | **Return** | Approved pathway; reviewed resources become available | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – PATHWAY_VALIDATION_REQUIRED |  | O |  |
|  |  | Failure – PATHWAY_NOT_AWAITING_REVIEW |  |  | O |
|  | **Log Message** | PATHWAY_VALIDATION_REQUIRED |  | O |  |
|  |  | PATHWAY_NOT_AWAITING_REVIEW |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RequirementPathwayReviewService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayReviewService.java#L207).

#### UT-WF05-11 – Reject a pathway

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-11 |
| Function Name | Reject a pathway |
| Class Name | `RequirementPathwayReviewService` |
| Method Signature | `Receipt reject(UUID id,String key,Reject command)` |
| Test Class | `RequirementPathwayReviewServiceTest` |
| Test Requirement | Verify rejection requires a reason and preserves the review decision. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 15 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 1 | 2 | 0 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | The assigned Expert reviews a saved plan. | O | O | O |
|  |  | The plan is awaiting review. | O | O |  |
|  |  | The plan is already approved. |  |  | O |
|  | **reason** | Resources need correction | O |  | O |
|  |  | Blank |  | O |  |
| **Confirm** | **Return** | Rejected pathway with saved reason | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – REJECTION_REASON_REQUIRED |  | O |  |
|  |  | Failure – PATHWAY_NOT_AWAITING_REVIEW |  |  | O |
|  | **Log Message** | REJECTION_REASON_REQUIRED |  | O |  |
|  |  | PATHWAY_NOT_AWAITING_REVIEW |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [RequirementPathwayReviewService](../../../../backend/src/main/java/com/adaptlearngraph/services/RequirementPathwayReviewService.java#L243).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.
