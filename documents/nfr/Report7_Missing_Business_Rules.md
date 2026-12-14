# Report 7 – Business Rules còn thiếu (Phần III, Table 17)

Phạm vi: đối chiếu Table 17 (BR-01 → BR-117) của `local/Report7_Final Project Report.docx` với Use Case, Functional Requirements, màn hình và code backend/frontend hiện tại (rà 2 lần, lần 2 quét toàn bộ thông điệp validation trong `backend/src/main/java`).

- **Ngoài phạm vi:** chức năng research (benchmark RQ1–RQ3) và demo reset.
- Đánh số đề xuất tiếp theo từ **BR-118**.
- Mục ghi **(cần xác nhận)** là chưa tìm thấy giá trị hoặc ngữ cảnh rõ ràng trong code.
- Đường dẫn code tính từ `backend/src/main/java/com/adaptlearngraph/` nếu không ghi khác.

## A. Tài khoản & xác thực

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-118 | Đăng ký bắt buộc đồng ý Terms of Use và Privacy Policy. Country (nếu nhập) phải là mã quốc gia ISO hợp lệ. | `services/RegistrationApplicationService.java:42`, `entities/domain/RegistrationFields.java` (`COUNTRIES`) |
| BR-119 | Link reset password chỉ dùng một lần, hết hạn sau 15 phút. Phản hồi khi yêu cầu reset không tiết lộ email có tồn tại tài khoản hay không. | UC 14–15, `services/PasswordResetService.java:89` |
| BR-120 | Đổi mật khẩu phải nhập mật khẩu hiện tại; mật khẩu mới phải khác mật khẩu hiện tại và theo quy tắc 12–128 ký tự; các phiên đăng nhập khác của tài khoản bị thu hồi. | UC 3; thông điệp "Current password is required.", "New password must be different from your current password." |
| BR-121 | Link kích hoạt tài khoản (invitation) chỉ dùng một lần và có thời hạn. Gửi lại invitation làm link cũ mất hiệu lực; chỉ gửi lại cho invitee ở trạng thái pending, failed hoặc expired. Mỗi invitation chỉ mang đúng một role. | UC 12, 31; `repository/JpaMemberActivationAdapter.java:147` — **(cần xác nhận thời hạn)** |
| BR-122 | Phiên đầy đủ có hiệu lực 12 giờ; phiên tạm (chưa hoàn tất MFA) có hiệu lực 10 phút. | `services/WorkspaceAuthenticationService.java:173` |

## B. Quản trị workspace & cấu trúc tổ chức

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-123 | Import user dùng đúng template .xlsx, tối đa 50 dòng mỗi lần. Dòng lỗi bị bỏ qua và có file báo lỗi để tải về. Mỗi dòng hợp lệ đều được kiểm tra seat và gửi invitation. | UC 32, User Manual WF-01 Step 08 — **(cần xác nhận giới hạn 50 trong code)** |
| BR-124 | Chỉ Platform Admin được suspend/reactivate workspace, phải xác nhận thao tác và mỗi lần đều ghi audit. Reactivate không tạo kỳ trả phí mới. | UC 19–20, FR 3.4.1 |
| BR-125 | Chuyển trách nhiệm module chỉ do L&D Manager thực hiện; người nhận phải là Expert đang active của tổ chức; lịch sử module được giữ nguyên. | UC 68 |
| BR-126 | Workbook cấu trúc tổ chức (lúc đăng ký) gồm 4 sheet: Departments, Job positions (tham chiếu mã department), Roles (tham chiếu mã job position), Levels (tham chiếu mã role). Tối đa 500 dòng; mã tối đa 64 ký tự, không phân biệt hoa thường và không trùng trong cùng sheet; tên tối đa 120 ký tự; mô tả tối đa 1.000 ký tự; rank của level tối đa 99; tên level không trùng trong một role. Phải có ít nhất một department và mỗi nhánh phải tới được ít nhất một level. RIASEC của job position (nếu nhập) là số nguyên 0–40. Có bất kỳ lỗi nào thì toàn bộ workbook bị từ chối (báo tối đa 200 lỗi). | `services/OrganizationStructureImporter.java:16-28`, `dtos/RegistrationDto.java:19` |
| BR-127 | Dữ liệu catalog ban đầu (Graph Selection) chỉ được chọn từ template của platform, tối đa 300 mục. Nếu catalog platform không khả dụng, Guest có thể tiếp tục mà không chọn catalog hoặc thử lại sau. | `services/PlatformCatalogService.java:29,130` |
| BR-128 | Cập nhật hồ sơ thành viên: họ tên bắt buộc, tối đa 120 ký tự. | `entities/domain/MemberProfileUpdate.java:27` |

## C. Subscription & thanh toán

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-129 | Mua thêm seat: 1–50 seat mỗi lần, cho kỳ hiện tại hoặc kỳ đã lên lịch (không được mua cho kỳ đã có đủ số seat bổ sung đó). Cần kỳ trả phí đang active. Giá = số seat × số ngày còn lại × đơn giá seat/ngày (tính từ trung bình các plan, 1 tháng = 30 ngày), làm tròn lên VND, tối thiểu 1 VND. Lệnh mua phải kèm số seat, số tiền đã báo giá và idempotency key. | UC 51, `entities/domain/SeatAddonPricing.java`, `repository/JpaPaymentOrderStore.java` |
| BR-130 | Thay đổi plan có thể lên lịch áp dụng sau và có thể huỷ trước khi có hiệu lực. | API `/api/v1/platform/subscription-plans/{planId}/scheduled-change/cancel` — **(cần xác nhận ngữ nghĩa)** |
| BR-131 | Giới hạn upload toàn platform: video 1 MB–10 GB (mặc định 200 MB), ảnh 1 KB–100 MB (mặc định 5 MB), ZIP 1 MB–10 GB (mặc định 500 MB). Giảm giới hạn không ảnh hưởng file đã upload. Mỗi thay đổi ghi audit. | UC 24, MSG45, `backend/src/main/resources/db/migration/V38__learning_content.sql` |

## D. Ontology, nội dung học & chứng chỉ

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-132 | Không được xoá competency khi nó còn liên kết tới role level hoặc micro-skill. | FR 3.8.3; thông điệp "Cannot delete competency because it is still linked to: …" |
| BR-133 | Mã micro-skill dài 2–64 ký tự, chỉ gồm chữ, số, dấu gạch ngang và gạch dưới (bổ sung cho BR-97). | thông điệp "Micro-skill code must be 2-64 characters…" |
| BR-134 | Mỗi knowledge level của một micro-skill chỉ thuộc một hình thức provision: module-only hoặc certificate-only, không được cả hai. Danh sách cấu hình knowledge level không được trùng hay rỗng, tối đa 100 giá trị, mỗi giá trị tối đa 160 ký tự. | `entities/domain/SkillProvision.java`, `entities/domain/SkillProvisionMode.java` |
| BR-135 | Expert (không phải L&D Manager) chỉ được tạo module trong các job position mình được giao. Danh sách job position phải có ít nhất một mục, không trùng và tồn tại trong catalog. Chỉ Expert phụ trách module mới được sửa module. | `services/ModuleAuthoringService.java:79-84` |
| BR-136 | Lesson là Reading hoặc Video. Lesson Reading không có nguồn video; lesson Video không có nội dung văn bản. Video là file MP4 upload hoặc link HTTPS YouTube/Vimeo. Tiêu đề lesson tối đa 240 ký tự, nội dung tối đa 500.000 ký tự, thời lượng tối đa 7 ngày. File học liệu chỉ nhận MP4, JPG, PNG, WebP trong giới hạn upload (BR-131). | `entities/domain/LearningContent.java:30-34`, `services/ExcelLearningImport.java` |
| BR-137 | Import module bằng ZIP: `module.xlsx` đặt ở gốc ZIP, tối đa 20 MB; tối đa 5.000 dòng mỗi sheet, 200 lesson mỗi module, 2.000 entry trong ZIP; file Word tối đa 20 MB, không đặt mật khẩu và phải có nội dung đọc được; thứ tự lesson là số nguyên ≥ 1, không trùng trong module; Module Reference không trùng trong file; phải có ít nhất một module mới. File có lỗi thì không tạo gì; module đã tồn tại bị bỏ qua; import chỉ tạo draft mới, không cập nhật/submit/publish module cũ. | `services/ModuleImportTemplate.java:142`, `services/ExcelLearningImport.java` |
| BR-138 | Import certificate definition: tối đa 500 dòng và 5 MB, chỉ đọc sheet Certificates, không dùng công thức. Knowledge level phải là certificate level của Skill đó. Reference URL phải là link `https://` đầy đủ tới trang chứng chỉ chính thức. Dòng trùng/xung đột phải được xử lý trước; chỉ dòng được chọn mới được submit; L&D phải xác nhận đã xem đúng revision trước khi approve. | UC 136, màn hình #83–84, template certificate import |
| BR-139 | Certificate definition chỉ được tạo cho Skill level có provision certificate-only. | UC 135, BR-134 |
| BR-140 | Khi gán module, mọi module được gán phải đang Released và không bị archive. | `services/LearningContentService.java:57-63` — **(cần xác nhận ngữ cảnh gán)** |
| BR-141 | Employee có thể báo lỗi nội dung cho một lesson; báo cáo gửi tới Expert phụ trách và không thay đổi tiến độ học. | Màn hình #99, `services/LearningContentService.java` (`CONTENT_ISSUE`) |

## E. Đánh giá, học tập, RIASEC

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-142 | **Baseline question request:** khi question bank không đủ cho Baseline, L&D Manager gửi yêu cầu bổ sung câu hỏi cho một Skill/level thuộc Role của Baseline tới Expert đang phụ trách Role đó. Role phải có Expert phụ trách active; phải dùng Skill version hiện hành; quota tổng và quota mandatory phải hợp lệ, cộng lại tối đa 500 câu. Nếu Expert phụ trách hoặc Skill version thay đổi, L&D phải gửi lại yêu cầu. Chỉ câu hỏi khớp đúng Skill, level, version và Expert phụ trách mới được tính. Trạng thái: OPEN, NEEDS_ACTION, COMPLETED. (Chức năng này hiện chưa có cả UC lẫn FR.) | `services/BaselineQuestionRequestService.java:71-160`, `apis/BaselineQuestionRequestController.java` — **(cần xác nhận trình tự trạng thái)** |
| BR-143 | Học kỹ năng độc lập (Upskilling) không thay đổi target role hay pathway đang chọn; evidence đạt được vẫn tái sử dụng nếu tương thích. | UC 149, Entity Self Study, FR 3.11.4 |
| BR-144 | Bài RIASEC không giới hạn thời gian. | FR 3.9.4 |
| BR-145 | Kết quả RIASEC đã xoá có thể khôi phục trong 7 ngày, sau đó bị xoá vĩnh viễn tự động. Chỉ xoá vĩnh viễn kết quả inactive và không trong lúc AI đang xử lý. | FR 3.9.4, `repository/RiasecStore.java:32-78` |
| BR-146 | Giải thích do AI tạo chỉ bằng tiếng Anh. Mỗi gợi ý phải qua kiểm tra đầu ra: ID không trùng, thứ hạng hợp lệ, giải thích dài 40–3.000 ký tự. | LI-05, `services/RiasecAiClient.java:91` |

## F. Role, báo cáo, thông báo, audit, khác

| # | Nội dung đề xuất | Căn cứ |
|---|---|---|
| BR-147 | Trả target role về cho Expert sửa phải kèm feedback dài 2–500 ký tự (bổ sung cho BR-94). | `dtos/UpdateTargetRoleRequest.java`, `services/TargetRoleService.java` |
| BR-148 | Dashboard và báo cáo phát triển của L&D chỉ hiển thị Employee thuộc phòng ban được giao quản lý; lọc theo department và job position. | UC 88–90, bảng `manager_scope`, `apis/EmployeeDevelopmentController.java:22` |
| BR-149 | Số liệu tổng hợp bị ẩn khi nhóm quá nhỏ (ngưỡng bảo mật). | MSG21 — **(cần xác nhận: chưa thấy logic trong code; nếu chưa làm thì bỏ MSG21)** |
| BR-150 | Người nhận thông báo: Expert nhận yêu cầu review pathway/certificate (in-app); L&D nhận các lượt submit nội dung (in-app); Employee active nhận email về cập nhật học tập và quyết định certificate. Gửi lỗi thì retry mà không thay đổi quyết định nghiệp vụ. | FR 3.15.1, `services/LearningMailWorker.java` |
| BR-151 | Audit chỉ ghi thêm, không sửa; không ghi credential hay nội dung đáp án; chỉ đọc trong phạm vi được phép. | FR 3.15.2, NFR 4.2.4 |
| BR-152 | Người dùng chọn ngôn ngữ giao diện EN hoặc VI; đổi ngôn ngữ không thay đổi dữ liệu nghiệp vụ. | Scope 6.1.7 FE-02 |

## G. BR hiện có cần sửa

| BR | Vấn đề | Đề xuất |
|---|---|---|
| BR-11 / BR-12 | Chưa nêu mã authenticator chỉ dùng một lần và số lượng recovery code. | Bổ sung: mỗi mã authenticator chỉ dùng một lần; hệ thống cấp 10 recovery code (`services/RegistrationService.java:198`). |
| BR-71 | Chỉ nói archive không được làm mất provider bắt buộc. | Bổ sung: revision mới của module cũng không được làm mất provider bắt buộc của Skill ("Revision would remove a required skill provider"). |
| BR-73 | Chỉ nêu 200 lesson. | Gộp hoặc tham chiếu BR-136 và BR-137. |
| BR-87 | Code xoá department sẽ xoá luôn Target Role và Level thuộc department (`repository/DepartmentNodeRepository.java:42`). | Ghi rõ hệ quả này; hiện đang mâu thuẫn với BR-93 (role STAGED không được xoá). |
| BR-88 | Code xoá cứng Job Position (`repository/JobPositionNodeRepository.java:35`). | Ghi rõ là xoá cứng; đồng bộ với UC 64 và FR 3.6.2 đang gọi là "deactivate". |
| BR-110 | Approve certificate trong code chỉ mở khoá Skill Assessment (`services/CertificateReviewService.java:78`). | Sửa: approve không tạo evidence ngay; evidence chỉ có sau khi đạt Skill Assessment. |
| BR-116 | Thiếu thời hạn khôi phục. | Bổ sung thời hạn 7 ngày (xem BR-145). |
