# WF-03 — NFR Test Case (1)

- **Thành viên:** Nguyễn Trần Việt An
- **Workflow:** `WF-03` — Learning Module management; `WF-04` — Question Bank management
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF03-04_An.xlsx](../SEP490_Report5_Test_Cases_WF03-04_An.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

`NFR-P03` — Performance khi học đồng thời: một learner lưu tiến độ bài học, trả lời và nộp bài kiểm tra cùng lúc; đo thời gian phản hồi, không được có lỗi 5xx, bản ghi trùng hoặc mất dữ liệu.
Được tính trong nhóm system test (6 × 2 + **1** = 13).

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0 (kết quả mới nhất: Round 3; Round 1 và 2 Failed, giữ làm lịch sử)

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF03-NFR01](#tc-wf03-nfr01--nfr-p03-concurrent-lesson-progress-saves-assessment-answers-and-submits-of-one-learner-are-measured-data-stays-consistent) | NFR-P03: concurrent lesson-progress saves, assessment answers and submits of one learner are measured; data stays consistent | `NFR-P03` | NFR | Auto | ❌ Failed |

## 2. Cách chạy

```bash
cd frontend
NFR_LEARNER=duy.vo@lotus-digital.example.com SYSTEM_TEST_BASE_URL=http://127.0.0.1:8094 npx playwright test --config=playwright.evidence-wf0304.config.ts EVIDENCE-WF03-nfr
```

Mỗi lần chạy cần một learner chưa có attempt đang chờ cooldown làm lại (`RETAKE_NOT_YET_AVAILABLE`), nên dùng `NFR_LEARNER` để chọn learner khác.

## 3. Kết quả đo (lần chạy cuối)

- **Thời điểm:** 2026-12-04T20:10:02.193Z (UTC) — learner `duy.vo@lotus-digital.example.com`
- **Môi trường:** Darwin 25.5.0 arm64, Apple M1 × 8, RAM 8 GB, Node v22.16.0, Docker version 29.2.0, build 0b9d198
- **Stack:** docker compose -p alg-report5-an (compose.dev.yml; API with PATHWAY_INITIAL_WORKER_ENABLED=false, WORKSPACE_DEVSEED_ENABLED=false)
- **Báo cáo chi tiết do test sinh ra:** [TC-WF03-NFR01-concurrent-learning.md](./TC-WF03-NFR01-concurrent-learning.md), [TC-WF03-NFR01-results.json](./TC-WF03-NFR01-results.json)

| Thao tác | Mẫu | 2xx | 409 | 5xx / network | Median (ms) | p95 (ms) | Max (ms) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P1 progress only · PUT lesson progress | 60 | 60 | 0 | **0** | 376 | 733.9 | 768.3 |
| P2 answers only · POST answer | 40 | 22 | 18 | **0** | 60 | 78.5 | 83 |
| P3 mixed · PUT lesson progress | 60 | 41 | 0 | **19** | 1267.4 | 4474.8 | 5380.6 |
| P3 mixed · POST answer | 110 | 53 | 53 | **4** | 78.3 | 2180.9 | 5852.7 |
| Submit · POST submit | 3 | 3 | 0 | **0** | 67.9 | 76.8 | 76.8 |

| Đối soát PostgreSQL | Thực tế | Mong đợi | Kết quả |
| :--- | ---: | ---: | :---: |
| Dòng `learning_lesson_progress` của 3 module | 3 | 3 | ✅ |
| Khoá progress bị trùng | 0 | 0 | ✅ |
| Dòng `rule_assessment_answer` | 30 | 30 | ✅ |
| Vị trí câu trả lời bị trùng | 0 | 0 | ✅ |
| Round có > 1 trạng thái được nhận | 0 | 0 | ✅ |
| Revision attempt sau khi trả lời | 31 | 31 | ✅ |
| Attempt `FINALIZED` | 1 | 1 | ✅ |
| `rule_assessment_group_result` | 10 | 10 | ✅ |

3 lần submit đồng thời cùng một `Idempotency-Key`: 200, 200, 200.

## 4. Kết luận và defect

**Round 1: ❌ Failed — `DEF-WF03-01`.** Tính toàn vẹn dữ liệu đạt (không trùng, không mất, đúng một attempt `FINALIZED`), nhưng khi lưu tiến độ học và trả lời bài kiểm tra **cùng lúc** (P3), API trả về HTTP 500 / 503 `DEPENDENCY_UNAVAILABLE`. Mỗi workload chạy riêng (P1, P2) không có lỗi nào.

- **Hiện tượng:** PostgreSQL báo `deadlock detected` (SQLState `40P01`); Spring chuyển thành `CannotAcquireLockException`.
- **Nguyên nhân (phân tích lại từ log và code, 2026-12-07):** đảo thứ tự khoá giữa các transaction của cùng một learner.
  - Advisory lock trong vòng chờ là `AB-ATTEMPT-ACTOR-V1` của learner. Đã xác nhận bằng `hashtextextended(...)` trên DB của stack: khớp đúng khoá `[567595334,112213158]` trong log.
  - Luồng trả lời (`POST /employee/baseline-attempts/{id}/answers` → `AdaptiveAttemptAnswerService.answer` → `AdaptiveAttemptJpa.scoped`) lấy advisory lock đó **trước**. Sau đó nó mới khoá dòng `platform.account` (`SELECT … FOR UPDATE`), khi xác thực lại `requireEmployee()` bên trong transaction.
  - Các transaction khác của cùng learner (xác thực workspace, luồng lưu tiến độ qua `JpaModuleAuthoringAdapter.transaction`) khoá dòng account **trước**. Vì vậy chúng tạo vòng chờ với luồng trả lời.
  - Log không có stack trace, nên chưa xác định được chính xác transaction nào ở phía bên kia vòng chờ.
- **Bằng chứng:** [nfr01-api-deadlock-log-final-run.txt](../../../../../documents/testing/report_5/evidence/TC-WF03-04/nfr01-api-deadlock-log-final-run.txt) (lần chạy cuối), [nfr01-api-deadlock-log.txt](../../../../../documents/testing/report_5/evidence/TC-WF03-04/nfr01-api-deadlock-log.txt) (các lần chạy trước); [lần chạy 1](./TC-WF03-NFR01-concurrent-learning-run1.md) cũng Failed.
- **Sửa (2026-12-07):**
  1. Mọi transaction của learner khoá dòng account **trước** mọi advisory lock: `PostgresAdvisoryLocks.lockAccount`, gọi đầu `AdaptiveAttemptJpa.scoped` và `CurrentRoleSelectionStore.transaction`. `JpaModuleAuthoringAdapter.transaction` vốn đã theo thứ tự này.
  2. Thêm `DeadlockRetry`: transaction ngoài cùng tự chạy lại tối đa 3 lần (chờ ngẫu nhiên) khi bị PostgreSQL chọn làm nạn nhân deadlock (`40P01`).

**Round 2 (2026-12-07, bản build đã sửa): ❌ Failed. `DEF-WF03-01` đã hết, nhưng có phát hiện mới.**

| Lần chạy | Learner | Deadlock trong log API | 5xx ở P3 | Nguyên nhân 5xx | Toàn vẹn dữ liệu |
| :--- | :--- | ---: | :--- | :--- | :--- |
| [Run 1](./TC-WF03-NFR01-concurrent-learning-round2-run1.md) | `chi.truong` | 0 | 1/110 POST answer | HikariCP hết kết nối (10/10 bận, chờ > 5 s) | Đạt |
| [Run 2](./TC-WF03-NFR01-concurrent-learning-round2-run2.md) | `duy.vo` | 0 | 1/60 PUT progress | HikariCP hết kết nối (10/10 bận, chờ > 5 s) | Đạt |

- So với Round 1 (19 + 4 lỗi 5xx đều do deadlock), lỗi deadlock **không còn xuất hiện**.
- Lỗi còn lại là phát hiện mới, ghi thành `DEF-WF03-02` (đã sửa, xem Round 3): khi một learner bắn khoảng 17 request đồng thời, các request xếp hàng chờ khoá dòng account của learner đó trong lúc **vẫn giữ kết nối DB**. Pool 10 kết nối (`application.yml`: `maximum-pool-size: 10`, `connection-timeout: 5000`) bị dùng hết, và request chờ quá 5 s thì nhận 5xx.
- Bằng chứng: [nfr01-round2-run1-api-log.txt](../../evidence/TC-WF03-04/nfr01-round2-run1-api-log.txt), [nfr01-round2-run2-api-log.txt](../../evidence/TC-WF03-04/nfr01-round2-run2-api-log.txt).

**Sửa `DEF-WF03-02` (2026-12-07, hướng B: thu hẹp khoá của học viên):**
- Thêm `ModuleAuthoringPort.learnerTransaction(moduleId, work)`. Thứ tự khoá: account, rồi advisory lock theo học viên + module (`{org}:module-learning:{learner}:{module}`). Học viên **không còn lấy khoá `{org}:module-authoring` của cả tổ chức**.
- Thêm `ModuleAuthoringPort.share(...)`: học viên đọc document module bằng `FOR SHARE` thay cho `FOR UPDATE`. Nhiều học viên đọc cùng lúc được; Expert ghi vào module đó (`FOR UPDATE`) vẫn phải chờ, nên các kiểm tra như `referenced()` vẫn an toàn.
- Áp dụng cho `ModuleAuthoringService.learning/learningPreview`, `LearningContentService.view/progress/switchVersion/issue`, `SkillLearningService.start` và hàm kiểm tra quyền học trong `ModuleAuthoringConfiguration`. Các thao tác soạn, duyệt và phân công của Expert/Manager giữ nguyên khoá cả tổ chức.

**Round 3 (2026-12-07, bản build hướng B): ✅ Passed.**

| Lần chạy | Learner | Deadlock / hết kết nối trong log | 5xx | p95 PUT progress P1 / P3 (ms) | p95 POST answer P3 (ms) | Toàn vẹn dữ liệu |
| :--- | :--- | :--- | ---: | :--- | ---: | :--- |
| [Run 1](./TC-WF03-NFR01-concurrent-learning-round3-run1.md) | `bao.ho` | 0 / 0 | 0 | 8488 / 2668 (API vừa khởi động) | 2445 | Đạt |
| [Run 2](./TC-WF03-NFR01-concurrent-learning-round3-run2.md) | `an.pham` | 0 / 0 | 0 | 2867 / 1953 | 2216 | Đạt |

- So với Round 2 (p95 PUT progress P3 khoảng 12 000 ms, có lỗi hết kết nối), thời gian chờ giảm rõ và không còn 5xx.
- Bằng chứng: [nfr01-round3-run1-api-log.txt](../../evidence/TC-WF03-04/nfr01-round3-run1-api-log.txt), [nfr01-round3-run2-api-log.txt](../../evidence/TC-WF03-04/nfr01-round3-run2-api-log.txt).

## 3. Chi tiết test case

### TC-WF03-NFR01 — NFR-P03: concurrent lesson-progress saves, assessment answers and submits of one learner are measured; data stays consistent

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `NFR-P03` |
| Loại | NFR |
| Level | System |
| Kỹ thuật | Other |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF03-nfr-concurrent-learning.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF03-nfr-concurrent-learning.spec.ts) |
| Round 1 | ❌ Failed (2026-12-05, Nguyễn Trần Việt An (local run)) |
| Round 2 | ❌ Failed (2026-12-07, Nguyễn Trần Việt An (local run)): hết deadlock, còn 1 lỗi 5xx do hết kết nối DB |
| Round 3 | ✅ Passed (2026-12-07, Nguyễn Trần Việt An (local run)): sau khi sửa `DEF-WF03-02`, 2/2 lần chạy không có 5xx |
| Defect ID | `DEF-WF03-01` |
| Evidence | documents/testing/report_5/An/NFRs/TC-WF03-NFR01-concurrent-learning.md; API log documents/testing/report_5/evidence/TC-WF03-04/nfr01-api-deadlock-log-final-run.txt |

**Pre-conditions**

Isolated Docker stack alg-report5-an (web :8094, API :18086); learner of Lotus Digital with released modules and an open baseline attempt

**Procedure**

1. P1: 60 PUT lesson-progress requests over 3 modules, 12 in flight.
2. P2: 8 questions × 5 concurrent POST answer (3 retries with one Idempotency-Key + 2 competing keys).
3. P3: progress PUTs and answer POSTs at the same time.
4. 3 concurrent submits with one shared key.
5. Reconcile learning_lesson_progress, rule_assessment_answer, rule_assessment_attempt and rule_assessment_group_result.

**Test data**

1 learner; 3 modules; 30 open questions; pool 12

**Expected result**

No 5xx; at most one accepted state per answer round; no duplicate progress or answer rows; one FINALIZED attempt with one group result per group; median / p95 reported

---
