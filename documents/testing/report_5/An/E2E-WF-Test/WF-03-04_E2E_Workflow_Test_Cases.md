# WF-03 & WF-04 — E2E Workflow Test Cases (2)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Kiểm tra toàn bộ quy trình chính của mỗi workflow trên giao diện: Expert soạn → submit → L&D Manager duyệt → nội dung được phát hành.
Kịch bản demo tương ứng: `DS-03a`, `DS-04a` (sheet *Demo Scenarios*).

**Tổng:** 2 TC — ✅ Passed 2 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF03-E2E01](#tc-wf03-e2e01--wf-03-main-scenario-the-expert-creates-and-submits-a-module-the-ld-manager-approves-it-and-it-is-released) | WF-03 main scenario: the Expert creates and submits a module, the L&D Manager approves it and it is released | `WF-03` | E2E workflow | Auto | ✅ Passed |
| [TC-WF04-E2E01](#tc-wf04-e2e01--wf-04-main-scenario-the-expert-creates-and-submits-a-question-the-ld-manager-reviews-and-approves-it-and-it-is-published) | WF-04 main scenario: the Expert creates and submits a question, the L&D Manager reviews and approves it and it is published | `WF-04` | E2E workflow | Auto | ✅ Passed |

## 2. Cách chạy

```bash
cd frontend
SYSTEM_TEST_BASE_URL=http://127.0.0.1:8094 npx playwright test --config=playwright.evidence-wf0304.config.ts EVIDENCE-WF03-e2e EVIDENCE-WF04-e2e
```

Video: [TC-WF03-E2E01.webm](../../../../../documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-E2E01.webm), [TC-WF04-E2E01.webm](../../../../../documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-E2E01.webm).

## 3. Chi tiết test case

### TC-WF03-E2E01 — WF-03 main scenario: the Expert creates and submits a module, the L&D Manager approves it and it is released

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `WF-03` |
| Loại | E2E workflow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-e2e.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-e2e.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF03-E2E01.webm |

**Pre-conditions**

Lotus Digital seed; Expert dat.le@lotus-digital.example.com; L&D Manager ld.manager@lotus-digital.example.com

**Procedure**

1. As the Expert create a module draft (skill Docker, Foundation, one lesson).
2. Submit it for review.
3. As the L&D Manager open "Review request" and approve.
4. Check the L&D Module Directory and the Expert list.

**Test data**

New module "R5 E2E Docker networking <run id>" (skill Docker, Foundation)

**Expected result**

Draft saved by Le Van Dat → Pending review → Published in the L&D Module Directory and for the Expert; revision 1 RELEASED

---

### TC-WF04-E2E01 — WF-04 main scenario: the Expert creates and submits a question, the L&D Manager reviews and approves it and it is published

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `WF-04` |
| Loại | E2E workflow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF04-e2e.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF04-e2e.spec.ts) |
| Round 1 | ✅ Passed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Evidence | documents/testing/report_5/evidence/TC-WF03-04/videos/TC-WF04-E2E01.webm |

**Pre-conditions**

Lotus Digital seed; Expert dat.le@lotus-digital.example.com; L&D Manager ld.manager@lotus-digital.example.com

**Procedure**

1. As the Expert create a complete question draft.
2. Submit it.
3. As the L&D Manager open the question, mark the version reviewed and approve & publish.
4. Check the L&D bank and the Expert bank.

**Test data**

New question "R5 E2E <run id>: Which command shows the logs of a container?" (docker logs / docker inspect / docker top / docker stats)

**Expected result**

Draft Q-… saved → Pending review → Published in the L&D bank and for the Expert; version 1 PUBLISHED

---
