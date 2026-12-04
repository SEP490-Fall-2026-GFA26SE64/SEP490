# WF-02 Target Role & Competency Ontology Management — Danh sách test cần thực hiện

- **Thành viên:** Nguyễn Anh Khôi (`SE192491`)
- **Workflow:** `WF-02` — Target Role & Competency Ontology Management (Competencies → Micro-skills & Prerequisites → Target Roles & Versioning → Ontology Knowledge Graph)
- **State path chính:** `TargetRole`: `DRAFT → SENT → SUBMITTED → REJECTED → SUBMITTED → PUBLISHED → UNPUBLISHED → Next Version DRAFT`
- **Nguồn:** [BM04 Review 2 Commitment](../../../SWP490_R2_BM04_Review2_Commitment_1.docx.md), [Test Case Allocation](../SEP490_Test_Case_Allocation.md)
- **Tổng:** **31 test cases**

| Loại test | Công thức | Số lượng | ID |
| :--- | :---: | :---: | :--- |
| Unit test | `4 × 3` | 12 | `TC-WF02-UT01` .. `TC-WF02-UT12` |
| API integration test | `4 × 2` | 8 | `TC-WF02-IT01` .. `TC-WF02-IT08` |
| State transition test (tính vào API integration) | `1` | 1 | `TC-WF02-STT01` |
| System test (use case) | `4 × 2` | 8 | `TC-WF02-ST01` .. `TC-WF02-ST08` |
| NFR test (tính vào System) | `1` | 1 | `TC-WF02-NFR01` |
| E2E workflow test | `1` | 1 | `TC-WF02-E2E01` |

Quy ước: **N** = Normal, **B** = Boundary, **A** = Abnormal. `[x]` = đã chạy và Passed, `[ ] ❌` = Failed. Nội dung chi tiết của từng TC (đúng với test đã cài) nằm trong các file md ở folder tương ứng và trong workbook.

---

## 1. Unit test (12)

Mỗi feature có 1 Normal, 1 Boundary, 1 Abnormal. Test ở tầng `services` / `entities.domain` với test double cho repository/store.

### FR-WF02-01 — Competencies Management (`CompetencyService`, `CompetencyRecord`)

- [x] **TC-WF02-UT01 (N)** — `createCompetency` với code duy nhất, name, description và danh sách `skillIds` hợp lệ → tạo `CompetencyRecord`, liên kết micro-skill và lưu vào repository.
- [x] **TC-WF02-UT02 (B)** — `createCompetency` / `updateCompetency` với độ dài name/description tại đúng biên (`2` và `128` ký tự) và code rỗng (tự sinh mã) → xử lý hợp lệ.
- [x] **TC-WF02-UT03 (A)** — `createCompetency` trùng code ném `DuplicateCompetencyException`; `deleteCompetency` khi đang liên kết micro-skill/role ném `IllegalStateException`; store không bị thay đổi.

### FR-WF02-02 — Micro-skills Management & Prerequisites (`MicroSkillService`, `MicroSkill`)

- [x] **TC-WF02-UT04 (N)** — `createMicroSkill` / `updateMicroSkill` với competency cha, mã hợp lệ và prerequisite kèm required knowledge level → lưu `MicroSkill` với prerequisite đúng.
- [x] **TC-WF02-UT05 (B)** — `searchMicroSkills` không ràng buộc status và kiểm tra độ dài biên của code/title (`2` và `128` ký tự) → trả về đầy đủ danh sách phù hợp.
- [x] **TC-WF02-UT06 (A)** — `createMicroSkill` trùng code ném `DuplicateMicroSkillException`; `deleteMicroSkill` đang được Target Role sử dụng ném `MicroSkillInUseException`; prerequisite tạo chu trình bị từ chối.

### FR-WF02-03 — Target Roles Management & Versioning (`TargetRoleService`, `OrganizationTargetRoleApplicationService`, `TargetRole`)

- [x] **TC-WF02-UT07 (N)** — `createTargetRole` tạo role `DRAFT` với các level có thứ tự và gán Expert; `updateTargetRole` cấu hình `SENT → SUBMITTED → PUBLISHED` và tạo successor draft v1.1.
- [x] **TC-WF02-UT08 (B)** — `updateTargetRole` kiểm tra độ dài `rejectionReason` tại đúng biên (`2` và `500` ký tự được chấp nhận; `1` và `501` ký tự bị từ chối).
- [x] **TC-WF02-UT09 (A)** — Publish role `SUBMITTED` khi còn level thiếu competency/micro-skill ném `IncompleteRoleRequirementsException`; sửa trực tiếp role `PUBLISHED` hoặc gán expert không hợp lệ bị từ chối.

### FR-WF02-04 — Ontology Knowledge Graph Playground (`TargetRoleGraphService`, `TargetRoleGraphQuery`)

- [x] **TC-WF02-UT10 (N)** — `getTargetRoleGraph` trả về đầy đủ node (`TargetRole`, `RoleLevel`, `Competency`, `MicroSkill`) và cạnh (`HAS_LEVEL`, `REQUIRES`, `PREREQUISITE`) thuộc organization.
- [x] **TC-WF02-UT11 (B)** — `getTargetRoleGraph` với role chưa có competency/skill hoặc `roleId` không tồn tại → trả về graph rỗng/Optional.empty hợp lệ, không lỗi.
- [x] **TC-WF02-UT12 (A)** — Truy vấn graph với `organizationId` khác tenant hoặc `roleId` null/rỗng → bị từ chối / không rò rỉ node của tổ chức khác.

---

## 2. API integration test (9)

Mỗi feature: 1 test **rejected input** + 1 test **missing permission**. Chạy bằng Spring MockMvc + Testcontainers (PostgreSQL/Neo4j thật), kiểm tra HTTP status, error body và DB/Neo4j không bị thay đổi.

| ID | Feature | Loại | Endpoint | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF02-IT01 | FR-WF02-01 | Rejected input | `POST/DELETE /api/v1/organizations/{orgId}/competencies` | Trùng code hoặc xóa competency đang có micro-skill → `409 Conflict`, Neo4j giữ nguyên |
| [x] TC-WF02-IT02 | FR-WF02-01 | Missing permission | `POST/PUT/DELETE /api/v1/organizations/{orgId}/competencies` | Gọi bằng `EMPLOYEE` hoặc chưa đăng nhập → `401`/`403`, không thay đổi dữ liệu |
| [x] TC-WF02-IT03 | FR-WF02-02 | Rejected input | `POST/DELETE /api/v1/organizations/{orgId}/micro-skills` | Trùng code hoặc xóa skill đang dùng trong role → `409 Conflict`; payload sai → `400` |
| [x] TC-WF02-IT04 | FR-WF02-02 | Missing permission | `POST/PUT/DELETE /api/v1/organizations/{orgId}/micro-skills` | `X-User-Role: EMPLOYEE` → `403 Forbidden`, DB/Neo4j không đổi |
| [x] TC-WF02-IT05 | FR-WF02-03 | Rejected input | `POST/PUT /api/v1/organizations/{orgId}/target-roles` | Trùng code/version → `409`; publish thiếu per-level skill → `400`/`422`; feedback < 2 ký tự → `400` |
| [x] TC-WF02-IT06 | FR-WF02-03 | Missing permission | `POST/PUT/DELETE /api/v1/organizations/{orgId}/target-roles` | `EMPLOYEE` tạo/publish hoặc Expert không được gán sửa role → `403 Forbidden` |
| [x] TC-WF02-IT07 | FR-WF02-04 | Rejected input | `GET /api/v1/organizations/{orgId}/target-roles/{roleId}/graph` | `roleId` không tồn tại → `404 Not Found` |
| [x] TC-WF02-IT08 | FR-WF02-04 | Missing permission | `GET /api/v1/organizations/{orgId}/target-roles/{roleId}/graph` | Truy cập cross-organization hoặc không có quyền → `403`/`404`, không lộ node |
| [x] TC-WF02-STT01 | State transition | `TR-WF02-01` | `POST/PUT /api/v1/organizations/{orgId}/target-roles` | `DRAFT → SENT → SUBMITTED → REJECTED → SUBMITTED → PUBLISHED → UNPUBLISHED → Next Version DRAFT`; nhảy cóc `DRAFT → PUBLISHED` hoặc sửa trực tiếp `PUBLISHED` bị từ chối |

---

## 3. System test — use case + NFR (9)

Mỗi feature: 1 **main path** + 1 **alternative/exception flow**, chạy trên hệ thống Docker Compose đầy đủ bằng Playwright (`EvidenceRecorder`).

### Use-case test (8)

| ID | Feature | Flow | Kịch bản | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF02-ST01 | FR-WF02-01 | Main | Expert tạo mới và chỉnh sửa Competency trên trang Ontology | Modal đóng, toast thành công, Competency mới/cập nhật hiển thị trong danh sách |
| [x] TC-WF02-ST02 | FR-WF02-01 | Exception | Expert xóa Competency chưa liên kết (thành công) và thử xóa Competency đang có Micro-skill | Competency rỗng bị xóa; Competency đang liên kết bị chặn và hiện toast lỗi |
| [x] TC-WF02-ST03 | FR-WF02-02 | Main | Expert tạo Micro-skill gắn Competency, thêm prerequisite kèm knowledge level và tìm kiếm không lọc status | Micro-skill và prerequisite hiển thị đúng trong catalog |
| [x] TC-WF02-ST04 | FR-WF02-02 | Exception | Expert thử xóa Micro-skill đang được Target Role sử dụng, sau đó xóa Micro-skill chưa gán | Skill đang dùng bị chặn xóa; skill chưa gán xóa thành công |
| [x] TC-WF02-ST05 | FR-WF02-03 | Main | L&D Manager tạo Target Role & giao Expert → Expert cấu hình skill từng level & submit → L&D Manager approve & publish | Role chuyển `DRAFT → SENT → SUBMITTED → PUBLISHED`, không cho sửa trực tiếp |
| [x] TC-WF02-ST06 | FR-WF02-03 | Alternative | L&D Manager trả về `SUBMITTED` kèm lý do (`REJECTED`) → Expert sửa & resubmit → L&D Manager publish, unpublish và tạo v1.1 `DRAFT` | Lý do trả về hiển thị, v1.0 giữ trạng thái `UNPUBLISHED`, v1.1 tạo ở `DRAFT` |
| [x] TC-WF02-ST07 | FR-WF02-04 | Main | Expert mở Ontology Knowledge Graph Playground, tìm kiếm, zoom/pan/fit và mở rộng node lân cận | Đồ thị vis-network hiển thị node `TargetRole`, `Competency`, `MicroSkill` và lọc/zoom mượt |
| [x] TC-WF02-ST08 | FR-WF02-04 | Alternative | Expert thêm cạnh prerequisite giữa hai Micro-skill và kiểm tra cập nhật trên đồ thị | Cạnh prerequisite mới hiển thị trên Ontology Graph |

### NFR test (1)

| ID | Feature | Loại | Kịch bản | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| [x] TC-WF02-NFR01 | `NFR-P02` | Performance | Đo thời gian thực thi truy vấn đồ thị Neo4j đại diện (Role, Skill, prerequisite, pathway / graph endpoint) | Báo cáo min, median, p95, max và số lỗi trên dataset Neo4j đã ghi nhận |

---

## 4. End-to-end workflow test (1)

| ID | Workflow | Kịch bản | Kết quả mong đợi |
| :--- | :--- | :--- | :--- |
| [x] TC-WF02-E2E01 | `WF-02` | Toàn bộ luồng từ đầu đến cuối: Expert tạo Competency + Micro-skill + prerequisite → L&D Manager tạo Target Role & giao Expert → Expert cấu hình per-level skill & submit → L&D Manager approve & publish → kiểm tra Role đã publish trên Knowledge Graph | Role ở trạng thái `PUBLISHED`, toàn bộ Competency/Micro-skill/Prerequisite liên kết đồng bộ trong Neo4j |
