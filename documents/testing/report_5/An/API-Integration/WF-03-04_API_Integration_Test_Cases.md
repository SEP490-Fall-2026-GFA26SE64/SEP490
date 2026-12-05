# WF-03 & WF-04 — API Integration Test Cases (12)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Mỗi feature có 2 API test: **input bị từ chối** (validation / rule / revision cũ) và **thiếu quyền** (role, owner, tổ chức khác).
Test gọi HTTP endpoint thật (MockMvc) trên Spring Boot với PostgreSQL Testcontainers đã chạy Flyway `db/workspace-migration`; catalog skill Neo4j là stub. Sau mỗi request bị từ chối, test đọc lại DB để chắc chắn không có thay đổi.
State transition `TR-WF03-01`, `TR-WF04-01` được tách sang [State-Transitions](../State-Transitions/WF-03-04_State_Transition_Test_Cases.md).

**Tổng:** 12 TC — ✅ Passed 12 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF03-IT01](#tc-wf03-it01--rejected-input-two-skills-or-a-missing-knowledge-level-return-400-and-no-module-row-is-created) | Rejected input: two skills or a missing knowledge level return 400 and no module row is created | `FR-WF03-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF03-IT02](#tc-wf03-it02--missing-permission-an-employee-cannot-create-a-module) | Missing permission: an Employee cannot create a module | `FR-WF03-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF03-IT03](#tc-wf03-it03--rejected-input-submit-with-a-stale-expectedversion-returns-409-and-the-draft-is-unchanged) | Rejected input: submit with a stale expectedVersion returns 409 and the draft is unchanged | `FR-WF03-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF03-IT04](#tc-wf03-it04--missing-permission-a-peer-expert-cannot-submit-another-experts-module) | Missing permission: a peer Expert cannot submit another Expert's module | `FR-WF03-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF03-IT05](#tc-wf03-it05--rejected-input-an-ld-return-without-feedback-returns-400-and-the-module-stays-submitted) | Rejected input: an L&D return without feedback returns 400 and the module stays SUBMITTED | `FR-WF03-03` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF03-IT06](#tc-wf03-it06--missing-permission-an-expert-cannot-approve-and-another-organizations-ld-manager-cannot-see-the-module) | Missing permission: an Expert cannot approve and another organization's L&D Manager cannot see the module | `FR-WF03-03` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT01](#tc-wf04-it01--rejected-input-a-client-supplied-question-code-is-refused-and-nothing-is-stored) | Rejected input: a client-supplied question code is refused and nothing is stored | `FR-WF04-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT02](#tc-wf04-it02--missing-permission-the-ld-manager-cannot-author-and-an-employee-cannot-read-the-bank) | Missing permission: the L&D Manager cannot author and an Employee cannot read the bank | `FR-WF04-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT03](#tc-wf04-it03--rejected-input-approval-with-a-stale-revision-returns-409-and-the-version-stays-submitted) | Rejected input: approval with a stale revision returns 409 and the version stays SUBMITTED | `FR-WF04-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT04](#tc-wf04-it04--missing-permission-an-expert-calling-bulk-approval-receives-403) | Missing permission: an Expert calling bulk approval receives 403 | `FR-WF04-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT05](#tc-wf04-it05--rejected-input-retirement-of-a-never-published-question-returns-409) | Rejected input: retirement of a never-published question returns 409 | `FR-WF04-03` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF04-IT06](#tc-wf04-it06--missing-permission-a-peer-expert-gets-403-and-another-organizations-expert-gets-404) | Missing permission: a peer Expert gets 403 and another organization's Expert gets 404 | `FR-WF04-03` | Feature: exception or permission | Auto | ✅ Passed |

## 2. Cách chạy

```bash
cd backend
bash mvnw -Dtest=ModuleAuthoringWf03UnitTest,QuestionBankWf04UnitTest,ModuleAuthoringWf03ApiIntegrationTest,QuestionBankWf04ApiIntegrationTest test
```

Kết quả surefire (RUN-01, 32/32 Passed): [surefire](../../../../../documents/testing/report_5/evidence/TC-WF03-04/surefire/).

## 3. Chi tiết test case

### TC-WF03-IT01 — Rejected input: two skills or a missing knowledge level return 400 and no module row is created

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.invalidModuleInputIsRejected: POST /api/v1/module-management/modules

**Test data**

teachings ["skill", "support"]; knowledgeLevel null

**Expected result**

HTTP 400 "Select one skill and knowledge level" for both; module row count unchanged

---

### TC-WF03-IT02 — Missing permission: an Employee cannot create a module

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.employeeCannotCreate: POST /api/v1/module-management/modules

**Test data**

Actor role EMPLOYEE

**Expected result**

HTTP 403 "Expert or L&D access required"; module row count unchanged

---

### TC-WF03-IT03 — Rejected input: submit with a stale expectedVersion returns 409 and the draft is unchanged

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Boundary value |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.staleSubmitIsRejected: POST /api/v1/module-management/modules/{id}/actions (submit)

**Test data**

expectedVersion = lockVersion - 1

**Expected result**

HTTP 409 "Module changed. Reload and review the latest revision"; stored document identical, still DRAFT

---

### TC-WF03-IT04 — Missing permission: a peer Expert cannot submit another Expert's module

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.peerExpertCannotSubmit: POST /modules/{id}/actions (submit)

**Test data**

Actor EXPERT_B on a module of EXPERT_A

**Expected result**

HTTP 403 "Only the responsible Expert can manage this module"; stored document identical

---

### TC-WF03-IT05 — Rejected input: an L&D return without feedback returns 400 and the module stays SUBMITTED

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.returnWithoutFeedbackIsRejected: POST /modules/{id}/actions (return)

**Test data**

feedback " "

**Expected result**

HTTP 400 "Invalid feedback"; stored document identical, still SUBMITTED

---

### TC-WF03-IT06 — Missing permission: an Expert cannot approve and another organization's L&D Manager cannot see the module

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.expertAndForeignManagerCannotApprove: POST /modules/{id}/actions (approve)

**Test data**

Actor EXPERT_A; actor L&D of another organization

**Expected result**

HTTP 403 "L&D approval required"; HTTP 404 "Module not found"; stored document identical

---

### TC-WF04-IT01 — Rejected input: a client-supplied question code is refused and nothing is stored

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.suppliedCodeIsRejected: POST /api/v1/question-bank/questions

**Test data**

code "CUSTOM-001"

**Expected result**

HTTP 400 "Question codes are generated automatically. Remove code and use the latest template."; bank document and question_bank_identity unchanged

---

### TC-WF04-IT02 — Missing permission: the L&D Manager cannot author and an Employee cannot read the bank

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.managerCannotAuthorAndEmployeeCannotRead: POST /questions, GET /api/v1/question-bank

**Test data**

Actor LD_MANAGER on create; actor EMPLOYEE on read

**Expected result**

HTTP 403 "Expert authoring required"; HTTP 403 "Question Bank staff access required" without questions; document unchanged

---

### TC-WF04-IT03 — Rejected input: approval with a stale revision returns 409 and the version stays SUBMITTED

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Boundary value |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.staleApprovalIsRejected: POST /api/v1/question-bank/commands (APPROVE)

**Test data**

expectedRevision = revision - 1 after VIEW

**Expected result**

HTTP 409 "Question changed. Reload and review the current version."; document unchanged; version SUBMITTED

---

### TC-WF04-IT04 — Missing permission: an Expert calling bulk approval receives 403

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.expertCannotBulkApprove: POST /api/v1/question-bank/approve

**Test data**

Actor DOMAIN_EXPERT; markReviewed true

**Expected result**

HTTP 403 "L&D Manager required"; document unchanged; version SUBMITTED

---

### TC-WF04-IT05 — Rejected input: retirement of a never-published question returns 409

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.retirementOfDraftIsRejected: POST /commands (REQUEST_RETIRE)

**Test data**

Draft question; reason "Outdated"

**Expected result**

HTTP 409 "Publish a question before requesting availability changes"; document unchanged; request null

---

### TC-WF04-IT06 — Missing permission: a peer Expert gets 403 and another organization's Expert gets 404

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/surefire/ |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations; skill catalog stubbed

**Procedure**

QuestionBankWf04ApiIntegrationTest.peerAndForeignExpertAreDenied: POST /commands (REQUEST_RETIRE), GET /api/v1/question-bank

**Test data**

Peer Expert; Expert of another organization

**Expected result**

HTTP 403 "Only the responsible Expert can change this question"; foreign Expert sees 0 questions and gets 404 "Question not found"; document unchanged

---
