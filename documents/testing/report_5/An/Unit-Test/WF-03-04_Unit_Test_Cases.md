# WF-03 & WF-04 — Unit Test Cases (18)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** sheet *FR-WF03-01..FR-WF04-03* (mỗi chức năng một sheet, đặt tên theo Function ID) của [SEP490_Report5_Unit_Test_WF03-04_An.xlsx](../SEP490_Report5_Unit_Test_WF03-04_An.xlsx); TC ID liên kết sang [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx)
- **Cách đọc ma trận:** mỗi cột `UTCIDxx` là một unit test; ô **O** nghĩa là điều kiện/đầu vào/kết quả ở dòng đó áp dụng cho test đó. Type: **N** Normal, **B** Boundary, **A** Abnormal.
- **Quy tắc kết quả:** P/F chỉ ghi theo lần chạy thật (surefire); chưa chạy thì để trống.

## Tổng hợp

| Function | Function Name | Covers | Passed | Failed | Untested | N / A / B | Total |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| [FR-WF03-01](#fr-wf03-01--moduleauthoringservicecreateinput) | `ModuleAuthoringService.create(input)` | `FR-WF03-01` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF03-02](#fr-wf03-02--moduleauthoringserviceactionid-expectedversion-submit-null) | `ModuleAuthoringService.action(id, expectedVersion, "submit", null)` | `FR-WF03-02` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF03-03](#fr-wf03-03--moduleauthoringserviceactionid-expectedversion-approve--return--request-archive--approve-archive-feedback) | `ModuleAuthoringService.action(id, expectedVersion, approve \| return \| request-archive \| approve-archive, feedback)` | `FR-WF03-03` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF04-01](#fr-wf04-01--questionbankservicesaveinput--previewinput) | `QuestionBankService.save(input) / preview(input)` | `FR-WF04-01` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF04-02](#fr-wf04-02--questionbankservicecommandview--approve--return) | `QuestionBankService.command(VIEW \| APPROVE \| RETURN)` | `FR-WF04-02` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF04-03](#fr-wf04-03--questionbankservicecommandrequest_retire--confirm_availability--read) | `QuestionBankService.command(REQUEST_RETIRE \| CONFIRM_AVAILABILITY) / read()` | `FR-WF04-03` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| **Tổng** | | | **18** | **0** | **0** | 6 / 6 / 6 | **18** |

## Cách chạy

```bash
cd backend
bash mvnw -Dtest=ModuleAuthoringWf03UnitTest,QuestionBankWf04UnitTest test
```

---

## FR-WF03-01 — ModuleAuthoringService.create(input)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF03-01 | **Function Name** | `ModuleAuthoringService.create(input)` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF03-01; Author modules and content | **Test file** | [ModuleAuthoringWf03UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/ModuleAuthoringWf03UnitTest.java) |
| **Test requirement** | An Expert (or L&D) creates a Learning Module draft that teaches exactly one skill at one knowledge level; the title is 1-240 characters and the duration is positive; the module code is generated and the creator becomes the responsible Expert; an Employee cannot author. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Actor = Expert expert-a of organization "org"; ModuleAuthoringPort mocked | **O** | **O** |  |
| | | Actor = Employee of organization "org" |  |  | **O** |
|  | **title** | | | | |
| | | "Clean SQL joins" | **O** |  |  |
| | | 240 characters |  | **O** |  |
| | | 241 characters |  | **O** |  |
| | | "Two skills" / "Learner draft" |  |  | **O** |
|  | **duration (minutes)** | | | | |
| | | 90 | **O** |  | **O** |
| | | 1 |  | **O** |  |
| | | 0 |  | **O** |  |
|  | **teachings (skills)** | | | | |
| | | ["skill"] | **O** | **O** |  |
| | | ["skill", "support"] |  |  | **O** |
|  | **knowledgeLevel** | | | | |
| | | FOUNDATION | **O** | **O** | **O** |
| **Confirm** | **Return** | | | | |
| | | Document MOD-skill-FOUNDATION-01: revision 1 DRAFT, responsible Expert expert-a, lockVersion 1, history [CREATE] | **O** |  |  |
| | | Document with the 240-character title and duration 1 |  | **O** |  |
|  | **Exception** | | | | |
| | | IllegalArgumentException |  | **O** |  |
| | | Failure 400 |  |  | **O** |
| | | Failure 403 |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Invalid title" |  | **O** |  |
| | | "Duration must be positive" |  | **O** |  |
| | | "Select one skill and knowledge level" |  |  | **O** |
| | | "Expert or L&D access required" |  |  | **O** |
|  | **State change** | | | | |
| | | Draft stored once (port.save) | **O** | **O** |  |
| | | Rejected input stores nothing (port.save never called) |  | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF03-UT01 | TC-WF03-UT02 | TC-WF03-UT03 |

**Test method trong repo**

- `UTCID01` / `TC-WF03-UT01`: `ModuleAuthoringWf03UnitTest.createsAnOwnedDraftWithAGeneratedModuleCode`
- `UTCID02` / `TC-WF03-UT02`: `ModuleAuthoringWf03UnitTest.enforcesTitleAndDurationLimits`
- `UTCID03` / `TC-WF03-UT03`: `ModuleAuthoringWf03UnitTest.rejectsMultipleSkillsAndNonStaff`

---

## FR-WF03-02 — ModuleAuthoringService.action(id, expectedVersion, "submit", null)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF03-02 | **Function Name** | `ModuleAuthoringService.action(id, expectedVersion, "submit", null)` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF03-02; Submit and enforce permissions | **Test file** | [ModuleAuthoringWf03UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/ModuleAuthoringWf03UnitTest.java) |
| **Test requirement** | Only the responsible Expert submits the exact current draft revision (optimistic lockVersion); the module becomes SUBMITTED and reviewers are notified; a stale version or a peer Expert is rejected and nothing changes. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Module MOD-skill-FOUNDATION-01 revision 1 DRAFT owned by expert-a, lockVersion 1 | **O** | **O** | **O** |
|  | **actor** | | | | |
| | | expert-a (responsible Expert) | **O** | **O** |  |
| | | expert-b (peer Expert) |  |  | **O** |
|  | **expectedVersion** | | | | |
| | | 1 (= lockVersion) | **O** | **O** | **O** |
| | | 0 (= lockVersion - 1) |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | Revision 1 SUBMITTED, lockVersion 2, last history SUBMIT by expert-a | **O** | **O** |  |
|  | **Exception** | | | | |
| | | Failure 409 |  | **O** |  |
| | | Failure 403 |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Module changed. Reload and review the latest revision" |  | **O** |  |
| | | "Only the responsible Expert can manage this module" |  |  | **O** |
|  | **State change** | | | | |
| | | DRAFT → SUBMITTED; notices.submitted(org, expert-a, MODULES, 1) | **O** | **O** |  |
| | | Stays DRAFT; nothing saved; no notice |  | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF03-UT04 | TC-WF03-UT05 | TC-WF03-UT06 |

**Test method trong repo**

- `UTCID01` / `TC-WF03-UT04`: `ModuleAuthoringWf03UnitTest.responsibleExpertSubmitsDraft`
- `UTCID02` / `TC-WF03-UT05`: `ModuleAuthoringWf03UnitTest.staleLockVersionIsRejected`
- `UTCID03` / `TC-WF03-UT06`: `ModuleAuthoringWf03UnitTest.peerExpertCannotSubmit`

---

## FR-WF03-03 — ModuleAuthoringService.action(id, expectedVersion, approve | return | request-archive | approve-archive, feedback)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF03-03 | **Function Name** | `ModuleAuthoringService.action(id, expectedVersion, approve \| return \| request-archive \| approve-archive, feedback)` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF03-03; Review, release and archive | **Test file** | [ModuleAuthoringWf03UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/ModuleAuthoringWf03UnitTest.java) |
| **Test requirement** | Only an L&D Manager approves or returns a submitted revision; approval releases it and projects it to the catalog; return feedback is required and at most 2000 characters; an archive that would remove the only provider of a required skill is refused. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Module revision 1 SUBMITTED by expert-a | **O** | **O** | **O** |
| | | Archive keeps required skill coverage = false (port.retainsCoverage) |  |  | **O** |
|  | **actor** | | | | |
| | | ld-reviewer (L&D Manager) | **O** | **O** | **O** |
| | | expert-a (Expert) |  |  | **O** |
|  | **action** | | | | |
| | | approve | **O** |  | **O** |
| | | return |  | **O** |  |
| | | request-archive, then approve-archive |  |  | **O** |
|  | **feedback** | | | | |
| | | null | **O** |  | **O** |
| | | 2000 characters |  | **O** |  |
| | | 2001 characters |  | **O** |  |
| | | "   " (blank) |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | RELEASED, releasedRevision 1, everReleased, decidedBy ld-reviewer, metadata APPROVED / ACTIVE | **O** |  |  |
| | | RETURNED with 2000-character feedback, reviewStatus REJECTED |  | **O** |  |
|  | **Exception** | | | | |
| | | IllegalArgumentException |  | **O** |  |
| | | Failure 403 |  |  | **O** |
| | | Failure 409 |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Invalid feedback" |  | **O** |  |
| | | "L&D approval required" |  |  | **O** |
| | | "Archive would remove a required skill provider" |  |  | **O** |
|  | **State change** | | | | |
| | | SUBMITTED → RELEASED; catalog projection called | **O** |  |  |
| | | SUBMITTED → RETURNED (rejected feedback keeps SUBMITTED) |  | **O** |  |
| | | Stays ARCHIVE_REQUESTED; archived = false |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF03-UT07 | TC-WF03-UT08 | TC-WF03-UT09 |

**Test method trong repo**

- `UTCID01` / `TC-WF03-UT07`: `ModuleAuthoringWf03UnitTest.managerApprovesAndReleases`
- `UTCID02` / `TC-WF03-UT08`: `ModuleAuthoringWf03UnitTest.returnFeedbackLengthLimits`
- `UTCID03` / `TC-WF03-UT09`: `ModuleAuthoringWf03UnitTest.archiveWithoutCoverageAndExpertApprovalAreRejected`

---

## FR-WF04-01 — QuestionBankService.save(input) / preview(input)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF04-01 | **Function Name** | `QuestionBankService.save(input) / preview(input)` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF04-01; Author and import questions | **Test file** | [QuestionBankWf04UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/QuestionBankWf04UnitTest.java) |
| **Test requirement** | An Expert may save an incomplete draft; the system generates an immutable Q-<UUID> code and rejects a client-supplied code; submission needs four nonempty distinct choices; an import preview takes 1-500 rows. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Actor = Expert (DOMAIN_EXPERT) of organization "org"; bank store in memory; clock fixed | **O** | **O** | **O** |
|  | **method** | | | | |
| | | save | **O** |  | **O** |
| | | preview |  | **O** |  |
| | | save then SUBMIT |  |  | **O** |
|  | **content** | | | | |
| | | prompt "Draft about joins", no choices, no answer | **O** |  |  |
| | | choices "LEFT JOIN", " left   join ", "INNER JOIN", "CROSS JOIN" |  |  | **O** |
|  | **code** | | | | |
| | | null | **O** |  |  |
| | | "CUSTOM-001" |  |  | **O** |
|  | **import rows** | | | | |
| | | 500 |  | **O** |  |
| | | 501 |  | **O** |  |
| | | 0 |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | Question Q-<UUID>, owner = createdBy = Expert, revision 1, version 1 DRAFT with 4 empty choices; history [CREATED] | **O** |  |  |
| | | Preview with 500 rows and no errors |  | **O** |  |
|  | **Exception** | | | | |
| | | Failure 400 |  | **O** | **O** |
|  | **Log / message** | | | | |
| | | "Import 1–500 rows" |  | **O** |  |
| | | "Four nonempty distinct choices required" |  |  | **O** |
| | | "Question codes are generated automatically. Remove code and use the latest template." |  |  | **O** |
|  | **State change** | | | | |
| | | Draft question stored | **O** |  |  |
| | | Preview stores nothing |  | **O** |  |
| | | Duplicate stays DRAFT; supplied code not stored (1 question) |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF04-UT01 | TC-WF04-UT02 | TC-WF04-UT03 |

**Test method trong repo**

- `UTCID01` / `TC-WF04-UT01`: `QuestionBankWf04UnitTest.savesIncompleteDraftWithGeneratedCode`
- `UTCID02` / `TC-WF04-UT02`: `QuestionBankWf04UnitTest.importPreviewRowLimits`
- `UTCID03` / `TC-WF04-UT03`: `QuestionBankWf04UnitTest.rejectsDuplicateChoicesAndSuppliedCode`

---

## FR-WF04-02 — QuestionBankService.command(VIEW | APPROVE | RETURN)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF04-02 | **Function Name** | `QuestionBankService.command(VIEW \| APPROVE \| RETURN)` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF04-02; Review and version | **Test file** | [QuestionBankWf04UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/QuestionBankWf04UnitTest.java) |
| **Test requirement** | Only an L&D Manager reviews; the exact submitted version must be opened (VIEW) before approval; approval publishes it with the reviewer and time; a return needs a reason of at most 2000 characters; a stale revision is rejected. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Question version 1 SUBMITTED by the Expert | **O** | **O** | **O** |
|  | **actor** | | | | |
| | | L&D Manager | **O** | **O** | **O** |
| | | Expert |  |  | **O** |
|  | **action** | | | | |
| | | VIEW, then APPROVE | **O** |  |  |
| | | RETURN |  | **O** |  |
| | | APPROVE without VIEW |  |  | **O** |
|  | **expectedRevision** | | | | |
| | | current | **O** | **O** | **O** |
| | | current - 1 |  | **O** |  |
|  | **reason** | | | | |
| | | null | **O** |  | **O** |
| | | 2001 characters |  | **O** |  |
| | | 2000 characters |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | Version PUBLISHED, reviewedBy = L&D, reviewedAt = now, submittedBy = Expert, publicationSource STAFF_REVIEW | **O** |  |  |
| | | Version DRAFT with the 2000-character reason |  | **O** |  |
|  | **Exception** | | | | |
| | | Failure 409 |  | **O** | **O** |
| | | Failure 400 |  | **O** |  |
| | | Failure 403 |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Question changed. Reload and review the current version." |  | **O** |  |
| | | "Reason is required or too long" |  | **O** |  |
| | | "L&D Manager required" |  |  | **O** |
| | | "Open this exact submitted version before approval" |  |  | **O** |
|  | **State change** | | | | |
| | | SUBMITTED → PUBLISHED; history CREATED, SUBMITTED, APPROVED | **O** |  |  |
| | | SUBMITTED → DRAFT (returned) |  | **O** |  |
| | | Stays SUBMITTED; reviewedBy null |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF04-UT04 | TC-WF04-UT05 | TC-WF04-UT06 |

**Test method trong repo**

- `UTCID01` / `TC-WF04-UT04`: `QuestionBankWf04UnitTest.managerViewsAndPublishes`
- `UTCID02` / `TC-WF04-UT05`: `QuestionBankWf04UnitTest.returnReasonAndRevisionLimits`
- `UTCID03` / `TC-WF04-UT06`: `QuestionBankWf04UnitTest.approvalWithoutViewOrByExpertIsRejected`

---

## FR-WF04-03 — QuestionBankService.command(REQUEST_RETIRE | CONFIRM_AVAILABILITY) / read()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF04-03 | **Function Name** | `QuestionBankService.command(REQUEST_RETIRE \| CONFIRM_AVAILABILITY) / read()` |
| **Created By** | Nguyễn Trần Việt An | **Executed By** | Nguyễn Trần Việt An |
| **Covers** | FR-WF04-03; Security, history and availability | **Test file** | [QuestionBankWf04UnitTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/QuestionBankWf04UnitTest.java) |
| **Test requirement** | Only Question Bank staff read the bank; only the responsible Expert requests retirement of a published question, one request at a time; the L&D Manager confirms it and the question is retired while its published version is kept. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Question version 1 PUBLISHED, owner = Expert | **O** |  | **O** |
| | | Question complete but still DRAFT (never published) |  | **O** |  |
|  | **actor** | | | | |
| | | owner Expert, then L&D Manager | **O** |  |  |
| | | owner Expert |  | **O** |  |
| | | Employee |  |  | **O** |
| | | peer Expert |  |  | **O** |
|  | **action** | | | | |
| | | REQUEST_RETIRE, then CONFIRM_AVAILABILITY | **O** |  |  |
| | | REQUEST_RETIRE (on DRAFT, then twice after publishing) |  | **O** |  |
| | | read() |  |  | **O** |
| | | REQUEST_RETIRE |  |  | **O** |
|  | **reason** | | | | |
| | | "Outdated syntax" / "Confirmed by L&D" | **O** |  |  |
| | | "Too early" / "Outdated" / "Again" |  | **O** |  |
| | | "Not mine" |  |  | **O** |
| **Confirm** | **Return** | | | | |
| | | retired = true, request = null, version 1 still PUBLISHED | **O** |  |  |
|  | **Exception** | | | | |
| | | Failure 409 |  | **O** |  |
| | | Failure 403 |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Publish a question before requesting availability changes" |  | **O** |  |
| | | "An availability request is already pending" |  | **O** |  |
| | | "Question Bank staff access required" |  |  | **O** |
| | | "Only the responsible Expert can change this question" |  |  | **O** |
|  | **State change** | | | | |
| | | NOT_RETIRED → RETIREMENT_REQUESTED → RETIRED; history REQUEST_RETIRE, RETIRE_CONFIRMED | **O** |  |  |
| | | One RETIRE request stays pending |  | **O** |  |
| | | request null; retired false (unchanged) |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF04-UT07 | TC-WF04-UT08 | TC-WF04-UT09 |

**Test method trong repo**

- `UTCID01` / `TC-WF04-UT07`: `QuestionBankWf04UnitTest.retirementIsRequestedAndConfirmed`
- `UTCID02` / `TC-WF04-UT08`: `QuestionBankWf04UnitTest.retirementRequiresOnePublishedVersionAndNoPendingRequest`
- `UTCID03` / `TC-WF04-UT09`: `QuestionBankWf04UnitTest.employeeAndPeerAreDenied`

---
