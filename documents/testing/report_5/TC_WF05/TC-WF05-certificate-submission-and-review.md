# Certificate Submission and Review – Test Cases

| Item | Value |
| --- | --- |
| Feature | Certificate Submission and Review |
| Test requirement | Check certificate evidence submission, rejection and replacement, approval and achievement updates while keeping evidence private and preserving review history. |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI | `TC-WF05-F19` – `TC-WF05-F20` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF05-22` – `UT-WF05-24` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF05-F19 | Submit certificate evidence | 1. Open the feature using an account with the permissions listed below.<br>2. Submit one HTTPS link or one PDF, PNG or JPEG file for a certificate requirement.<br>3. Try an invalid link, unsupported or oversized file, and another submission while one is pending.<br>4. Reopen the affected page and compare the saved result and history. | Valid evidence is saved as Pending and remains after reopening. Invalid evidence and duplicate pending submissions are blocked. Pending evidence does not award an achievement. Private files are protected from other Employees. | Employee has an approved, unlocked certificate requirement and a valid link or file within the upload limit. |
| TC-WF05-F20 | Review and approve or reject certificate evidence | 1. Open the feature using an account with the permissions listed below.<br>2. As assigned Expert, inspect the evidence and reject it with a reason.<br>3. Employee submits a replacement. Approve it and check Employee's requirement and history.<br>4. Reopen the affected page and compare the saved result and history. | Rejection requires a reason and does not award an achievement. Employee can submit a replacement. Approval records the achievement once and updates the requirement. Previous evidence and decisions remain in history. | Employee has pending certificate evidence and the assigned Expert can review it. |

---

## 2. Unit Test Cases (Backend)

Executed on 2026-12-03 with JUnit 5 and Mockito. Persistence cases use disposable PostgreSQL. Per-case results are recorded below; browser behavior and the full asynchronous workflow are outside this run.

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF05-F19 | `UT-WF05-22`, `UT-WF05-23` |
| TC-WF05-F20 | `UT-WF05-24` |

| State-transition TC | Transition | Backend unit functions |
| --- | --- | --- |
| TC-WF05-S06 | PENDING → REJECTED; replacement → PENDING | `UT-WF05-23`, `UT-WF05-24` |
| TC-WF05-S07 | PENDING → APPROVED; requirement → FULFILLED | `UT-WF05-23`, `UT-WF05-24` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF05-22](#ut-wf05-22--upload-certificate-evidence) | Upload certificate evidence | Verify certificate uploads respect the allowed file size. | An approved certificate requirement is unlocked; file details are otherwise valid. | `CertificateSubmissionService` | `upload()` | 3 | 0 | 0 | 3 |
| [UT-WF05-23](#ut-wf05-23--submit-certificate-evidence) | Submit certificate evidence | Verify new and replacement evidence becomes pending and completed requirements reject further submissions. | An approved certificate requirement is unlocked. | `CertificateSubmissionService` | `submit()` | 5 | 2 | 3 | 0 |
| [UT-WF05-24](#ut-wf05-24--approve-or-reject-certificate-evidence) | Approve or reject certificate evidence | Verify approval or rejection is recorded once and approval updates the matching requirement. | The assigned Expert reviews a pending submission at the current revision. | `CertificateReviewService` | `decide()` | 5 | 3 | 2 | 0 |
| **Total** | | | | | | **13** | 5 | 5 | 3 |

### 2.3 Unit Test Specifications

#### UT-WF05-22 – Upload certificate evidence

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-22 |
| Function Name | Upload certificate evidence |
| Class Name | `CertificateSubmissionService` |
| Method Signature | `Receipt upload(UUID request,String key,Expected expected,String filename,long size,String sha256,InputStreamSource source)` |
| Test Class | `CertificateSubmissionServiceTest` |
| Test Requirement | Verify certificate uploads respect the allowed file size. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 14 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 0 | 0 | 0 | 3 | 3 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 |
| --- | --- | --- | :---: | :---: | :---: |
| **Condition** | **Precondition** | An approved certificate requirement is unlocked; file details are otherwise valid. | O | O | O |
|  | **size** | 10485760 bytes (10 MiB) | O |  |  |
|  |  | 10485761 bytes |  | O |  |
|  |  | 0 bytes |  |  | O |
| **Confirm** | **Return** | Uploaded private evidence file | O |  |  |
|  | **Exception** | None | O |  |  |
|  |  | Failure – INVALID_CERTIFICATE_UPLOAD |  | O | O |
|  | **Log Message** | INVALID_CERTIFICATE_UPLOAD |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | B | B | B |
|  | **Passed / Failed** |  | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |

Source: [CertificateSubmissionService](../../../../backend/src/main/java/com/adaptlearngraph/services/CertificateSubmissionService.java#L62).

#### UT-WF05-23 – Submit certificate evidence

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-23 |
| Function Name | Submit certificate evidence |
| Class Name | `CertificateSubmissionService` |
| Method Signature | `Receipt submit(UUID request,String key,Submit command)` |
| Test Class | `CertificateSubmissionServiceTest` |
| Test Requirement | Verify new and replacement evidence becomes pending and completed requirements reject further submissions. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 30 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 2 | 3 | 0 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | An approved certificate requirement is unlocked. | O | O | O |  |  |
|  |  | No pending submission exists. | O | O |  |  |  |
|  |  | A pending submission already exists. |  |  | O |  |  |
|  |  | The latest submission is REJECTED; no pending submission exists. |  |  |  | O |  |
|  |  | The certificate requirement is already FULFILLED. |  |  |  |  | O |
|  | **link** | Valid HTTPS link | O | O | O |  | O |
|  |  | Valid replacement HTTPS link |  |  |  | O |  |
|  | **assetId** | null | O |  | O | O | O |
|  |  | Valid file ID |  | O |  |  |  |
|  | **method** | submit | O | O | O | O | O |
|  | **replacesSubmissionId** | Latest rejected submission ID |  |  |  | O |  |
| **Confirm** | **Return** | Pending submission; no new achievement | O |  |  |  |  |
|  |  | New submission is PENDING; old submission remains REJECTED with its evidence and decision |  |  |  | O |  |
|  | **Exception** | None | O |  |  | O |  |
|  |  | Failure – EXACTLY_ONE_CERTIFICATE_EVIDENCE_REQUIRED |  | O |  |  |  |
|  |  | Failure – CERTIFICATE_REVIEW_PENDING |  |  | O |  |  |
|  |  | Failure – REQUIREMENT_ALREADY_ACHIEVED |  |  |  |  | O |
|  | **Log Message** | EXACTLY_ONE_CERTIFICATE_EVIDENCE_REQUIRED |  | O |  |  |  |
|  |  | CERTIFICATE_REVIEW_PENDING |  |  | O |  |  |
|  |  | REQUIREMENT_ALREADY_ACHIEVED |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | N | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |

Source: [CertificateSubmissionService](../../../../backend/src/main/java/com/adaptlearngraph/services/CertificateSubmissionService.java#L76).

#### UT-WF05-24 – Approve or reject certificate evidence

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF05-24 |
| Function Name | Approve or reject certificate evidence |
| Class Name | `CertificateReviewService` |
| Method Signature | `Receipt decide(UUID id,String key,Decide command)` |
| Test Class | `CertificateReviewServiceTest` |
| Test Requirement | Verify approval or rejection is recorded once and approval updates the matching requirement. |
| Created By | |
| Executed By | JUnit (automated) |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 0 | 0 | 3 | 2 | 0 | 5 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | The assigned Expert reviews a pending submission at the current revision. | O | O | O |  |  |
|  |  | The same approval request was already accepted. |  |  |  | O |  |
|  |  | The assigned Expert has already approved the submission. |  |  |  |  | O |
|  | **decision** | APPROVED | O |  |  | O |  |
|  |  | REJECTED |  | O | O |  | O |
|  | **reason** | Blank | O |  | O | O |  |
|  |  | Evidence is unclear |  | O |  |  |  |
|  |  | A different decision |  |  |  |  | O |
|  | **key** | New valid key | O | O | O |  | O |
|  |  | Previously used key |  |  |  | O |  |
|  | **method** | decide | O | O | O | O | O |
| **Confirm** | **Return** | PENDING → APPROVED; matching requirement becomes FULFILLED; achievement is recorded once | O |  |  |  |  |
|  |  | PENDING → REJECTED; reason retained; no achievement awarded |  | O |  |  |  |
|  |  | Previously accepted approval; no duplicate evidence |  |  |  | O |  |
|  | **State after failure** | PENDING stays unchanged; no decision or achievement is written |  |  | O |  |  |
|  | **Exception** | None | O | O |  | O |  |
|  |  | Failure – DECISION_AND_REASON_REQUIRED |  |  | O |  |  |
|  |  | Failure – STALE_SUBMISSION |  |  |  |  | O |
|  | **Log Message** | DECISION_AND_REASON_REQUIRED |  |  | O |  |  |
|  |  | STALE_SUBMISSION |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | N | A |
|  | **Passed / Failed** |  | P | P | P | P | P |
|  | **Executed Date** |  | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 | 2026-12-03 |
|  | **Defect ID** |  |  |  |  |  |  |

Source: [CertificateReviewService](../../../../backend/src/main/java/com/adaptlearngraph/services/CertificateReviewService.java#L52).

### 2.4 Sources and limits

- Functional reference: https://docs.google.com/spreadsheets/d/1DIAXKBCg-69TVNrQyFhigsyAFMGs-2EY/edit.
- Backend methods were read from checkout `336a95aa`. LOC excludes blank and comment-only lines.
- Results come from the 2026-12-03 JUnit run. Private storage, catalog and AI ports are controlled test inputs; live browser and external services were not exercised.
