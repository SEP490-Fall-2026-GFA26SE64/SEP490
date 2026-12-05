# WF-03 Learning Module & WF-04 Question Bank — Danh sách test cần thực hiện

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management (Expert soạn module → submit → L&D duyệt → release/archive); `WF-04` — Question Bank management (Expert soạn/import câu hỏi → submit → L&D duyệt → publish → retire/reactivate)
- **Đánh số:** theo bản nháp `local/test` và Demo.md (WF-03 = Module, WF-04 = Question Bank). BM04 Review 2 đánh số ngược lại (FR-WF03 = Question Bank, FR-WF04 = Module); nội dung nghiệp vụ không đổi.
- **State path chính:**
  - `TR-WF03-01` Module: `DRAFT → SUBMITTED → (RETURNED → SUBMITTED) → PUBLISH_PENDING → RELEASED → ARCHIVE_REQUESTED → ARCHIVE_PENDING → ARCHIVED → DRAFT (restore)`
  - `TR-WF04-01` Question: version `DRAFT → SUBMITTED → (DRAFT returned → SUBMITTED) → PUBLISHED → successor DRAFT`; availability `NOT_RETIRED → RETIREMENT_REQUESTED → RETIRED`
- **Nguồn:** [BM04 Review 2 Commitment](../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md), [Test Case Allocation](../SEP490_Test_Case_Allocation.md), [Report5_Testing_Guide.md](../Report5_Testing_Guide.md)
- **Tổng:** **47 test cases**

| Loại test | Công thức | Số lượng | ID |
| :--- | :---: | :---: | :--- |
| Unit test | `6 × 3` | 18 | `TC-WF03-UT01..UT09`, `TC-WF04-UT01..UT09` |
| API integration test | `6 × 2` | 12 | `TC-WF03-IT01..IT06`, `TC-WF04-IT01..IT06` |
| State transition test (tính vào API integration) | `1 + 1` | 2 | `TC-WF03-STT01`, `TC-WF04-STT01` |
| System test (use case) | `6 × 2` | 12 | `TC-WF03-ST01..ST06`, `TC-WF04-ST01..ST06` |
| NFR test (tính vào System) | `1` | 1 | `TC-WF03-NFR01` (`NFR-P03`) |
| E2E workflow test | `2` | 2 | `TC-WF03-E2E01`, `TC-WF04-E2E01` |

Quy ước: **N** = Normal, **B** = Boundary, **A** = Abnormal. `[x]` = đã chạy và Passed, `[ ] ❌` = Failed, `[ ]` = chưa chạy.

---

## 1. Unit test (18)

Test ở tầng `services` với test double cho port lưu trữ, catalog skill và notification. File: [ModuleAuthoringWf03UnitTest.java](../../../../backend/src/test/java/com/adaptlearngraph/services/ModuleAuthoringWf03UnitTest.java), [QuestionBankWf04UnitTest.java](../../../../backend/src/test/java/com/adaptlearngraph/services/QuestionBankWf04UnitTest.java).

### FR-WF03-01 — Author modules and content (`ModuleAuthoringService.create(input)`)

- [x] **TC-WF03-UT01 (N)** — Expert tạo module 1 skill + knowledge level `FOUNDATION` → `MOD-skill-FOUNDATION-01`, revision 1 `DRAFT`, responsible Expert = người tạo, history `CREATE`.
- [x] **TC-WF03-UT02 (B)** — Title 240 ký tự + duration 1 phút được nhận; title 241 ký tự → `"Invalid title"`; duration 0 → `"Duration must be positive"`.
- [x] **TC-WF03-UT03 (A)** — Hai skill → `400 "Select one skill and knowledge level"`; Employee → `403 "Expert or L&D access required"`; không lưu gì.

### FR-WF03-02 — Submit and enforce permissions (`ModuleAuthoringService.action(id, expected, "submit", null)`)

- [x] **TC-WF03-UT04 (N)** — Responsible Expert submit draft → `SUBMITTED`, lockVersion + 1, history `SUBMIT`, gửi notification `MODULES`.
- [x] **TC-WF03-UT05 (B)** — `expectedVersion = lockVersion - 1` → `409 "Module changed. Reload and review the latest revision"`; `= lockVersion` → submit thành công.
- [x] **TC-WF03-UT06 (A)** — Peer Expert submit module của người khác → `403 "Only the responsible Expert can manage this module"`, không lưu, không gửi notification.

### FR-WF03-03 — Review, release and archive (`ModuleAuthoringService.action(id, expected, approve | return | approve-archive, feedback)`)

- [x] **TC-WF03-UT07 (N)** — L&D approve module `SUBMITTED` → `RELEASED`, `releasedRevision = 1`, metadata `APPROVED/ACTIVE`, catalog projection được gọi.
- [x] **TC-WF03-UT08 (B)** — Feedback return 2000 ký tự → `RETURNED`; 2001 ký tự hoặc rỗng → `"Invalid feedback"`, module giữ `SUBMITTED`.
- [x] **TC-WF03-UT09 (A)** — Expert approve → `403 "L&D approval required"`; approve-archive khi mất coverage skill → `409 "Archive would remove a required skill provider"`, giữ `ARCHIVE_REQUESTED`.

### FR-WF04-01 — Author and import questions (`QuestionBankService.save(input)` / `preview(input)`)

- [x] **TC-WF04-UT01 (N)** — Expert lưu draft chưa đầy đủ → mã `Q-<UUID>` tự sinh, owner = Expert, `DRAFT`, audit `CREATED`.
- [x] **TC-WF04-UT02 (B)** — Import preview 500 dòng được nhận; 0 và 501 dòng → `400 "Import 1–500 rows"`.
- [x] **TC-WF04-UT03 (A)** — Submit câu có 2 lựa chọn trùng (sau chuẩn hoá) → `400 "Four nonempty distinct choices required"`; lưu câu kèm code tự đặt → `400 "Question codes are generated automatically…"`.

### FR-WF04-02 — Review and version (`QuestionBankService.command(VIEW | APPROVE | RETURN)`)

- [x] **TC-WF04-UT04 (N)** — L&D `VIEW` rồi `APPROVE` → `PUBLISHED`, reviewedBy = L&D, reviewedAt = thời điểm duyệt, source `STAFF_REVIEW`.
- [x] **TC-WF04-UT05 (B)** — Revision cũ (revision − 1) → `409`; lý do return 2001 ký tự → `400`; 2000 ký tự → về `DRAFT` kèm lý do.
- [x] **TC-WF04-UT06 (A)** — Expert approve → `403 "L&D Manager required"`; L&D approve khi chưa mở version → `409 "Open this exact submitted version before approval"`.

### FR-WF04-03 — Security, history and availability (`QuestionBankService.command(REQUEST_RETIRE | CONFIRM_AVAILABILITY)` / `read()`)

- [x] **TC-WF04-UT07 (N)** — Owner yêu cầu retire, L&D xác nhận → `retired = true`, version `PUBLISHED` giữ nguyên, audit `RETIRE_CONFIRMED`.
- [x] **TC-WF04-UT08 (B)** — Chưa có version `PUBLISHED` → `409`; đã có 1 request đang chờ → `409 "An availability request is already pending"`.
- [x] **TC-WF04-UT09 (A)** — Employee đọc bank → `403 "Question Bank staff access required"`; peer Expert yêu cầu retire → `403`.

---

## 2. API integration test (14)

HTTP thật qua MockMvc (`ModuleAuthoringController`, `QuestionBankController`) + PostgreSQL Testcontainers đã chạy Flyway `db/workspace-migration`. Catalog skill Neo4j là stub. Sau mỗi request bị từ chối, test đọc lại DB để chắc chắn không thay đổi. File: [ModuleAuthoringWf03ApiIntegrationTest.java](../../../../backend/src/test/java/com/adaptlearngraph/apis/ModuleAuthoringWf03ApiIntegrationTest.java), [QuestionBankWf04ApiIntegrationTest.java](../../../../backend/src/test/java/com/adaptlearngraph/apis/QuestionBankWf04ApiIntegrationTest.java).

| ID | Feature | Loại | Endpoint | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF03-IT01 | FR-WF03-01 | Rejected input | `POST /api/v1/module-management/modules` | 2 skill / thiếu knowledge level → `400`, không tạo row `module_authoring` |
| [x] TC-WF03-IT02 | FR-WF03-01 | Missing permission | `POST /api/v1/module-management/modules` | Employee → `403`, không tạo row |
| [x] TC-WF03-IT03 | FR-WF03-02 | Rejected input | `POST /modules/{id}/actions` (`submit`) | `expectedVersion` cũ → `409`, document trong DB giữ nguyên |
| [x] TC-WF03-IT04 | FR-WF03-02 | Missing permission | `POST /modules/{id}/actions` (`submit`) | Peer Expert → `403`, DB giữ nguyên |
| [x] TC-WF03-IT05 | FR-WF03-03 | Rejected input | `POST /modules/{id}/actions` (`return`) | Feedback rỗng → `400 "Invalid feedback"`, giữ `SUBMITTED` |
| [x] TC-WF03-IT06 | FR-WF03-03 | Missing permission | `POST /modules/{id}/actions` (`approve`) | Expert → `403`; L&D tổ chức khác → `404`, DB giữ nguyên |
| [x] TC-WF03-STT01 | TR-WF03-01 | State transition | `POST /modules`, `/modules/{id}/actions` | `DRAFT → SUBMITTED → RETURNED → SUBMITTED → RELEASED → ARCHIVE_REQUESTED → ARCHIVED → DRAFT`; approve khi `DRAFT` → `409` |
| [x] TC-WF04-IT01 | FR-WF04-01 | Rejected input | `POST /api/v1/question-bank/questions` | Gửi kèm code tự đặt → `400`, document + `question_bank_identity` không đổi |
| [x] TC-WF04-IT02 | FR-WF04-01 | Missing permission | `POST /questions`, `GET /question-bank` | L&D tạo câu hỏi → `403`; Employee đọc bank → `403`, không lộ câu hỏi |
| [x] TC-WF04-IT03 | FR-WF04-02 | Rejected input | `POST /commands` (`APPROVE`) | Revision cũ → `409`, version giữ `SUBMITTED` |
| [x] TC-WF04-IT04 | FR-WF04-02 | Missing permission | `POST /approve` | Expert bulk approve → `403`, version giữ `SUBMITTED` |
| [x] TC-WF04-IT05 | FR-WF04-03 | Rejected input | `POST /commands` (`REQUEST_RETIRE`) | Câu hỏi chưa publish → `409`, không có request |
| [x] TC-WF04-IT06 | FR-WF04-03 | Missing permission | `POST /commands`, `GET /question-bank` | Peer Expert → `403`; Expert tổ chức khác thấy bank rỗng và nhận `404` |
| [x] TC-WF04-STT01 | TR-WF04-01 | State transition | `POST /questions`, `/commands` | `DRAFT → SUBMITTED → DRAFT (returned) → SUBMITTED → PUBLISHED → successor DRAFT`; `NOT_RETIRED → RETIREMENT_REQUESTED → RETIRED`; approve khi `DRAFT` → `409` |

---

## 3. System test — use case + NFR (13)

Chạy trên stack Docker cô lập `alg-report5-an` (web `8094`, API `18086`), thao tác qua UI bằng Playwright, tài khoản seed Lotus Digital: Expert `dat.le`, peer Expert `hanh.duong`, L&D Manager `ld.manager`, Employee `an.pham` (`@lotus-digital.example.com`). Mỗi workflow một video system test và một video E2E.

| ID | Feature | Flow | Kịch bản | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF03-ST01 | FR-WF03-01 | Main | Expert tạo module mới (title, skill, level, nội dung bài học) và lưu draft | Module xuất hiện trong danh sách ở trạng thái Draft |
| [x] TC-WF03-ST02 | FR-WF03-01 | Exception | Expert lưu module thiếu trường bắt buộc | Form báo lỗi, không tạo module |
| [x] TC-WF03-ST03 | FR-WF03-02 | Main | Expert submit module draft | Trạng thái chuyển sang chờ duyệt |
| [x] TC-WF03-ST04 | FR-WF03-02 | Exception | Expert khác mở module không thuộc mình | Chỉ xem, không có thao tác sửa/submit |
| [x] TC-WF03-ST05 | FR-WF03-03 | Main | L&D mở module đã submit và approve | Module chuyển sang Released |
| [x] TC-WF03-ST06 | FR-WF03-03 | Exception | L&D return module kèm feedback | Module hiển thị "Changes requested" (revision `RETURNED`), Expert thấy feedback |
| [x] TC-WF04-ST01 | FR-WF04-01 | Main | Expert tạo câu hỏi đầy đủ và lưu draft | Câu hỏi có mã `Q-…` ở trạng thái Draft |
| [x] TC-WF04-ST02 | FR-WF04-01 | Exception | Expert submit câu hỏi chưa đầy đủ | Thông báo lỗi, câu hỏi giữ Draft |
| [x] TC-WF04-ST03 | FR-WF04-02 | Main | Expert submit, L&D đánh dấu đã xem rồi approve | Câu hỏi Published |
| [x] TC-WF04-ST04 | FR-WF04-02 | Exception | L&D return kèm lý do | Câu hỏi về Draft, hiển thị lý do |
| [x] TC-WF04-ST05 | FR-WF04-03 | Main | Expert yêu cầu retire, L&D xác nhận | Câu hỏi Retired |
| [x] TC-WF04-ST06 | FR-WF04-03 | Exception | Employee mở trang Question Bank | Bị chặn, không thấy câu hỏi/đáp án |
| [ ] ❌ TC-WF03-NFR01 | NFR-P03 | NFR | Gửi đồng thời các thao tác lưu tiến độ học / trả lời / nộp bài trên stack Docker | Báo cáo median/p95; không 5xx, không bản ghi trùng — **Failed**: 23 lỗi 5xx do deadlock PostgreSQL khi chạy đồng thời (`DEF-WF03-01`); toàn vẹn dữ liệu đạt |

---

## 4. E2E workflow test (2)

- [x] **TC-WF03-E2E01** — Expert tạo module → submit → L&D approve → module Released trong catalog.
- [x] **TC-WF04-E2E01** — Expert tạo câu hỏi → submit → L&D xem và approve → câu hỏi Published trong bank.

---

## 5. Cách chạy

```bash
cd backend
bash mvnw -Dtest=ModuleAuthoringWf03UnitTest,QuestionBankWf04UnitTest,ModuleAuthoringWf03ApiIntegrationTest,QuestionBankWf04ApiIntegrationTest test
```

```bash
cd frontend
npx playwright test --config=playwright.evidence-wf0304.config.ts EVIDENCE-WF03-system-tests EVIDENCE-WF04-system-tests EVIDENCE-WF03-e2e EVIDENCE-WF04-e2e
NFR_LEARNER=duy.vo@lotus-digital.example.com npx playwright test --config=playwright.evidence-wf0304.config.ts EVIDENCE-WF03-nfr
```

---

## 6. Kết quả (Round 1, 2026-12-05)

**47 TC — ✅ Passed 46 · ❌ Failed 1 · ⏳ Pending 0.**

| Nhóm | Số TC | Passed | Failed | Tài liệu |
| :--- | :---: | :---: | :---: | :--- |
| Unit test | 18 | 18 | 0 | [Unit-Test](./Unit-Test/WF-03-04_Unit_Test_Cases.md) |
| API integration | 12 | 12 | 0 | [API-Integration](./API-Integration/WF-03-04_API_Integration_Test_Cases.md) |
| State transition | 2 | 2 | 0 | [State-Transitions](./State-Transitions/WF-03-04_State_Transition_Test_Cases.md) |
| System test | 12 | 12 | 0 | [System-Test](./System-Test/WF-03-04_System_Test_Cases.md) |
| NFR | 1 | 0 | 1 | [NFRs](./NFRs/WF-03_NFR_Test_Cases.md) — defect `DEF-WF03-01` |
| E2E workflow | 2 | 2 | 0 | [E2E-WF-Test](./E2E-WF-Test/WF-03-04_E2E_Workflow_Test_Cases.md) |

- Workbook: [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](./SEP490_Report5_Test_Cases_WF03-04_An.xlsx), [SEP490_Report5_Unit_Test_WF03-04_An.xlsx](./SEP490_Report5_Unit_Test_WF03-04_An.xlsx)
- Evidence: [run-log-2026-12-05.md](../evidence/TC-WF03-04/run-log-2026-12-05.md) (RUN-01 backend 32/32, RUN-02 Playwright 14/15), video, screenshots và surefire trong [evidence/TC-WF03-04](../evidence/TC-WF03-04/)
