# WF-03 & WF-04 — System Test Cases (12)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Mỗi feature có 2 use-case test trên giao diện: **main path** và **alternative / exception flow**.
Test chạy bằng Playwright trên frontend + backend thật (stack Docker cô lập `alg-report5-an`, web `:8094`), tài khoản seed Lotus Digital (`dat.le@lotus-digital.example.com`, `hanh.duong@lotus-digital.example.com`, `ld.manager@lotus-digital.example.com`, `an.pham@lotus-digital.example.com`). NFR `NFR-P03` (TC-WF03-NFR01) nằm ở [NFRs](../NFRs/WF-03_NFR_Test_Cases.md).

**Tổng:** 12 TC — ✅ Passed 12 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF03-ST01](#tc-wf03-st01--main-flow-the-expert-creates-a-learning-module-draft-with-one-skill-a-knowledge-level-and-a-lesson) | Main flow: the Expert creates a Learning Module draft with one skill, a knowledge level and a lesson | `FR-WF03-01` | Feature: main path | Auto | ✅ Passed |
| [TC-WF03-ST02](#tc-wf03-st02--alternative-flow-a-module-without-a-skill-and-a-knowledge-level-cannot-be-saved) | Alternative flow: a module without a skill and a knowledge level cannot be saved | `FR-WF03-01` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF03-ST03](#tc-wf03-st03--main-flow-the-responsible-expert-submits-the-module-draft-for-review) | Main flow: the responsible Expert submits the module draft for review | `FR-WF03-02` | Feature: main path | Auto | ✅ Passed |
| [TC-WF03-ST04](#tc-wf03-st04--alternative-flow-a-peer-expert-has-read-only-access-to-a-module-of-another-expert) | Alternative flow: a peer Expert has read-only access to a module of another Expert | `FR-WF03-02` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF03-ST05](#tc-wf03-st05--main-flow-the-ld-manager-reviews-the-submitted-revision-and-approves-it-the-module-is-released) | Main flow: the L&D Manager reviews the submitted revision and approves it; the module is released | `FR-WF03-03` | Feature: main path | Auto | ✅ Passed |
| [TC-WF03-ST06](#tc-wf03-st06--alternative-flow-the-ld-manager-returns-a-module-with-feedback-the-expert-sees-the-feedback) | Alternative flow: the L&D Manager returns a module with feedback; the Expert sees the feedback | `FR-WF03-03` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF04-ST01](#tc-wf04-st01--main-flow-the-expert-creates-a-complete-question-draft-and-receives-a-generated-q--code) | Main flow: the Expert creates a complete question draft and receives a generated Q- code | `FR-WF04-01` | Feature: main path | Auto | ✅ Passed |
| [TC-WF04-ST02](#tc-wf04-st02--alternative-flow-an-incomplete-question-cannot-be-submitted) | Alternative flow: an incomplete question cannot be submitted | `FR-WF04-01` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF04-ST03](#tc-wf04-st03--main-flow-the-expert-submits-the-ld-manager-marks-the-version-reviewed-and-approves-it) | Main flow: the Expert submits, the L&D Manager marks the version reviewed and approves it | `FR-WF04-02` | Feature: main path | Auto | ✅ Passed |
| [TC-WF04-ST04](#tc-wf04-st04--alternative-flow-the-ld-manager-returns-a-question-with-a-reason) | Alternative flow: the L&D Manager returns a question with a reason | `FR-WF04-02` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF04-ST05](#tc-wf04-st05--main-flow-the-expert-requests-retirement-and-the-ld-manager-confirms-it) | Main flow: the Expert requests retirement and the L&D Manager confirms it | `FR-WF04-03` | Feature: main path | Auto | ✅ Passed |
| [TC-WF04-ST06](#tc-wf04-st06--exception-flow-an-employee-cannot-open-the-question-bank) | Exception flow: an Employee cannot open the Question Bank | `FR-WF04-03` | Feature: alternative flow | Auto | ✅ Passed |

## 2. Cách chạy

```bash
cd frontend
SYSTEM_TEST_BASE_URL=http://127.0.0.1:8094 npx playwright test --config=playwright.evidence-wf0304.config.ts EVIDENCE-WF03-system-tests EVIDENCE-WF04-system-tests
```

Video: [TC-WF03-system-tests.webm](../../../../../documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm), [TC-WF04-system-tests.webm](../../../../../documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm); ảnh chụp từng kết quả mong đợi trong [screenshots](../../../../../documents/testing/report_5/evidence/TC-WF03-04/screenshots/); nhật ký chạy [run-log-2026-12-05.md](../../../../../documents/testing/report_5/evidence/TC-WF03-04/run-log-2026-12-05.md).

## 3. Chi tiết test case

### TC-WF03-ST01 — Main flow: the Expert creates a Learning Module draft with one skill, a knowledge level and a lesson

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-01` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST01-*.png |

**Pre-conditions**

Lotus Digital seed loaded; Expert dat.le@lotus-digital.example.com signed in; skill Docker exists

**Procedure**

1. Sign in as the Expert and open Modules.
2. Click "Create module" and enter title, module type and duration.
3. Select skill Docker and knowledge level Foundation.
4. Add one text lesson.
5. Click "Save draft".

**Test data**

Title "R5 Docker basics <run id>"; skill Docker; level Foundation; lesson "Containers and images"

**Expected result**

"Draft saved." is shown; the module is listed as "Le Van Dat · Docker · Foundation · Draft"

---

### TC-WF03-ST02 — Alternative flow: a module without a skill and a knowledge level cannot be saved

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-01` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST02-*.png |

**Pre-conditions**

Expert dat.le@lotus-digital.example.com signed in on Modules

**Procedure**

1. Count the modules found by the test title.
2. Click "Create module" and enter only the title and duration.
3. Leave skill and knowledge level empty.
4. Try "Save draft" and "Next →".
5. Close the editor and search again.

**Test data**

Title "R5 Docker basics <run id>" only; no skill; no knowledge level

**Expected result**

"Save draft" and "Next →" stay disabled; no module is created (search total 0 → 0)

---

### TC-WF03-ST03 — Main flow: the responsible Expert submits the module draft for review

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-02` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST03-*.png |

**Pre-conditions**

Draft module of Le Van Dat (created through the UI)

**Procedure**

1. Sign in as the Expert and open Modules.
2. Open the row actions of the draft and click "Submit for review".
3. Confirm the dialog.

**Test data**

Own draft, revision 1

**Expected result**

Status "Pending review"; revision 1 is SUBMITTED

---

### TC-WF03-ST04 — Alternative flow: a peer Expert has read-only access to a module of another Expert

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-02` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST04-*.png |

**Pre-conditions**

Draft module owned by Le Van Dat; peer Expert hanh.duong@lotus-digital.example.com

**Procedure**

1. Sign in as the peer Expert and open Modules.
2. Open the row actions of the module of Le Van Dat.
3. Send the submit action directly to POST /api/v1/module-management/modules/{id}/actions.

**Test data**

Peer Expert account; module of another Expert

**Expected result**

Only "Details & history" is offered; direct submit → HTTP 403 "Only the responsible Expert can manage this module"; module stays Draft

---

### TC-WF03-ST05 — Main flow: the L&D Manager reviews the submitted revision and approves it; the module is released

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-03` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST05-*.png |

**Pre-conditions**

Module submitted by Le Van Dat; L&D Manager ld.manager@lotus-digital.example.com

**Procedure**

1. Sign in as the L&D Manager and open the module approval requests.
2. Click "Review request" on the module.
3. Check the exact submitted revision and click Approve, then confirm.

**Test data**

Submitted revision 1

**Expected result**

Revision 1 of Le Van Dat is shown for review; after approval the module is Published (revision 1 RELEASED)

---

### TC-WF03-ST06 — Alternative flow: the L&D Manager returns a module with feedback; the Expert sees the feedback

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF03-03` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF03-ST06-*.png |

**Pre-conditions**

Module submitted by Le Van Dat

**Procedure**

1. Sign in as the L&D Manager and open "Review request".
2. Choose "Return" and try to confirm with empty feedback.
3. Enter feedback and confirm.
4. Sign in as the Expert and open the module.

**Test data**

Module "R5 Docker volumes <run id>"; feedback "Add a hands-on exercise that mounts a named volume."

**Expected result**

Confirm is blocked while feedback is empty; the module shows "Changes requested" and the Expert sees the L&D feedback

---

### TC-WF04-ST01 — Main flow: the Expert creates a complete question draft and receives a generated Q- code

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-01` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST01-*.png |

**Pre-conditions**

Expert dat.le@lotus-digital.example.com signed in; Question Bank "Lotus Digital" exists

**Procedure**

1. Sign in as the Expert and open Question Bank.
2. Click "Create question" and enter the prompt, four choices, the correct answer and the explanation.
3. Select skill Docker and knowledge level Foundation.
4. Save the draft.

**Test data**

Prompt "R5 <run id>: Which command lists the running containers?"; options docker ps / docker images / docker build / docker pull; answer A; skill Docker; level Foundation

**Expected result**

"Draft saved." is shown; the question is listed with code Q-… · Docker · Foundation · Le Van Dat · Draft

---

### TC-WF04-ST02 — Alternative flow: an incomplete question cannot be submitted

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-01` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST02-*.png |

**Pre-conditions**

Expert signed in on Question Bank

**Procedure**

1. Create a question draft with only the prompt (empty choices).
2. Click Submit on the question row.

**Test data**

Prompt "R5 <run id>: Which flag publishes a container port? (incomplete)"; empty options; no answer

**Expected result**

HTTP 400 "Four nonempty distinct choices required" is shown; the question stays Draft

---

### TC-WF04-ST03 — Main flow: the Expert submits, the L&D Manager marks the version reviewed and approves it

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-02` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST03-*.png |

**Pre-conditions**

Complete draft of Le Van Dat; L&D Manager ld.manager@lotus-digital.example.com

**Procedure**

1. As the Expert submit the draft.
2. Sign in as the L&D Manager and open the question details.
3. Check that "Approve & publish" is disabled, click "Mark this version reviewed".
4. Click "Approve & publish" and "Confirm approval".

**Test data**

Submitted version 1

**Expected result**

"Pending review" after submit; "Approve & publish" disabled before review; the question is Published, reviewed by the L&D Manager

---

### TC-WF04-ST04 — Alternative flow: the L&D Manager returns a question with a reason

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-02` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST04-*.png |

**Pre-conditions**

Question submitted by Le Van Dat

**Procedure**

1. Sign in as the L&D Manager and choose "Return with reason" on the question.
2. Check that Confirm is disabled while the reason is empty.
3. Enter the reason and confirm.
4. Open the History tab.

**Test data**

Question "R5 <run id>: Which command removes a stopped container?"; reason "Option D is not plausible; replace it with docker restart."

**Expected result**

Confirm disabled while the reason is empty; question back to Draft; History shows "Returned for changes" with the reason

---

### TC-WF04-ST05 — Main flow: the Expert requests retirement and the L&D Manager confirms it

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-03` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST05-*.png |

**Pre-conditions**

Published question of Le Van Dat

**Procedure**

1. As the Expert choose "Request retirement" and enter a reason.
2. Sign in as the L&D Manager and choose "Confirm availability request" with a reason.

**Test data**

Expert reason "Superseded by the docker container ls question."; L&D reason "Retirement approved after review."

**Expected result**

After the request the question is still Published with a pending retirement request; after confirmation status Retired and history RETIRE_CONFIRMED

---

### TC-WF04-ST06 — Exception flow: an Employee cannot open the Question Bank

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF04-03` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm; screenshots documents/testing/report_5/evidence/TC-WF03-04/screenshots/TC-WF04-ST06-*.png |

**Pre-conditions**

Employee an.pham@lotus-digital.example.com

**Procedure**

1. Sign in as the Employee.
2. Open the Expert and the L&D Question Bank routes.
3. Call GET /api/v1/question-bank.

**Test data**

Role = Employee

**Expected result**

Both routes show "Your authenticated role cannot enter this workspace." with no questions or answers; API → HTTP 403 "Question Bank staff access required"

---
