# Hướng dẫn làm Report 5 — từ thiết kế test case đến evidence và Excel

Hướng dẫn này mô tả toàn bộ quy trình Report 5 cho **một workflow** (`WF-xx`): thiết kế test case, viết test tự động, chạy test, lưu evidence, rồi điền hai workbook Excel và các file markdown. Ví dụ đã hoàn thành là **WF-01 Organization Onboarding** trong [Hoang/](./Hoang/WF-01_Test_Checklist.md) (59 TC, 59 Passed). Khi làm workflow của mình, hãy mở bản WF-01 bên cạnh để đối chiếu.

Tài liệu được viết để cả người và AI agent đều làm theo được. Mục [11. Prompt mẫu cho AI](#11-prompt-mẫu-cho-ai) có sẵn các prompt để giao từng bước cho AI.

---

## 0. Tổng quan quy trình

| Bước | Việc cần làm | Đầu ra |
| :---: | :--- | :--- |
| 1 | Chốt scope và số lượng TC từ BM04 Review 2 Commitment | Bảng số lượng trong checklist |
| 2 | Inventory code thật của từng feature (class, endpoint, UI) | Danh sách hàm/endpoint/màn hình sẽ test |
| 3 | Thiết kế TC và đặt mã | `WF-xx_Test_Checklist.md` |
| 4 | Viết test tự động (JUnit, MockMvc/Testcontainers, Playwright) | File test trong `backend/src/test` và `frontend/system-tests` |
| 5 | Dựng môi trường và chạy test | Surefire XML, `results-*.json` |
| 6 | Lưu evidence (video, screenshot, run-log) | `evidence/TC-WFxx/` |
| 7 | Điền workbook **Test Cases** | `SEP490_Report5_Test_Cases_WFxx_<Ten>.xlsx` |
| 8 | Điền workbook **Unit Test** | `SEP490_Report5_Unit_Test_WFxx_<Ten>.xlsx` |
| 9 | Sinh file markdown cho từng loại test | `<Ten>/<Loại>/WF-xx_*.md` |
| 10 | Tự kiểm tra trước khi nộp | Checklist ở mục 10 |

Nguyên tắc chung:

- **Test phải chạy thật.** Chỉ ghi `Passed` khi test đã chạy và pass. Test bị block hoặc chưa chạy để `Pending`. Test fail ghi `Failed`, kèm nguyên nhân ở cột Note.
- **Nội dung TC phải khớp với code test.** Procedure, data, expected trong Excel/md phải mô tả đúng những gì test đang làm và assert.
- **Không sửa code nghiệp vụ chỉ để test pass.** Nếu test fail vì nghiệp vụ đã đổi, sửa assert theo hợp đồng mới đã được duyệt, hoặc báo lỗi (Defect).
- **Không reset/xoá database dùng chung.** Chỉ chạy test phá dữ liệu trên stack Docker cô lập (mục 5).
- **Không commit/push** khi chưa được nhóm đồng ý.

---

## 1. Cấu trúc thư mục

Mỗi thành viên có một thư mục riêng trong `report_5`, theo mẫu [Hoang/](./Hoang):

```text
documents/testing/report_5/
├── Report5_Testing_Guide.md                      ← file này
├── SEP490_Test_Case_Allocation.md                ← phân bổ số TC cho từng người
├── <Ten>/
│   ├── WF-xx_Test_Checklist.md                   ← danh sách TC + trạng thái [x]/[ ]
│   ├── SEP490_Report5_Test_Cases_v2.xlsx         ← template (giữ nguyên, không sửa)
│   ├── SEP490_Report5_Test_Cases_Sample.xlsx     ← file mẫu tham khảo
│   ├── SEP490_Report5_Unit_Test_v2.xlsx          ← template unit test
│   ├── SEP490_Report5_Unit_Test_Sample.xlsx      ← file mẫu unit test
│   ├── SEP490_Report5_Test_Cases_WFxx_<Ten>.xlsx ← workbook kết quả (bước 7)
│   ├── SEP490_Report5_Unit_Test_WFxx_<Ten>.xlsx  ← workbook kết quả (bước 8)
│   ├── Unit-Test/          WF-xx_Unit_Test_Cases.md
│   ├── API-Integration/    WF-xx_API_Integration_Test_Cases.md
│   ├── State-Transitions/  WF-xx_State_Transition_Test_Cases.md
│   ├── System-Test/        WF-xx_System_Test_Cases.md
│   ├── NFRs/               WF-xx_NFR_Test_Cases.md (+ báo cáo đo NFR)
│   └── E2E-WF-Test/        WF-xx_E2E_Workflow_Test_Case.md
└── evidence/TC-WFxx/
    ├── videos/             TC-WFxx-system-tests.webm, TC-WFxx-E2E01.webm
    ├── screenshots/        TC-WFxx-STnn-<tag>.png, TC-WFxx-E2E01-<tag>.png
    ├── results-*.json      kết quả Playwright (JSON reporter)
    └── run-log-<yyyy-mm-dd>.md
```

---

## 2. Bước 1 — Chốt scope và số lượng

Lấy từ [BM04 Review 2 Commitment](../../SWP490_R2_BM04_Review2_Commitment_1.docx.md) và [SEP490_Test_Case_Allocation.md](./SEP490_Test_Case_Allocation.md):

- danh sách **mandatory feature** của workflow (`FR-WFxx-01..nn`);
- **main workflow** (`WF-xx`);
- **state transition** (ví dụ `TR-WFxx-01`);
- **NFR** được giao (ví dụ `NFR-P01`).

Công thức tối thiểu (giống sheet **Commitment** của template):

| Loại test | Công thức | WF-01 (8 feature) |
| :--- | :---: | :---: |
| Unit test (Normal + Boundary + Abnormal) | `số feature × 3` | 24 |
| API integration test (rejected input + missing permission) | `số feature × 2` | 16 |
| State transition test (tính vào Integration) | `1 / transition` | 1 |
| System test (main path + alternative/exception flow) | `số feature × 2` | 16 |
| NFR test (tính vào System) | `1 / NFR` | 1 |
| E2E workflow test | `1 / main workflow` | 1 |
| **Tổng** | | **59** |

Tổng này phải bằng con số đã cam kết ở Review 2 (ô `Commitment!D5`).

---

## 3. Bước 2 — Inventory code trước khi thiết kế

Trước khi viết TC, xác định cho **từng feature**:

1. **Hàm nghiệp vụ** để unit test: class trong `backend/src/main/java/com/adaptlearngraph/entities/domain`, `services` hoặc `helper`. Ghi lại **signature thật** (tham số, kiểu trả về, exception, message lỗi nguyên văn).
2. **Endpoint** để test API: controller trong `apis/`. Ghi lại method + path, quyền (role nào được gọi), CSRF, mã lỗi trả về.
3. **Màn hình/luồng UI** để test system: route trên frontend, text của heading/button chính.
4. **Test đã có sẵn**: tìm trong `backend/src/test/java/com/adaptlearngraph/**` và `frontend/system-tests/**`. Ưu tiên dùng lại test đang có nếu nó đúng là kịch bản cần test.

Tập trung vào **chức năng và luồng nghiệp vụ core** của workflow. Không chọn tính năng đã bỏ hoặc không còn dùng (ví dụ WF-01 đã thay toàn bộ TC "copy/import platform catalog" bằng TC "import organization structure").

---

## 4. Bước 3 — Thiết kế test case và đặt mã

### 4.1 Mã test case

| Loại | Mã | Ví dụ |
| :--- | :--- | :--- |
| Unit test | `TC-WFxx-UTnn` | `TC-WF01-UT01` .. `UT24` |
| API integration test | `TC-WFxx-ITnn` | `TC-WF01-IT01` .. `IT16` |
| State transition test | `TC-WFxx-STTnn` | `TC-WF01-STT01` |
| System test | `TC-WFxx-STnn` | `TC-WF01-ST01` .. `ST16` |
| NFR test | `TC-WFxx-NFRnn` | `TC-WF01-NFR01` |
| E2E workflow test | `TC-WFxx-E2Enn` | `TC-WF01-E2E01` |
| Sheet unit test | Function ID của feature | `FR-WF01-01` (không đặt `Function1`, `Function2`) |
| Cột trong sheet unit test | `UTCIDnn` | `UTCID01` (N), `UTCID02` (B), `UTCID03` (A) |

Thứ tự đánh số theo feature: feature 1 có `UT01–UT03`, `IT01–IT02`, `ST01–ST02`; feature 2 có `UT04–UT06`, `IT03–IT04`, `ST03–ST04`; …

### 4.2 Nội dung mỗi loại test

| Loại | Mỗi feature có | Tầng test | Cần kiểm tra |
| :--- | :--- | :--- | :--- |
| **Unit** | 1 Normal, 1 Boundary, 1 Abnormal | Một hàm/class, không DB, không HTTP; dependency là mock/stub | Giá trị trả về, exception + message, thay đổi state |
| **API integration** | 1 rejected input, 1 missing permission | HTTP thật qua MockMvc + DB thật (Testcontainers PostgreSQL/Neo4j) | HTTP status, error body, **DB không bị thay đổi** khi bị từ chối |
| **State transition** | 1 cho mỗi transition được giao | API | Đi đúng chuỗi state; transition sai thứ tự bị từ chối |
| **System** | 1 main path, 1 alternative/exception flow | Toàn bộ hệ thống chạy Docker, thao tác qua UI bằng Playwright | Những gì người dùng thấy trên màn hình + API/DB khi cần |
| **NFR** | 1 cho mỗi NFR | Đo trên stack Docker | Số liệu đo (ví dụ median/p95), số request lỗi |
| **E2E** | 1 cho main workflow | UI, từ đầu đến cuối luồng | Kết quả cuối của cả workflow |

### 4.3 Viết checklist

Tạo `<Ten>/WF-xx_Test_Checklist.md` theo mẫu [WF-01_Test_Checklist.md](./Hoang/WF-01_Test_Checklist.md): bảng số lượng, danh sách TC theo feature, mỗi TC có `[ ]` để đánh dấu khi Passed. **Duyệt checklist với nhóm trước khi viết test.**

---

## 5. Bước 4 — Viết test tự động

### 5.1 Unit test (JUnit 5 + AssertJ + Mockito)

- Vị trí: `backend/src/test/java/com/adaptlearngraph/<package của class>/<Class>Test.java`, ví dụ [SeatAddonPricingTest.java](../../../backend/src/test/java/com/adaptlearngraph/entities/domain/SeatAddonPricingTest.java).
- Mỗi UTCID là một method `@Test` riêng, tên mô tả kịch bản, ví dụ `quotesTheRemainingDaysOfThePeriod`.
- Assert đúng **giá trị trả về** (`isTrue()`, `isEqualTo(155)`), **exception + message nguyên văn** (`hasMessage("Invalid seat quantity or days.")`), và **state** (verify mock store không được gọi khi bị từ chối).
- Không gọi DB, HTTP hay Docker trong unit test.

### 5.2 API integration test (MockMvc + Testcontainers)

- Vị trí: `backend/src/test/java/com/adaptlearngraph/apis/<Feature>ApiIntegrationTest.java`, ví dụ [SubscriptionPlanApiIntegrationTest.java](../../../backend/src/test/java/com/adaptlearngraph/apis/SubscriptionPlanApiIntegrationTest.java), [EmployeeDevelopmentApiIntegrationTest.java](../../../backend/src/test/java/com/adaptlearngraph/apis/EmployeeDevelopmentApiIntegrationTest.java).
- **Rejected input:** gửi dữ liệu sai (thiếu field, sai định dạng, version cũ, thiếu CSRF…) → assert status (`400`/`404`/`409`/`403`), body lỗi, và đọc lại DB để chắc chắn không có gì thay đổi.
- **Missing permission:** gọi bằng role không được phép hoặc tổ chức khác → `401`/`403`, không lộ dữ liệu.
- Docker phải đang chạy vì Testcontainers tự khởi động PostgreSQL/Neo4j.

### 5.3 System test và E2E (Playwright, có quay video)

- Vị trí: `frontend/system-tests/EVIDENCE-WFxx-*.spec.ts`. Config riêng cho workflow, ví dụ [playwright.evidence-wf01.config.ts](../../../frontend/playwright.evidence-wf01.config.ts): `workers: 1`, `fullyParallel: false`, `retries: 0`, JSON reporter ghi vào `documents/testing/report_5/evidence/TC-WFxx/results.json`.
- Mẫu cần copy:
  - [EVIDENCE-WF01-system-tests.spec.ts](../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) — 16 ST trong **một video**;
  - [EVIDENCE-WF01-e2e.spec.ts](../../../frontend/system-tests/EVIDENCE-WF01-e2e.spec.ts) — E2E trong **một video**;
  - [EVIDENCE-WF01-nfr-response-time.spec.ts](../../../frontend/system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts) — NFR đo thời gian phản hồi;
  - helper dùng chung: [evidenceRecorder.ts](../../../frontend/system-tests/evidenceRecorder.ts), [wf01Stack.ts](../../../frontend/system-tests/wf01Stack.ts).
- **Tên test bắt đầu bằng mã TC**, ví dụ `test('TC-WF01-ST01 Guest registers, verifies email and enrolls MFA', …)`. Kết quả trong `results-*.json` được map về Excel nhờ tiền tố này.
- Khai báo mỗi TC bằng `EvidenceCase` gồm `id`, `title`, `preconditions[]`, `expected[]`. Nội dung này hiện trên video, nên viết giống cột Pre-conditions / Expected Results trong Excel.
- Các test trong một file chạy `test.describe.configure({ mode: 'serial' })` và có thể dùng lại dữ liệu của test trước (ví dụ ST12 dùng workspace của ST09). Vì vậy **luôn chạy cả file**, không chạy lẻ một test khi quay video cuối.

Bố cục video bắt buộc (do `EvidenceRecorder` tạo ra, giữ giống các evidence đã có):

| Thành phần | Gọi hàm | Hiển thị |
| :--- | :--- | :--- |
| Khởi động | `EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)` | Mở browser có quay video |
| Thẻ mở đầu | `r.intro('<Tên workflow> — System tests', CASES)` | Danh sách các TC trong video |
| Thẻ section | `r.section(i, TOTAL, CASE, testData[])` | "Section i of n", pre-conditions, test data, expected |
| Caption từng bước | `r.step('Click "Create account"')` | Caption góc dưới bên trái |
| Kết quả đạt | `r.expectedMet(text, [locator], 'TC-WFxx-STnn-<tag>')` | Viền xanh quanh phần tử chứng minh + banner "✔ Expected" + **chụp screenshot** |
| Thẻ PASSED | `r.passed(CASE)` | Thẻ tổng kết trước khi sang TC tiếp theo |
| Kết thúc | `r.finish(path.join(EVIDENCE, 'videos', 'TC-WFxx-system-tests.webm'))` | Ghi file video cuối |

Chỉ gọi `expectedMet` **sau** khi `expect(...)` đã pass, để banner không bao giờ xuất hiện cho kết quả chưa được kiểm chứng. Che (blur) dữ liệu nhạy cảm như setup key, QR TOTP, recovery codes.

### 5.4 NFR

- Có warm-up (ví dụ 5 request), sau đó đo N request cho mỗi endpoint (ví dụ 30), tính median/p95 và số lỗi.
- Ghi báo cáo đo vào `<Ten>/NFRs/TC-WFxx-NFRnn-<tên>.md` kèm file `.json` số liệu thô, theo mẫu [TC-WF01-NFR01-response-time.md](./Hoang/NFRs/TC-WF01-NFR01-response-time.md). Nếu NFR không có ngưỡng cố định, ghi "kết quả quan sát thực tế".

---

## 6. Bước 5 — Dựng môi trường và chạy test

### 6.1 Backend (Unit + API integration + State transition)

Chạy trong `backend` (Docker phải đang chạy cho Testcontainers):

```powershell
# Chạy một class
.\mvnw.cmd -q "-Dtest=SeatAddonPricingTest" "-Dsurefire.failIfNoSpecifiedTests=false" test
# Chạy nhiều class
.\mvnw.cmd -q "-Dtest=SeatAddonPricingTest,SubscriptionPlanApiIntegrationTest" "-Dsurefire.failIfNoSpecifiedTests=false" test
```

Kết quả nằm trong `backend/target/surefire-reports/TEST-*.xml`. Mỗi `<testcase classname=… name=…>` có hoặc không có `<failure>`/`<error>`. Đây là nguồn dữ liệu để điền cột Round 1 trong Excel.

**CI trên GitHub Actions:** workflow [report5-backend-tests.yml](../../../.github/workflows/report5-backend-tests.yml) tự chạy các test backend của cả 4 người. Workflow chạy mỗi khi có push hoặc PR thay đổi `backend/**`, và có thể chạy tay ở tab Actions bằng **Run workflow**. Mỗi workflow nghiệp vụ là một job riêng: WF-01, WF-02, WF-03-04, WF-05. Kết quả theo từng class hiện trong Summary của run. Thư mục `surefire-reports` được tải lên làm artifact `surefire-<WF>` và giữ 14 ngày. Khi thêm hoặc đổi tên class test, cập nhật danh sách `tests:` của workflow tương ứng trong file này. System, E2E và NFR (Playwright) chưa chạy trên CI.

### 6.2 Stack Docker cô lập cho System/E2E/NFR

Dùng **project name riêng và port riêng** để không đụng vào database phát triển của người khác. Ví dụ WF-01 (chạy ở thư mục gốc repo):

```powershell
$env:DB_PASSWORD='subscription-test-only'; $env:NEO4J_PASSWORD='subscription-test-only'
$env:EMAIL_VERIFICATION_ENABLED='true'; $env:REGISTRATION_EMAIL_VERIFICATION_ENABLED='true'
$env:MFA_ENABLED='true'; $env:REGISTRATION_MFA_ENABLED='true'
docker compose -p alg-report5-wf01 -f compose.dev.yml -f compose.subscription-test.yml -f compose.wf01-worker.yml up -d
```

`compose.wf01-worker.yml` là file override tạm (không commit) bật worker xử lý thanh toán/provisioning:

```yaml
services:
  api:
    environment:
      SUBSCRIPTION_WORKER_ENABLED: "true"
```

Stack WF-01 dùng các cổng: web `8092`, API `18084`, Mailpit `8029`, PostgreSQL `15436`. Workflow khác chọn cổng khác để không trùng. Đợi API healthy (`docker ps`) rồi mới chạy Playwright.

Nếu không kéo được image `minio/minio`, xem ghi chú MinIO stub trong [README.md](./README.md#notes-and-limits).

### 6.3 Chạy Playwright

Chạy trong `frontend`:

```powershell
npx playwright install ffmpeg   # chỉ cần một lần, để quay video
$env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'; $env:REGISTRATION_TEST_INBOX_URL='http://127.0.0.1:8029'

# Lúc debug: rút ngắn thời gian dừng của các thẻ
$env:EVIDENCE_PAUSE='200'; npx playwright test --config=playwright.evidence-wf01.config.ts EVIDENCE-WF01-system-tests --reporter=line,json

# Quay video cuối: KHÔNG đặt EVIDENCE_PAUSE (mặc định 3000 ms)
Remove-Item Env:EVIDENCE_PAUSE -ErrorAction SilentlyContinue
npx playwright test --config=playwright.evidence-wf01.config.ts EVIDENCE-WF01-system-tests
Copy-Item ..\documents\testing\report_5\evidence\TC-WF01\results.json ..\documents\testing\report_5\evidence\TC-WF01\results-system-tests.json
```

**Quan trọng:** JSON reporter luôn **ghi đè** `results.json`. Sau mỗi lần chạy, copy ngay sang tên riêng: `results-system-tests.json`, `results-e2e.json`, `results-nfr.json`. Nếu chạy với `--reporter=line` thì không có JSON, khi đó phải ghi tóm tắt console vào run-log.

Tuỳ chọn: `EVIDENCE_HEADED=1` (hiện browser), `EVIDENCE_SLOWMO` (mặc định 300 ms).

Nên báo trạng thái sau mỗi ST xong (screenshot `TC-WFxx-STnn-*.png` mới xuất hiện trong `evidence/TC-WFxx/screenshots` là dấu hiệu ST đó đã qua bước kết quả).

### 6.4 Lỗi thường gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
| :--- | :--- | :--- |
| `429` khi đăng ký | Rate-limit đăng ký sau nhiều lần chạy | Trên **stack cô lập**: `DELETE FROM platform.registration_rate_limit` ở `beforeAll` |
| `expect(dialog).toHaveCount(0)` fail | Dialog Radix ẩn nhưng vẫn ở trong DOM | Dùng `toBeHidden({ timeout: 20_000 })` |
| Checkout/receipt "Loading…" lâu | Worker hoặc máy chậm | Tăng timeout của bước đó (30 s), không tăng toàn cục |
| Fake payOS mất link sau restart | Trạng thái lưu trong bộ nhớ container API | Restart xong tạo lại order, không dùng lại link cũ |
| Docker Desktop tắt giữa chừng | Hết dung lượng `docker_data.vhdx` | Giải phóng dung lượng, chạy lại lệnh `compose up`, chạy lại **cả file** spec |
| Test API fail sau khi người khác đổi nghiệp vụ | Hợp đồng API đã đổi (ví dụ IT11: sửa plan thành *scheduled change*) | Xác nhận hợp đồng mới, sửa assert theo hợp đồng mới; không sửa code nghiệp vụ |

---

## 7. Bước 6 — Lưu evidence

Trong `documents/testing/report_5/evidence/TC-WFxx/`:

| Evidence | Quy ước |
| :--- | :--- |
| Video system test | **Một video** cho tất cả ST: `videos/TC-WFxx-system-tests.webm` |
| Video E2E | **Một video**: `videos/TC-WFxx-E2E01.webm` |
| Screenshot | Tự chụp bởi `expectedMet`: `screenshots/TC-WFxx-STnn-<tag>.png` |
| Kết quả Playwright | `results-system-tests.json`, `results-e2e.json`, `results-nfr.json` |
| Run log | `run-log-<yyyy-mm-dd>.md`: stack, config, bảng các lần chạy (spec, TC, tóm tắt console, link evidence); ghi thêm các lần chạy lại backend |
| NFR | Báo cáo đo trong `<Ten>/NFRs/` (không cần video) |

Mẫu run-log: [run-log-2026-12-04.md](./evidence/TC-WF01/run-log-2026-12-04.md). Không xoá lịch sử chạy cũ; chỉ thêm dòng mới. Sau khi xong, cập nhật bảng của workflow mình trong [README.md](./README.md) (video, số Passed, ngày chạy).

Unit test và API test không cần video; evidence là surefire report + kết quả ghi trong Excel.

---

## 8. Bước 7 — Workbook Test Cases

**Luôn copy từ template** `SEP490_Report5_Test_Cases_v2.xlsx` thành `SEP490_Report5_Test_Cases_WFxx_<Ten>.xlsx`. Không tạo workbook mới từ đầu, không xoá sheet, không đổi công thức có sẵn. **Đóng Excel trước khi dùng script/AI ghi file** (nếu còn file khoá `~$...xlsx` trong thư mục thì Excel vẫn đang mở).

### 8.1 Cover

| Ô | Giá trị |
| :--- | :--- |
| `B4` | Tên project |
| `B5` | `FA26SE267` |
| `F4` | Người tạo |
| `F5` | Issue date (`yyyy-mm-dd`) |
| `F6` | Version (`1.0`) |
| `B7` | Software version = kết quả `git describe --tags --always` lúc chạy test |
| Dòng 11+ | Record of change: ngày, version, item, `A`/`M`/`D`, mô tả, reference |

### 8.2 Commitment

- `D5` = số TC đã cam kết (WF-01: 59).
- Từ dòng 12: mỗi committed item một dòng, cột `A` ID, `B` Kind (`Feature` / `Workflow` / `Transition` / `NFR`), `C` tên, `D` workflow, `E` owner. Ví dụ `FR-WF01-01 | Feature`, `WF-01 | Workflow`, `TR-WF01-01 | Transition`, `NFR-P01 | NFR`.
- Cột `F`–`N` là công thức đếm từ sheet Test Cases: **giữ nguyên**, chỉ copy công thức xuống các dòng mới. `M` (Covered) phải là `Yes` cho mọi item.

### 8.3 Test Cases (sheet chính)

Dữ liệu bắt đầu từ dòng 6, mỗi TC một dòng. Cột:

| Cột | Tên | Cách điền |
| :---: | :--- | :--- |
| A | TC ID | `TC-WFxx-UTnn`… Dòng tiêu đề nhóm cũng ghi ở cột A (xem dưới) |
| B | Test Case Description | Một câu mô tả kịch bản |
| C | Covers | **Đúng một** ID trong sheet Commitment (`FR-WFxx-nn`, `WF-xx`, `TR-WFxx-nn`, `NFR-xxx`) |
| D | Type | Một trong: `Feature: main path`, `Feature: alternative flow`, `Feature: data or rule`, `Feature: exception or permission`, `E2E workflow`, `State transition`, `NFR` |
| E | Workflow | `WF-xx` |
| F | Level | UT → `Component`; IT, STT → `Integration`; ST, E2E, NFR → `System` |
| G | Technique | `Equivalence partitioning`, `Boundary value analysis`, `Use case testing`, `State transition`… |
| H | Related (FR, BR, UC) | ID feature/BR liên quan |
| I | Pre-conditions | Điều kiện trước, ngắn gọn |
| J | Test Case Procedure | Các bước đánh số `1. … 2. …`. UT/IT ghi `<TestClass>.<method>`. **Không** ghi ghi chú/comment Playwright |
| K | Test data | Dữ liệu cụ thể |
| L | Expected Results | Kết quả mong đợi, khớp với assert/`expected[]` |
| M | Auto / Manual | `Auto` nếu có test tự động |
| N | Owner | Tên người phụ trách |
| O, P, Q | Round 1 / Test date / Tester | `Passed`/`Failed`, ngày chạy, `<Tên> (local run)` |
| R–W | Round 2, 3 | Chỉ điền khi chạy lại sau khi sửa lỗi |
| X | Final result | **Công thức** `=IF(LEFT($A6,3)<>"TC-","",IF(U6<>"",U6,IF(R6<>"",R6,IF(O6<>"",O6,"Pending"))))` cho mọi dòng |
| Y | Defect ID | Mã lỗi nếu Failed |
| Z | Note | Đường dẫn file test trong repo + evidence, ví dụ `frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts` / `Evidence: documents/testing/report_5/evidence/TC-WF01/videos/TC-WF01-system-tests.webm` |

Thứ tự dòng (như WF-01): với mỗi feature, một dòng tiêu đề nhóm rồi các TC:

```text
FR-WFxx-01 <tên>: system tests by use case          ← tiêu đề nhóm (chỉ cột A)
  TC-WFxx-ST01, TC-WFxx-ST02
FR-WFxx-01: unit tests of the business rule (Unit Test workbook, sheet FR-WFxx-01)
  TC-WFxx-UT01, UT02, UT03
FR-WFxx-01: API tests of exceptions
  TC-WFxx-IT01, IT02
… lặp lại cho từng feature …
Main workflow WF-xx (end-to-end)      → TC-WFxx-E2E01
State transitions of <entity>         → TC-WFxx-STT01
Non-functional requirements           → TC-WFxx-NFR01
```

Dòng tiêu đề nhóm dùng style tiêu đề của template, **chỉ có giá trị ở cột A** (và công thức cột X). Template có sẵn dữ liệu mẫu ở các dòng đầu (`<Test case 3>`, `F-01`, `Pending`…), nên phải **xoá sạch các cột B–W, Y, Z** của mọi dòng đè lên vùng mẫu. Ô `C3` đếm số TC bằng `COUNTIF($A$6:$A$305,"TC-*")`, nên dòng tiêu đề không được bắt đầu bằng `TC-`.

**Map kết quả vào Round 1:**

- UT/IT/STT: đọc `backend/target/surefire-reports/TEST-*.xml`. TC Passed khi **tất cả** method test được map vào TC đó không có `<failure>`/`<error>`.
- ST/E2E/NFR: đọc `results-*.json`, duyệt `suites[].specs[]`, lấy spec có `title` bắt đầu bằng mã TC; `tests[].results[].status` = `passed` (hoặc `status` của test = `expected`) → `Passed`, ngược lại `Failed`.
- TC chưa chạy để trống cột O → cột X tự hiện `Pending`.

### 8.4 Demo Scenarios

Mỗi main workflow có ít nhất 1 scenario `Main` và 1 `Exception` (ví dụ `DS-01a` = E2E, `DS-01b` = forged payment redirect = ST06). Cột: Scenario ID, Workflow, Type, Preconditions and data, Main steps, Expected result, Presenter, Result on staging (`Passed`/`Failed`/`Pending`), Run date, Evidence (spec + video).

### 8.5 Test Runs

Mỗi lần chạy bộ test một dòng từ dòng 6. `D4` ghi lệnh chạy toàn bộ suite. Ví dụ WF-01:

| Run ID | Scope | Total / Passed / Failed / Skipped | Evidence |
| :--- | :--- | :--- | :--- |
| `RUN-01` | Backend unit + API (Maven) | 41 / 41 / 0 / 0 | `backend/target/surefire-reports` |
| `RUN-02` | Playwright ST01–ST16, E2E01, NFR01 (có video) | 18 / 18 / 0 / 0 | `run-log-<ngày>.md` + video |

Cột C ghi software version giống `Cover!B7`.

### 8.6 Guideline và Test Statistics

Không sửa. Test Statistics tự tính từ các sheet trên; chỉ nhập tay các ô ngưỡng cần thiết theo hướng dẫn trong sheet (cột `D` của các tiêu chí không có công thức).

---

## 9. Bước 8 — Workbook Unit Test

Copy từ template `SEP490_Report5_Unit_Test_v2.xlsx` thành `SEP490_Report5_Unit_Test_WFxx_<Ten>.xlsx`. Tham khảo layout của sheet `Function2` trong [SEP490_Report5_Unit_Test_Sample.xlsx](./Hoang/SEP490_Report5_Unit_Test_Sample.xlsx).

### 9.1 Các sheet

| Sheet | Nội dung |
| :--- | :--- |
| Guideline, Example | Giữ nguyên |
| Cover | Giống workbook Test Cases (Document Code tự sinh `…_Unit Test_v1.0`) |
| Functions | Dòng 6 mô tả môi trường test (Java 21, JUnit 5, AssertJ, Mockito…). Từ dòng 10 mỗi feature một dòng: `No`, Covers (`='FR-WFxx-nn'!C4`), Class Name, Function Name (`='FR-WFxx-nn'!K2`), Function Code (`='FR-WFxx-nn'!C2`), Sheet Name, Description, Pre-Condition |
| Statistics | Mỗi feature một dòng từ dòng 11, toàn bộ là công thức trỏ tới `C2`, `A8`, `C8`, `F8`, `K8`, `L8`, `M8`, `N8` của sheet feature |
| `FR-WFxx-01` … `FR-WFxx-nn` | Mỗi feature một sheet, **đặt tên theo Function ID**. Tạo bằng cách copy sheet `Function1` của template rồi đổi tên |

### 9.2 Phần đầu sheet feature (dòng 1–10)

| Ô | Giá trị |
| :--- | :--- |
| `C2` | Function Code = `FR-WFxx-nn` |
| `K2` | Function Name = **signature thật** của hàm được test, ví dụ `SeatAddonPricing.Rate.of(plans).amount(seats, days) / SeatAddonPricing.validQuantity(seats)` |
| `C3` / `K3` | Created By / Executed By |
| `C4` | Covers: `FR-WFxx-nn; <tên feature>` |
| `C5` | Đường dẫn file test trong repo |
| `C6` | Test requirement: quy tắc nghiệp vụ được kiểm tra |
| Dòng 8 | Công thức đếm (xem 9.4) |
| Dòng 10 | `F10..T10` = `UTCID01..UTCID15`; WF-01 dùng `F` = N, `G` = B, `H` = A |

### 9.3 Ma trận từ dòng 11 — **mỗi loại data một dòng nhãn, mỗi giá trị một dòng**

Cột `A` = section, cột `B` = nhãn con, cột `D` = giá trị, cột `F..T` = dấu `O` nếu UTCID đó dùng giá trị/kết quả trên dòng này. Thứ tự section:

| Section (cột A) | Nhãn (cột B) | Dòng giá trị (cột D) |
| :--- | :--- | :--- |
| `Condition` | `Precondition` | Từng điều kiện trước, mỗi điều kiện một dòng |
| *(tiếp theo trong Condition)* | **Tên từng tham số đầu vào**, ví dụ `seats`, `days`, `total (VND)` | **Mỗi giá trị test một dòng**: `null`, `-1`, `0`, `1`, `50`, `51`… |
| `Confirm` | `Return` | **Giá trị trả về thật của hàm** (xem bảng dưới) |
| | `Exception` | Tên exception, ví dụ `IllegalArgumentException` |
| | `Log / message` | Message nguyên văn trong code, có dấu ngoặc kép |
| | `State change` | Thay đổi state/DB/mock, hoặc `None (…)` |
| `Result` | `Type (N: Normal, A: Abnormal, B: Boundary)` | `N` / `B` / `A` tại cột của từng UTCID |
| | `Passed/Failed` | `P` / `F` |
| | `Executed Date` | `yyyy-mm-dd` |
| | `Defect ID` | Để trống nếu Passed |
| | `TC ID (if counted)` | `TC-WFxx-UTnn` |

Sau mỗi nhóm nhãn để **một dòng trống**. **Không** gộp nhiều tham số vào một ô kiểu `data/data`.

Cách ghi Return theo kiểu trả về:

| Kiểu trả về | Ghi | Ví dụ |
| :--- | :--- | :--- |
| `boolean` | `true` / `false` (kèm điều kiện) | `true (seats = 1, 50)`, `false (seats = 0, 51)` |
| Số | Giá trị cụ thể | `155 (3 seats x 10 days)`, `1 (minimum 1 VND)` |
| `void` | `void` | `void` |
| List / Set | `{a, b, c}` | `{L1:Junior:1, L2:Senior:2}` |
| Object | Tên kiểu + các field quan trọng | `PlanTerms {name = 'Starter', priceVnd = 4900000, durationMonths = 1, employeeSeats = 20}` |
| Ném exception | Ghi ở mục `Exception` + `Log / message`; Return để trống cho UTCID đó | `IllegalArgumentException` / `"Invalid seat quantity or days."` |

Ví dụ sheet `FR-WF01-07` sau khi điền:

```text
Condition | Precondition                         |                                          | O O O
          | plans (price VND / months / seats)   |
          |                                      | 4,900 / 1 / 20; 12,250 / 1 / 50; ...     | O . .
          |                                      | [] (empty)                               | . . O
          | seats                                |
          |                                      | 0                                        | . O O
          |                                      | 1                                        | O O O
          |                                      | 51                                       | . O .
Confirm   | Return                               |
          |                                      | 155 (3 seats x 10 days)                  | O . .
          |                                      | true (seats = 1, 50)                     | . O .
          | Exception                            |
          |                                      | IllegalArgumentException                 | . . O
          | Log / message                        |
          |                                      | "Invalid seat quantity or days."         | . . O
Result    | Type (N: Normal, A: Abnormal, B: Boundary) |                                    | N B A
          | Passed/Failed                        |                                          | P P P
```

### 9.4 Công thức, validation và định dạng

Vì mỗi sheet có số dòng khác nhau, dòng `Result` (gọi là `res`) thay đổi theo sheet. Sau khi điền xong ma trận:

| Ô | Công thức |
| :--- | :--- |
| `A8` (Passed) | `=COUNTIF($F$<res+1>:$T$<res+1>,"P")` |
| `C8` (Failed) | `=COUNTIF($F$<res+1>:$T$<res+1>,"F")` |
| `F8` (Untested) | `=N8-A8-C8` |
| `K8` / `L8` / `M8` (N / A / B) | `=COUNTIF($F$<res>:$T$<res>,"N")`, `"A"`, `"B"` |
| `N8` (Total) | `=COUNTA($F$<res>:$T$<res>)` |

Data validation (list): `F11:T<res-1>` = `"O"`; `F<res>:T<res>` = `"N,A,B"`; `F<res+1>:T<res+1>` = `"P,F"`. Conditional formatting của template cho dòng `Passed/Failed` chuyển về `F<res+1>:T<res+1>`. Dòng `Result` gộp ô `B:E` giống template. Ô cột `D` bật wrap text và tăng chiều cao dòng nếu chữ dài.

Kiểm tra sau khi lưu: sheet Statistics hiện đúng số Passed/Failed/N/A/B cho mọi feature (mở Excel, không có `#REF!`).

---

## 10. Bước 9–10 — Markdown và tự kiểm tra

### 10.1 File markdown

Mỗi folder loại test có một file md liệt kê TC của loại đó, **sinh ra từ Excel** để hai nơi luôn khớp nhau (mẫu: [System-Test/WF-01_System_Test_Cases.md](./Hoang/System-Test/WF-01_System_Test_Cases.md), [Unit-Test/WF-01_Unit_Test_Cases.md](./Hoang/Unit-Test/WF-01_Unit_Test_Cases.md)):

- Gộp theo feature: bảng tổng quan đầu file (feature, số TC, Passed/Failed/Pending), sau đó mỗi feature một mục `### FR-WFxx-nn — <tên>`.
- Mỗi TC có: ID, mô tả, pre-conditions, procedure, test data, expected, kết quả Round 1, ngày chạy, file test, evidence.
- Unit test md hiển thị ma trận giống sheet Excel (section / nhãn / giá trị / dấu O theo UTCID).
- Cập nhật `[x]` trong checklist và README trong từng folder.

### 10.2 Checklist trước khi nộp

- [ ] Tổng TC trong `Test Cases!C3` bằng số đã cam kết trong `Commitment!D5`.
- [ ] Mọi committed item có `Covered = Yes` trong sheet Commitment.
- [ ] Mọi dòng TC có cột `C` Covers hợp lệ, cột `D` Type và `F` Level đúng giá trị cho phép.
- [ ] Không còn dữ liệu mẫu của template (`<Test case …>`, `F-01`, `TR-01`, `NFR-01`, `Pending` trên dòng tiêu đề).
- [ ] Cột `J` Procedure không có comment/ghi chú Playwright.
- [ ] Kết quả Round 1 lấy từ lần chạy thật (surefire XML / `results-*.json` / run-log); ngày chạy đúng.
- [ ] Sheet unit test đặt tên theo Function ID; `K2` là signature thật; mỗi tham số có dòng nhãn, mỗi giá trị một dòng; Return là giá trị trả về thật.
- [ ] Công thức dòng 8 và data validation trỏ đúng dòng `Result` của từng sheet; Statistics không lỗi.
- [ ] Có 1 video cho tất cả ST và 1 video E2E; screenshot đặt tên theo mã TC; run-log đã cập nhật.
- [ ] File md đã sinh lại sau lần cập nhật Excel cuối cùng; checklist và [README.md](./README.md) đã cập nhật.
- [ ] Đã dừng stack Docker cô lập nếu không còn dùng (`docker compose -p <project> down`, **không** thêm `-v` nếu muốn giữ dữ liệu).

---

## 11. Prompt mẫu cho AI

Thay `<…>` bằng thông tin của mình. Giao từng bước, kiểm tra kết quả rồi mới sang bước tiếp theo.

**Bước 1–3 — Lập checklist**

```text
Đọc documents/testing/report_5/Report5_Testing_Guide.md và bộ mẫu WF-01 trong documents/testing/report_5/Hoang.
Tôi phụ trách <WF-xx tên workflow>, các feature <FR-WFxx-01..nn>, transition <TR-…>, NFR <NFR-…>, tổng <N> TC theo BM04.
Hãy inventory code thật (class, signature, endpoint, màn hình) cho từng feature, rồi tạo
documents/testing/report_5/<Ten>/WF-xx_Test_Checklist.md theo đúng cấu trúc của WF-01_Test_Checklist.md.
Chỉ chọn chức năng và luồng nghiệp vụ core. Liệt kê trước để tôi duyệt, chưa viết test.
```

**Bước 4 — Viết test**

```text
Theo checklist đã duyệt, viết unit test (JUnit 5/AssertJ/Mockito) và API integration test (MockMvc + Testcontainers)
cho <FR-…>, theo mục 5 của Report5_Testing_Guide.md. Mỗi UTCID một method. Không sửa code trong backend/src/main.
Chạy bằng .\mvnw.cmd -q "-Dtest=<Class>" "-Dsurefire.failIfNoSpecifiedTests=false" test và báo kết quả.
```

```text
Viết frontend/system-tests/EVIDENCE-WFxx-system-tests.spec.ts và EVIDENCE-WFxx-e2e.spec.ts theo mẫu
EVIDENCE-WF01-system-tests.spec.ts / EVIDENCE-WF01-e2e.spec.ts, dùng EvidenceRecorder (intro, section, step,
expectedMet, passed, finish). Tên test bắt đầu bằng mã TC. Một video cho tất cả ST, một video cho E2E.
Debug với EVIDENCE_PAUSE=200 trên stack Docker cô lập, báo trạng thái sau mỗi ST.
```

**Bước 5–6 — Chạy và lưu evidence**

```text
Chạy lại toàn bộ backend test đã map và quay video cuối (không đặt EVIDENCE_PAUSE).
Sau mỗi lần chạy Playwright copy results.json thành results-<loại>.json.
Cập nhật evidence/TC-WFxx/run-log-<ngày>.md và bảng WF-xx trong documents/testing/report_5/README.md.
```

**Bước 7–9 — Excel và markdown**

```text
Tôi đã đóng Excel. Theo mục 8–10 của Report5_Testing_Guide.md, copy template v2 thành
SEP490_Report5_Test_Cases_WFxx_<Ten>.xlsx và SEP490_Report5_Unit_Test_WFxx_<Ten>.xlsx và điền đầy đủ bằng openpyxl
(giữ style, công thức, data validation của template). Kết quả Round 1 lấy từ backend/target/surefire-reports
và evidence/TC-WFxx/results-*.json. Sau đó sinh các file md trong <Ten>/<Loại>/ từ Excel.
Cuối cùng chạy checklist mục 10.2 và báo số Passed / Failed / Pending.
```
