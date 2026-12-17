# Tổng hợp Business Rules — Phần WF-02 & Ontology (Report 3)

> **Nguồn đối chiếu:** `Report3_Software Requirement Specification(1).docx` (Bảng `Table 7`) và mã nguồn thực tế (`MicroSkillController.java`, `MicroSkillService.java`, `CompetencyController.java`, `CompetencyOntologyPage.tsx`).

---

## 1. Target Role & Quy trình Publication (`BR-37`, `BR-90` – `BR-94`, `BR-101`)

| Mã BR | Nội dung quy tắc |
|---|---|
| **`BR-37`** | Tổ hợp `code` + `version` của Target Role phải duy nhất trong organization (`code` chuẩn hóa uppercase, mặc định `1.0`; bỏ trống sẽ tự sinh mã duy nhất). Mỗi role code chỉ được có **1 bản draft hoặc in-flight revision** tại một thời điểm. |
| **`BR-90`** | Target Role tuân theo vòng đời trạng thái kiểm soát: `DRAFT` → `STAGED` → `SENT` → `SUBMITTED` → `REJECTED` / `PUBLISHED` → `UNPUBLISHED` (tạo mới mặc định `DRAFT`; bỏ trống levels mặc định tạo `Junior`, `Middle`, `Senior`). |
| **`BR-91`** | **Cách ly bản nháp theo người tạo:** L&D Manager không thấy bản draft chưa gửi của Domain Expert; Domain Expert không thấy bản draft của L&D Manager cho đến khi role được chuyển sang `SENT` hoặc `SUBMITTED`. |
| **`BR-92`** | Chỉ được **Publish** Target Role khi đã đủ `role name`, `code`, `member levels`, `competency links` và `required micro-skill knowledge levels`. Publish version mới sẽ thay thế bản active cũ nhưng vẫn giữ lịch sử. |
| **`BR-93`** | Không được xóa role đang `STAGED` hoặc đã bật staffing để bảo toàn dữ liệu nhân sự. L&D Manager chỉ được xóa các role chưa staged. |
| **`BR-94`** | Expert được phân công có thể chỉnh sửa và gửi lại (`SUBMITTED`) role đang ở `SENT` hoặc `REJECTED`; khi L&D trả về `REJECTED` phải ghi nhận lý do reject. `UNPUBLISHED` gỡ role khỏi danh sách chọn của Employee nhưng cho phép tạo bản draft kế tiếp. |
| **`BR-101`** | **Target-Role Graph View (`View Graph`):** Giới hạn đúng trong organization của người gọi, chỉ trả về các **active micro-skills** được role yêu cầu cùng các **active prerequisites** nối giữa chúng. |

---

## 2. Competency & Micro-Skill Ontology (`BR-95` – `BR-99`)

| Mã BR | Nội dung quy tắc |
|---|---|
| **`BR-95`** | Competency `code` chuẩn hóa uppercase (hoặc tự sinh nếu bỏ trống) và phải duy nhất trong organization ở cả lúc tạo và cập nhật. Quy tắc đạt mặc định của competency là đạt toàn bộ member skills ở level sở hữu. |
| **`BR-96`** | Domain Expert **chỉ được chỉnh sửa competency thuộc đúng Department và Job Position được phân công**. Thao tác sửa chéo department hoặc chéo job position sẽ bị từ chối (`403 Forbidden`). |
| **`BR-97`** | Micro-skill `code` chuẩn hóa uppercase và phải duy nhất trong organization. Chặn mọi thao tác đọc/ghi chéo tenant (**cross-tenant**) ngoài organization của người gọi. |
| **`BR-98`** | Cập nhật cấu hình `learning/evidence provision` (`Module` / `Certificate`) của micro-skill bắt buộc gửi kèm **`expectedVersion`**; request gửi kèm version cũ bị từ chối với lỗi **`409 Conflict`** (*Optimistic Locking*). |
| **`BR-99`** | **Không thể xóa micro-skill** khi đang được tham chiếu bởi bất kỳ active target-role requirement, prerequisite relationship hoặc learning module outcome nào. |

---

## 3. Skill Prerequisites & Đồ thị Tri thức (`BR-38`, `BR-39`, `BR-100`)

| Mã BR | Nội dung quy tắc |
|---|---|
| **`BR-38`** | Micro-skill không thể làm prerequisite cho chính nó ở cùng knowledge level; **thêm hoặc đảo chiều (`Switch Direction`) prerequisite không được tạo vòng lặp (cycle)** trong skill graph. Chỉ tạo/đảo chiều trên prerequisite đang active, tối đa `5,000` active prerequisites mỗi organization. |
| **`BR-39`** | Skill prerequisite ánh xạ theo cặp knowledge level (dependent & prerequisite level — phải nhập đủ cả hai hoặc bỏ trống cả hai). Từ chối quan hệ trùng lặp hoặc cross-tenant / khác owner. |
| **`BR-100`** | **Organization Knowledge Graph View:** Chỉ đọc, giới hạn cho admin tổ chức, dùng `no-store` caching, chỉ hiển thị node `ACTIVE` thuộc organization (loại bỏ cạnh có đầu mút inactive hoặc khác organization để tránh dangling edges). |

---

## 4. Department & Job Position (`BR-86` – `BR-89`)

| Mã BR | Nội dung quy tắc |
|---|---|
| **`BR-86` – `BR-87`** | Department thuộc duy nhất organization tạo nó (`ACTIVE`), liên kết Job Position cùng organization. Khi xóa department sẽ dọn tham chiếu từ memberships, workspace activations, baseline resources, gỡ liên kết job position và xóa node department trên graph. |
| **`BR-88` – `BR-89`** | Chỉ L&D Manager được tạo/sửa/xóa Job Position (`code` ≤ 200 ký tự, `name` ≤ 500, `description` ≤ 4,000). RIASEC profile gồm 6 điểm nguyên (`0–40`); bỏ trống giữ nguyên, gửi 6 null để xóa, nhập thiếu/ngoài phạm vi bị từ chối. |

---

## 5. Điểm Cần Nắm Rõ Khi Hội Đồng Hỏi

### A. Phân biệt `BR-96` vs. `BR-97` (Quyền sửa/xóa khác Department & Job Position)
- **`BR-96` (Competency):** Chặn chặt chẽ theo **Department & Job Position** ở cả Frontend và Backend (`CompetencyController.java` trả `403 Forbidden`).
- **`BR-97` (Micro-Skill):** Quy định tính duy nhất của `code` và cách ly theo **Organization** (Multi-tenant).
- **Thực tế trong code cho Micro-Skill:**
  - **Frontend (`CompetencyOntologyPage.tsx`):** Hàm `isSkillCrossDept(skill)` chặn (ẩn nút Edit/Delete) nếu micro-skill thuộc **Department khác**, nhưng **không** chặn nếu cùng Department mà khác Job Position.
  - **Backend (`MicroSkillController.java` & `MicroSkillService.java`):** Chỉ kiểm tra role `DOMAIN_EXPERT` và `organizationId` — **chưa** kiểm tra `departmentId` hay `jobPositionCode` ở server.

### B. Giải thích `BR-98` (`expectedVersion` — Optimistic Locking)
- **Mục đích:** Tránh tình trạng 2 người cùng mở sửa cấu hình học/kiểm định (`Module` vs `Certificate`) của 1 micro-skill rồi người sau vô tình ghi đè mất thay đổi của người trước.
- **Ví dụ:** Hai tab cùng mở `MS-JAVA-OOP` ở `version = 1`. Tab A lưu trước → DB tăng lên `version = 2`. Tab B bấm lưu với `expectedVersion = 1` → Backend kiểm tra `!Objects.equals(command.expectedVersion(), existing.getVersion())` và trả **`409 Conflict`** (*"Skill changed; reload before configuring outcomes"*).
