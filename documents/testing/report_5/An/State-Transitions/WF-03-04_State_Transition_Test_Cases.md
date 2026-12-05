# WF-03 & WF-04 — State Transition Test Cases (2)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Kiểm tra vòng đời `Learning Module` (`TR-WF03-01`) và `Question` (`TR-WF04-01`) qua API thật; chuyển trạng thái không hợp lệ (approve khi còn `DRAFT`) phải bị từ chối với `409`.
Được tính trong nhóm API integration (6 × 2 + **2** = 14).

**Tổng:** 2 TC — ✅ Passed 2 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF03-STT01](#tc-wf03-stt01--draft--submitted--returned--submitted--released--archive_requested--archived--restored-draft-approve-from-draft-is-rejected) | DRAFT → SUBMITTED → RETURNED → SUBMITTED → RELEASED → ARCHIVE_REQUESTED → ARCHIVED → restored DRAFT; approve from DRAFT is rejected | `TR-WF03-01` | State transition | Auto | ✅ Passed |
| [TC-WF04-STT01](#tc-wf04-stt01--version-draft--submitted--draft-returned--submitted--published--successor-draft-availability-not_retired--retirement_requested--retired) | Version DRAFT → SUBMITTED → DRAFT (returned) → SUBMITTED → PUBLISHED → successor DRAFT; availability NOT_RETIRED → RETIREMENT_REQUESTED → RETIRED | `TR-WF04-01` | State transition | Auto | ✅ Passed |

## 2. Cách chạy

```bash
cd backend
bash mvnw -Dtest=ModuleAuthoringWf03UnitTest,QuestionBankWf04UnitTest,ModuleAuthoringWf03ApiIntegrationTest,QuestionBankWf04ApiIntegrationTest test
```

## 3. Chi tiết test case

### TC-WF03-STT01 — DRAFT → SUBMITTED → RETURNED → SUBMITTED → RELEASED → ARCHIVE_REQUESTED → ARCHIVED → restored DRAFT; approve from DRAFT is rejected

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `TR-WF03-01` |
| Loại | State transition |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-STT01-*.png |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations

**Procedure**

ModuleAuthoringWf03ApiIntegrationTest.moduleLifecycleTransitions: POST /api/v1/module-management/modules and /modules/{id}/actions (submit, return, approve, request-archive, approve-archive, restore)

**Test data**

L&D approve on DRAFT; feedback "Add a practice exercise"

**Expected result**

approve on DRAFT → HTTP 409 "Action is not available in the current state"; each valid step reaches the expected state; releasedRevision 1; archived true; restore creates revision 2 DRAFT; history CREATE … RESTORE persisted in order

---

### TC-WF04-STT01 — Version DRAFT → SUBMITTED → DRAFT (returned) → SUBMITTED → PUBLISHED → successor DRAFT; availability NOT_RETIRED → RETIREMENT_REQUESTED → RETIRED

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `TR-WF04-01` |
| Loại | State transition |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [QuestionBankWf04ApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-STT01-*.png |

**Pre-conditions**

PostgreSQL Testcontainers with Flyway workspace migrations

**Procedure**

QuestionBankWf04ApiIntegrationTest.questionLifecycleTransitions: POST /api/v1/question-bank/questions and /commands (SUBMIT, RETURN, VIEW, APPROVE, SUCCESSOR, REQUEST_RETIRE, CONFIRM_AVAILABILITY)

**Test data**

L&D APPROVE on DRAFT; return reason "Clarify the explanation"

**Expected result**

APPROVE on DRAFT → HTTP 409 "Question is not eligible for approval"; every valid step reaches the expected state; reviewedBy = L&D; successor keeps v1 PUBLISHED + v2 DRAFT; question_bank_identity.retired = true

---
