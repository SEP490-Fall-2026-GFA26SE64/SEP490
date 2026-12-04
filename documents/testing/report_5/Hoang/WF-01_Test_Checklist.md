# WF-01 Organization Onboarding — Danh sách test cần thực hiện

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding (Guest → đăng ký → chọn gói → thanh toán → provisioning → vào workspace)
- **State path chính:** `Registration`: `EMAIL_PENDING → MFA_PENDING → REGISTERED`
- **Nguồn:** [BM04 Review 2 Commitment](../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md), [Test Case Allocation](../SEP490_Test_Case_Allocation.md)
- **Tổng:** **59 test cases**

| Loại test | Công thức | Số lượng | ID |
| :--- | :---: | :---: | :--- |
| Unit test | `8 × 3` | 24 | `TC-WF01-UT01` .. `TC-WF01-UT24` |
| API integration test | `8 × 2` | 16 | `TC-WF01-IT01` .. `TC-WF01-IT16` |
| State transition test (tính vào API integration) | `1` | 1 | `TC-WF01-STT01` |
| System test (use case) | `8 × 2` | 16 | `TC-WF01-ST01` .. `TC-WF01-ST16` |
| NFR test (tính vào System) | `1` | 1 | `TC-WF01-NFR01` |
| E2E workflow test | `1` | 1 | `TC-WF01-E2E01` |

Quy ước: **N** = Normal, **B** = Boundary, **A** = Abnormal. `[x]` = đã chạy và Passed, `[ ] ❌` = Failed. Nội dung chi tiết của từng TC (đúng với test đã cài) nằm trong các file md ở folder tương ứng và trong workbook.

---

## 1. Unit test (24)

Mỗi feature có 1 Normal, 1 Boundary, 1 Abnormal. Test ở tầng `services` / `entities.domain` với test double cho store, gateway, mail.

### FR-WF01-01 — Register an organization (`RegistrationService`, `Registration`)

- [x] **TC-WF01-UT01 (N)** — Tạo registration với thông tin organization/administrator hợp lệ → lưu registration ở trạng thái `EMAIL_PENDING`, gửi mã xác minh email, slug workspace được reserve.
- [x] **TC-WF01-UT02 (B)** — Xác minh email với mã đúng nhưng ở sát thời điểm hết hạn / gửi lại mã khi đạt đúng giới hạn rate-limit → mã hợp lệ được chấp nhận, lần resend vượt giới hạn bị chặn.
- [x] **TC-WF01-UT03 (A)** — Xác nhận TOTP sai mã hoặc gọi xác nhận MFA khi registration vẫn `EMAIL_PENDING` → bị từ chối, state không đổi, không phát recovery codes.

### FR-WF01-02 — Select a subscription (`SubscriptionCatalogService`, `SubscriptionPlan`, `PlanTerms`)

- [x] **TC-WF01-UT04 (N)** — Liệt kê các plan đang available kèm price, currency, số tháng, số Employee seats; chọn một plan version available → intent lưu đúng plan version bất biến.
- [x] **TC-WF01-UT05 (B)** — Plan version có hiệu lực đúng tại mốc chuyển đổi (scheduled change có hiệu lực đúng thời điểm hiện tại) → hệ thống trả đúng version đang có hiệu lực, không trả version cũ/tương lai.
- [x] **TC-WF01-UT06 (A)** — Chọn plan không tồn tại / đã unavailable, hoặc client gửi kèm price/seat tự đặt → bị từ chối; commercial terms luôn lấy từ server.

### FR-WF01-03 — Pay for a subscription (`PaymentProcessor`, `PaymentOrder`, `SubscriptionPaymentWorker`)

- [x] **TC-WF01-UT07 (N)** — Tạo checkout cho owner đã `REGISTERED` từ plan terms tin cậy; webhook/reconcile báo đã trả đủ → order chuyển sang paid, sinh bước apply payment.
- [x] **TC-WF01-UT08 (B)** — Số tiền thanh toán bằng đúng amount → paid; thiếu 1 đơn vị (partial) → không được coi là paid; gửi lại cùng idempotency key → trả về cùng order, không tạo order/charge mới.
- [x] **TC-WF01-UT09 (A)** — Webhook chữ ký không hợp lệ, trạng thái unknown/failed, hoặc tạo checkout khi đã có order đang pending không được phép thay thế → bị từ chối, không có duplicate charge.

### FR-WF01-04 — Track onboarding and access the workspace (`RegistrationWorkspaceEntryService`, `SubscriptionAccessPolicy`)

- [x] **TC-WF01-UT10 (N)** — Registration đã thanh toán đủ, setup READY, owner có MFA hợp lệ → status trả về đúng và cấp workspace session tại slug đã reserve.
- [x] **TC-WF01-UT11 (B)** — Payment đã verified nhưng provisioning chưa READY (đang xử lý) → status hiển thị đang setup, chưa cho vào workspace.
- [x] **TC-WF01-UT12 (A)** — Người không phải owner hoặc owner thiếu MFA assurance yêu cầu status/workspace entry → bị từ chối; không lộ thông tin registration.

### FR-WF01-05 — Provision organization workspaces (`OrganizationStructureImporter`)

- [x] **TC-WF01-UT13 (N)** — File cấu trúc tổ chức hợp lệ (Departments, Job positions, Roles, Levels) → các sheet được liên kết theo mã không phân biệt hoa/thường, level được sắp theo rank (`L1:Junior:1`, `L2:Senior:2`) để nạp vào workspace mới.
- [x] **TC-WF01-UT14 (B)** — Workbook rỗng hoặc 501 dòng/sheet → bị từ chối (tối đa 500); 99 level → được chấp nhận.
- [x] **TC-WF01-UT15 (A)** — Mã trùng, tham chiếu tới mã không tồn tại, level trùng tên/rank → `OrganizationStructureInvalid` với lỗi chỉ rõ sheet/dòng/cột; không lưu cấu trúc.

### FR-WF01-06 — Manage Platform Organizations, Subscriptions & Monitoring (`SubscriptionPlanApplicationService`, `SubscriptionLifecycleService`, `PlatformFinanceService`)

- [x] **TC-WF01-UT16 (N)** — Platform Administrator cập nhật plan (giá, seats, duration) → tạo scheduled change/version mới, version cũ của subscription đang chạy không bị sửa.
- [x] **TC-WF01-UT17 (B)** — Giá trị biên khi cấu hình plan (seat tối thiểu = 1, duration tối thiểu, price = 0 nếu được phép) và hủy scheduled change ngay trước thời điểm hiệu lực → xử lý đúng.
- [x] **TC-WF01-UT18 (A)** — Suspend workspace không tồn tại, cấu hình plan với giá âm/seat = 0, hoặc actor không phải Platform Administrator → bị từ chối bởi validation/`SubscriptionAccessPolicy`.

### FR-WF01-07 — Manage Organization Users, Departments & Subscriptions (`DepartmentService`, `SubscriptionLifecycleService`)

- [x] **TC-WF01-UT19 (N)** — Organization Administrator tạo/sửa department, gán job position, cập nhật role/profile member → dữ liệu lưu đúng trong phạm vi organization.
- [x] **TC-WF01-UT20 (B)** — Gán Employee seat khi số member đúng bằng giới hạn seat → được phép; thêm 1 member vượt giới hạn → bị chặn; quote seat add-on/renewal tính đúng theo thời gian còn lại của kỳ.
- [x] **TC-WF01-UT21 (A)** — Tạo department trùng tên/mã, xóa department đang có member, giảm seat thấp hơn số seat đang dùng → bị từ chối với lỗi nghiệp vụ.

### FR-WF01-08 — Monitor employee development (`EmployeeDevelopmentReportService`)

- [x] **TC-WF01-UT22 (N)** — Tổng hợp competency profile, skill gap, kết quả assessment, tiến độ học cho từng employee và summary theo department.
- [x] **TC-WF01-UT23 (B)** — Employee chưa có assessment/learning progress, hoặc department không có employee → trả về giá trị rỗng/0 hợp lệ, không lỗi; filter theo department + job position trả đúng tập con.
- [x] **TC-WF01-UT24 (A)** — Yêu cầu report của `accountId` không tồn tại hoặc thuộc organization khác → không trả dữ liệu (not found/forbidden), không rò rỉ cross-tenant.

---

## 2. API integration test (17)

Mỗi feature: 1 test **rejected input** + 1 test **missing permission**. Chạy bằng Spring MockMvc/Testcontainers với Postgres/Neo4j thật, kiểm tra HTTP status, error body và DB không bị thay đổi.

| ID | Feature | Loại | Endpoint | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF01-IT01 | FR-WF01-01 | Rejected input | `POST /api/v1/registration` | Email sai định dạng/thiếu field/slug trùng → `400`/`409`, không tạo registration |
| [x] TC-WF01-IT02 | FR-WF01-01 | Missing permission | `POST /api/v1/registration/email/verify`, `/totp/setup`, `/totp/confirm` | Registration tạo khi đang bypass xác minh → khi bật lại xác minh vẫn phải qua email + TOTP thật; về lại `VERIFY_EMAIL`, chỉ `COMPLETE` sau khi xác minh thật |
| [x] TC-WF01-IT03 | FR-WF01-02 | Rejected input | `POST /api/v1/registration/subscription/orders` | `planVersionId` không tồn tại/unavailable hoặc gửi price tự đặt → `400`/`404`/`409`, không tạo intent |
| [x] TC-WF01-IT04 | FR-WF01-02 | Missing permission | `GET /api/v1/platform/subscription-plans` | Guest/Org Admin gọi API plan của platform → `401`/`403` |
| [x] TC-WF01-IT05 | FR-WF01-03 | Rejected input | `POST /api/v1/payments/payos/webhook` | Payload sai chữ ký/amount không khớp → bị từ chối, order không chuyển sang paid |
| [x] TC-WF01-IT06 | FR-WF01-03 | Missing permission | `POST /api/v1/registration/subscription/orders/{orderId}/reconcile` | Registration khác (không phải owner order) gọi reconcile → `403`/`404` |
| [x] TC-WF01-IT07 | FR-WF01-04 | Rejected input | `POST /api/v1/registration/workspace-session` | Gọi khi payment chưa verified/setup chưa READY → `409`, không cấp session |
| [x] TC-WF01-IT08 | FR-WF01-04 | Missing permission | `GET /api/v1/registration/subscription/current` | Không có registration session → `401`; session của owner khác không xem được |
| [x] TC-WF01-IT09 | FR-WF01-05 | Rejected input | `POST /api/v1/registration/org-structure/validate`, `POST /api/v1/registration` | Thiếu CSRF → `403`; file organization structure sai (2 level cùng rank) → `400` với lỗi sheet `Levels` / dòng 3 / cột `Level rank`, không tạo account; file hợp lệ → lưu structure 5 node |
| [x] TC-WF01-IT10 | FR-WF01-05 | Exception | Payment apply → job import organization structure | Workspace giữ `PROVISIONING` tới khi import structure thành công rồi mới `READY`; import lỗi hết lượt retry → setup `FAILED`, không READY; không có structure → READY ngay |
| [x] TC-WF01-IT11 | FR-WF01-06 | Rejected input | `PUT /api/v1/platform/subscription-plans/{planId}` | Thiếu CSRF → `403`; sửa hợp lệ → `200` dạng scheduled change (revision hiện tại giữ nguyên); version cũ → `409`; price lẻ → `400`, version cũ giữ giá |
| [x] TC-WF01-IT12 | FR-WF01-06 | Missing permission | `PUT /api/v1/platform/workspaces/{organizationId}/suspension` | Org Admin/Employee gọi suspend → `403`, workspace giữ nguyên trạng thái |
| [x] TC-WF01-IT13 | FR-WF01-07 | Rejected input | `POST /api/v1/organizations/{organizationId}/departments` | Tên rỗng/trùng → `400`/`409`; `PUT .../subscription/seat-addons` giảm dưới seat đang dùng → `409` |
| [x] TC-WF01-IT14 | FR-WF01-07 | Missing permission | `PUT /api/v1/organizations/{organizationId}/subscription/members/{membershipId}` | Employee hoặc Org Admin của organization khác → `403` |
| [x] TC-WF01-IT15 | FR-WF01-08 | Rejected input | `GET /api/v1/ld/development/employees/{accountId}` | `accountId` sai định dạng UUID/không tồn tại → `400`/`404` |
| [x] TC-WF01-IT16 | FR-WF01-08 | Missing permission | `GET /api/v1/ld/development/employees` | Employee/không đăng nhập gọi report L&D → `401`/`403` |
| [x] TC-WF01-STT01 | State transition | Registration state | `/email/verify` → `/totp/setup` → `/totp/confirm` | `EMAIL_PENDING → MFA_PENDING → REGISTERED` qua API; gọi `totp/confirm` khi còn `EMAIL_PENDING` → bị từ chối; recovery codes chỉ phát khi tới `REGISTERED` |

---

## 3. System test — use case + NFR (17)

Mỗi feature: 1 **main path** + 1 **alternative/exception flow**, chạy trên hệ thống đầy đủ (Compose: frontend + backend + DB, payOS sandbox/offline stub, mail catcher). UI flow dùng Playwright.

### Use-case test (16)

| ID | Feature | Flow | Kịch bản | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF01-ST01 | FR-WF01-01 | Main | Guest đăng ký organization + admin → nhập mã email → enroll TOTP → lưu recovery codes | "Registration complete", 10 recovery codes hiện một lần, chưa có "Enter workspace" |
| [x] TC-WF01-ST02 | FR-WF01-01 | Alternative | Restart API container rồi reload trang | Resume đúng registration cũ (cùng id, stage, dữ liệu), không tạo account trùng |
| [x] TC-WF01-ST03 | FR-WF01-02 | Main | Guest so sánh các plan và chọn Starter | Mỗi plan có giá, số tháng, seats; dialog "Confirm purchase terms" đúng Starter |
| [x] TC-WF01-ST04 | FR-WF01-02 | Alternative | Chọn Starter → đóng dialog → chọn Growth → tạo order | Dialog chỉ hiện terms Growth; order tạo theo plan Growth |
| [x] TC-WF01-ST05 | FR-WF01-03 | Main | Tạo payment order và mở trang checkout | Chuyển tới `/guest/checkout?order=…`, có Payment details và link "Open payOS checkout" |
| [x] TC-WF01-ST06 | FR-WF01-03 | Exception | Forged success redirect + webhook sai chữ ký → order hết hạn → tạo 1 replacement | "Not activated"; webhook giả `400`; "Unpaid — retry eligible"; đúng 1 replacement, lần 2 → `409` |
| [x] TC-WF01-ST07 | FR-WF01-04 | Main | payOS xác nhận thanh toán → "Enter workspace" | Vào workspace tại `/workspace/<slug>/`, mọi link nằm trong slug |
| [x] TC-WF01-ST08 | FR-WF01-04 | Exception | Mã email hết hạn; session idle > 10 phút | Lỗi "expired", stage giữ `VERIFY_EMAIL`; yêu cầu sign in lại; không vào được workspace |
| [x] TC-WF01-ST09 | FR-WF01-05 | Main | Import organization structure (file template) khi đăng ký → thanh toán → READY | Preview structure; request mang 2 department; workspace READY tại slug riêng |
| [x] TC-WF01-ST10 | FR-WF01-05 | Alternative | Restart API sau khi thanh toán, replay webhook đã ký | Vẫn vào được workspace; webhook replay `200`; payment history = 1 (không cấp trùng) |
| [x] TC-WF01-ST11 | FR-WF01-06 | Main | Platform Admin sửa mô tả Starter → "Schedule change" → huỷ | Version hiện tại giữ nguyên, có "Scheduled change" (revision + 1); huỷ thì terms hiện tại không đổi |
| [x] TC-WF01-ST12 | FR-WF01-06 | Alternative | Platform Admin suspend workspace của ST09 rồi restore | "Suspended", nút Renew bị khoá, API bảo vệ `403`, billing summary `200`; restore thì mở lại |
| [x] TC-WF01-ST13 | FR-WF01-07 | Main | Org Admin mua thêm 2 Employee seats | Báo giá 2 seat theo số ngày; sau thanh toán "Additional seats 2" |
| [x] TC-WF01-ST14 | FR-WF01-07 | Alternative | Org Admin gia hạn subscription (Starter) | "Scheduled subscription period"; Renew bị khoá; payment history = 2; period hiện tại không đổi |
| [x] TC-WF01-ST15 | FR-WF01-08 | Main | L&D Manager lọc employee, reset filter, mở development profile | Chỉ employee của organization; "No employees match these filters"; profile có các tab skill gap/pathway/assessment/achievement |
| [x] TC-WF01-ST16 | FR-WF01-08 | Exception | Employee gọi report L&D và mở trang L&D employee | `GET /api/v1/ld/development/employees` → `403`; không hiển thị dữ liệu |

### NFR test (1)

- [x] **TC-WF01-NFR01 — NFR-P01 Performance (ordinary requests)** — tự động: `frontend/system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts`
  - 5 request warm-up, sau đó 30 request mỗi endpoint: `GET /api/v1/registration/subscription/plans`, `GET /api/v1/registration/current`, `POST /api/v1/registration/org-structure/validate`.
  - Kết quả median / p95 (ms): plans 542.9 / 764.6 · current 602.4 / 870.0 · validate 588.4 / 1098.5 · 0 lỗi. Chi tiết và môi trường: [TC-WF01-NFR01-response-time.md](./NFRs/TC-WF01-NFR01-response-time.md).
  - payOS, email và AI đo riêng, không gộp vào ordinary. Không có ngưỡng latency cố định; báo cáo kết quả quan sát thực tế.

---

## 4. E2E workflow test (1)

- [x] **TC-WF01-E2E01 — WF-01 Organization Onboarding end-to-end** — `frontend/system-tests/EVIDENCE-WF01-e2e.spec.ts`
  1. Đăng ký organization và tài khoản administrator.
  2. Xác minh email bằng mã 6 số từ hộp thư (Mailpit).
  3. Enroll authenticator, xác nhận TOTP và lưu recovery codes.
  4. Chọn Starter và tạo payment order.
  5. Forged success redirect không kích hoạt; payOS xác nhận thanh toán (webhook đã ký).
  6. Chờ READY và vào workspace tại slug của organization.

---

## 5. Evidence

Lưu kết quả thực tế từng test vào folder tương ứng: [Unit-Test](./Unit-Test/README.md), [API-Integration](./API-Integration/README.md), [State-Transitions](./State-Transitions/README.md), [System-Test](./System-Test/README.md), [NFRs](./NFRs/README.md), [E2E-WF-Test](./E2E-WF-Test/README.md). Test bị block không được đánh dấu Passed.

- Video system test (ST01–ST16): [TC-WF01-system-tests.webm](../evidence/TC-WF01/videos/TC-WF01-system-tests.webm)
- Video E2E: [TC-WF01-E2E01.webm](../evidence/TC-WF01/videos/TC-WF01-E2E01.webm)
- Log các lần chạy Playwright: [run-log-2026-12-04.md](../evidence/TC-WF01/run-log-2026-12-04.md)

## 6. Workbook Report 5

- [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](./SEP490_Report5_Test_Cases_WF01_Hoang.xlsx): đủ 59 TC theo template v2 (Commitment, Test Cases, Demo Scenarios, Test Runs).
- [SEP490_Report5_Unit_Test_WF01_Hoang.xlsx](./SEP490_Report5_Unit_Test_WF01_Hoang.xlsx): 8 sheet FR-WF01-01..FR-WF01-08 (đặt tên theo Function ID), mỗi FR 3 UTCID (N/B/A), liên kết `TC-WF01-UT01..UT24`.
- Round 1: **59 Passed · 0 Failed · 0 Pending**. Backend lấy từ surefire (RUN-01); ST/E2E/NFR lấy từ các lần chạy Playwright có quay video (RUN-02).
- TC-WF01-IT11 đã được sửa theo hợp đồng *scheduled change*: sửa plan trả `200`, revision/terms hiện tại giữ nguyên, `scheduled.revision` = revision + 1 (21 seats, có `effectiveFrom`); version cũ (stale) → `409`.
