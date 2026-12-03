# Ma trận truy vết catalog Application Developer v0.2

Ngày tra nguồn: 2026-12-03. Sinh tự động bởi `tools/build_application_developer_catalog_v02.py`; sửa nguồn trong script rồi chạy lại, không sửa tay file này.

**Trạng thái:** chưa được nhóm thẩm định duyệt. Bảng này chỉ cho biết mỗi quyết định dựa trên nguồn nào và đâu là quyết định riêng của nhóm, không phải chứng nhận chất lượng.

## Cách đọc

- **Nguồn vai trò:** khung năng lực DDaT của Chính phủ Anh, vai trò Software Developer. Junior ↔ Junior developer, Middle ↔ Developer, Senior ↔ Senior developer (technical).
- **Nguồn skill:** SFIA 9. `PAGE_READ` là đã đọc trang skill; `INDEX_ONLY` là chỉ đọc mục lục (tên và mô tả một dòng).
- **Ánh xạ DDaT** dựa trên tên skill (`TITLE_MATCH_BY_TEAM`): đa số trang mô tả skill DDaT chưa được đọc, nên đây là diễn giải của nhóm.
- **Quy ước mức** (so mức cao nhất catalog yêu cầu với mức DDaT): Awareness ↔ Nền tảng; Working ↔ Nền tảng hoặc Trung cấp; Practitioner ↔ Trung cấp hoặc Nâng cao; Expert ↔ Nâng cao. Đây là quy ước đối chiếu của nhóm, không phải tương đương chính thức.

## 1. Vì sao vai trò cần từng skill

| Skill | Tên | DDaT (Junior / Developer / Senior) | SFIA 9 | Nguồn kỹ thuật | Lý do |
|---|---|---|---|---|---|
| MS-CORE01 | Implement programs and scripts | [Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | — | Viết và kiểm tra logic chạy được là hoạt động cốt lõi của mọi cấp developer. SFIA PROG mức 2 mô tả việc thiết kế, viết, kiểm tra và refactor chương trình hoặc script đơn giản. |
| MS-CORE02 | Manage source changes with version control | [Modern development standards](https://understand-digital-data-roles-skills.service.gov.uk/skills/#modern-development-standards): Working / Practitioner / Practitioner | [Configuration management (CFMG)](https://sfia-online.org/en/sfia-9/skills/configuration-management) `INDEX_ONLY` | MDN-CORE | Quản lý phiên bản là module Core số 9 của MDN Curriculum. Nó là điều kiện để xác định được bản đã kiểm thử và quay lại bản trước (SFIA CFMG: định danh và kiểm soát cấu hình). |
| MS-CORE03 | Translate requirements into verifiable changes | [User focus](https://understand-digital-data-roles-skills.service.gov.uk/skills/#user-focus): Awareness / Practitioner / Practitioner | [Requirements definition and management (REQM)](https://sfia-online.org/en/sfia-9/skills/requirements-definition-and-management) `PAGE_READ` | — | Chuyển nhu cầu người dùng thành thay đổi kiểm chứng được. SFIA REQM mức 2 mô tả việc dùng kỹ thuật chuẩn để thu thập, đặc tả và ghi lại yêu cầu cho phạm vi đơn giản. |
| MS-CORE04 | Deploy a controlled software release | [Service support](https://understand-digital-data-roles-skills.service.gov.uk/skills/#service-support): Working / Working / Practitioner<br>[Availability and capacity management](https://understand-digital-data-roles-skills.service.gov.uk/skills/#availability-and-capacity-management): Awareness / Working / Working | [Release management (RELM)](https://sfia-online.org/en/sfia-9/skills/release-and-deployment) `INDEX_ONLY`<br>[Deployment (DEPL)](https://sfia-online.org/en/sfia-9/skills/deployment) `INDEX_ONLY` | — | DDaT yêu cầu Developer vận hành dịch vụ mình xây và phát hiện lỗi production. SFIA tách riêng Release management và Deployment. Ánh xạ sang DDaT là diễn giải của nhóm vì DDaT không có skill phát hành riêng. |
| MS-FS01 | design user interface | [Prototyping](https://understand-digital-data-roles-skills.service.gov.uk/skills/#prototyping): Working / Practitioner / Practitioner<br>[User focus](https://understand-digital-data-roles-skills.service.gov.uk/skills/#user-focus): Awareness / Practitioner / Practitioner | [User experience design (HCEV)](https://sfia-online.org/en/sfia-9/skills/user-experience-design) `INDEX_ONLY` | MDN-CORE | Đặc tả cấu trúc và tương tác giao diện cho một tác vụ người dùng. Tương ứng Prototyping và User focus của DDaT, SFIA HCEV và module Core 8 "Design for developers" của MDN. |
| MS-FS02 | Implement accessible user interfaces | [User focus](https://understand-digital-data-roles-skills.service.gov.uk/skills/#user-focus): Awareness / Practitioner / Practitioner | [Accessibility and inclusion (ACIN)](https://sfia-online.org/en/sfia-9/skills/accessibility-and-inclusion) `INDEX_ONLY` | MDN-CORE | Accessibility là module Core 7 của MDN Curriculum. SFIA có skill riêng là Accessibility and inclusion (ACIN). |
| MS-FS03 | design application interfaces | [Systems design](https://understand-digital-data-roles-skills.service.gov.uk/skills/#systems-design): Awareness / Working / Practitioner | [Software design (SWDN)](https://sfia-online.org/en/sfia-9/skills/software-design) `PAGE_READ` | — | Thiết kế giao diện trao đổi giữa các thành phần. SFIA SWDN mức 2 mô tả thiết kế chi tiết cho ứng dụng hoặc thành phần đơn giản. Ở DDaT, Systems design ở mức Awareness với Junior và Practitioner với Senior. |
| MS-FS04 | use query languages | [Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Database design (DBDS)](https://sfia-online.org/en/sfia-9/skills/database-design) `INDEX_ONLY` | — | Truy xuất và xử lý dữ liệu bằng ngôn ngữ truy vấn. SFIA DBDS bao gồm cơ chế lưu trữ và truy cập dữ liệu. Ánh xạ sang DDaT Programming and build là diễn giải của nhóm. |
| MS-FS05 | integrate system components | [Systems integration](https://understand-digital-data-roles-skills.service.gov.uk/skills/#systems-integration): Awareness / Working / Practitioner | [Systems integration and build (SINT)](https://sfia-online.org/en/sfia-9/skills/systems-integration-and-build) `PAGE_READ` | — | DDaT có skill Systems integration (Junior Awareness, Developer Working, Senior Practitioner) và mô tả Senior developer là người tích hợp phần mềm thành dịch vụ hoàn chỉnh. SFIA SINT tương ứng. |
| MS-FS06 | debug software | [Service support](https://understand-digital-data-roles-skills.service.gov.uk/skills/#service-support): Working / Working / Practitioner<br>[Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | — | Mô tả vai trò Developer của DDaT nêu việc vận hành dịch vụ và phát hiện lỗi production. SFIA PROG mức 2 bao gồm kiểm tra và sửa đổi chương trình. |
| MS-FS07 | perform software unit testing | [Modern development standards](https://understand-digital-data-roles-skills.service.gov.uk/skills/#modern-development-standards): Working / Practitioner / Practitioner<br>[Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Functional testing (TEST)](https://sfia-online.org/en/sfia-9/skills/functional-testing) `PAGE_READ` | MDN-CORE | Mô tả Junior developer của DDaT nêu việc thành thạo nhiều loại kiểm thử. SFIA TEST được định nghĩa từ mức 1. MDN có Extension "Testing". |
| MS-FS08 | conduct ICT code review | [Modern development standards](https://understand-digital-data-roles-skills.service.gov.uk/skills/#modern-development-standards): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | — | Review mã là thực hành của chuẩn phát triển hiện đại. Ánh xạ sang DDaT và SFIA PROG là diễn giải của nhóm vì nguồn đã đọc không nêu tên code review. |
| MS-FS09 | Implement responsive layouts | [Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | MDN-CORE | Layout thích ứng là nội dung module Core 5 "CSS layout" của MDN Curriculum. |
| MS-FS10 | Use semantic HTML | [Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | MDN-CORE | Semantic HTML là module Core 2 của MDN Curriculum, đứng trước CSS layout và Accessibility. |
| MS-FS11 | Handle asynchronous web requests | [Programming and build (software engineering)](https://understand-digital-data-roles-skills.service.gov.uk/skills/#programming-and-build-software-engineering): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | MDN-CORE | Xử lý request bất đồng bộ dựa trên JavaScript fundamentals (Core 6) và Web APIs (Extension) của MDN. |
| MS-FS12 | Validate application inputs | [Information security](https://understand-digital-data-roles-skills.service.gov.uk/skills/#information-security): Working / Practitioner / Practitioner | [Information security (SCTY)](https://sfia-online.org/en/sfia-9/skills/information-security) `INDEX_ONLY` | OWASP-ASVS5 | DDaT yêu cầu Information security ở mức Working với Junior và Practitioner với Developer. Kiểm tra đầu vào thuộc phạm vi xác minh của OWASP ASVS 5.0.0. |
| MS-FS13 | Enforce application authorization | [Information security](https://understand-digital-data-roles-skills.service.gov.uk/skills/#information-security): Working / Practitioner / Practitioner | [Information security (SCTY)](https://sfia-online.org/en/sfia-9/skills/information-security) `INDEX_ONLY` | OWASP-ASVS5 | Kiểm soát quyền truy cập tài nguyên thuộc Information security của DDaT và phạm vi xác minh của OWASP ASVS 5.0.0. |
| MS-FS14 | Use database transactions | [Systems design](https://understand-digital-data-roles-skills.service.gov.uk/skills/#systems-design): Awareness / Working / Practitioner | [Database design (DBDS)](https://sfia-online.org/en/sfia-9/skills/database-design) `INDEX_ONLY` | PG | Tài liệu PostgreSQL mô tả transaction gộp nhiều bước thành một thao tác "all-or-nothing". Ánh xạ sang DDaT Systems design là diễn giải của nhóm. |
| MS-FS15 | Improve existing software structure | [Modern development standards](https://understand-digital-data-roles-skills.service.gov.uk/skills/#modern-development-standards): Working / Practitioner / Practitioner | [Programming/software development (PROG)](https://sfia-online.org/en/sfia-9/skills/programming-software-development) `PAGE_READ` | — | SFIA PROG mức 2 nêu rõ việc "amends and refactors" chương trình. Đây là nguồn trực tiếp nhất cho skill này. |
| MS-FS16 | Configure continuous integration | [Development process optimisation](https://understand-digital-data-roles-skills.service.gov.uk/skills/#development-process-optimisation): — / Awareness / Working<br>[Modern development standards](https://understand-digital-data-roles-skills.service.gov.uk/skills/#modern-development-standards): Working / Practitioner / Practitioner | [Systems integration and build (SINT)](https://sfia-online.org/en/sfia-9/skills/systems-integration-and-build) `PAGE_READ` | GH | SFIA SINT mức 2 mô tả việc tạo build bằng công cụ tự động và chạy integration test. Tài liệu GitHub Actions mô tả workflow kích hoạt khi push hoặc mở pull request. |

## 2. Mức yêu cầu theo cấp so với DDaT

| Skill | Cấp | Nhóm kiến thức yêu cầu | Mức DDaT | Đánh giá | Ghi chú |
|---|---|---|---|---|---|
| MS-CORE01 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-CORE01 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-CORE01 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-CORE02 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-CORE02 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-CORE02 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-CORE03 | Junior | Nền tảng | Awareness | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Awareness. |
| MS-CORE03 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-CORE03 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-CORE04 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-CORE04 | Middle | Nền tảng, Trung cấp | Working | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Working. |
| MS-CORE04 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS01 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS01 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS01 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS02 | Junior | Nền tảng | Awareness | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Awareness. |
| MS-FS02 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS02 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS03 | Junior | Nền tảng | Awareness | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Awareness. |
| MS-FS03 | Middle | Nền tảng, Trung cấp | Working | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Working. |
| MS-FS03 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS04 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS04 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS04 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS05 | Junior | Nền tảng | Awareness | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Awareness. |
| MS-FS05 | Middle | Nền tảng, Trung cấp | Working | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Working. |
| MS-FS05 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS06 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS06 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS06 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS07 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS07 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS07 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS08 | Junior | — | Working | Không yêu cầu (quyết định của nhóm) | Catalog không yêu cầu ở cấp này; skill DDaT ánh xạ rộng hơn nên đây là quyết định phạm vi của nhóm. |
| MS-FS08 | Middle | Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS08 | Senior | Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS09 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS09 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS09 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS10 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS10 | Middle | Nền tảng | Practitioner | Thấp hơn DDaT (thu hẹp phạm vi) | DDaT Practitioner gợi ý mức cao hơn Nền tảng: nhóm cố ý thu hẹp vì skill này hẹp hơn skill DDaT được ánh xạ. |
| MS-FS10 | Senior | Nền tảng | Practitioner | Thấp hơn DDaT (thu hẹp phạm vi) | DDaT Practitioner gợi ý mức cao hơn Nền tảng: nhóm cố ý thu hẹp vì skill này hẹp hơn skill DDaT được ánh xạ. |
| MS-FS11 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS11 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS11 | Senior | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS12 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS12 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS12 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS13 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS13 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS13 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS14 | Junior | Nền tảng | Awareness | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Awareness. |
| MS-FS14 | Middle | Nền tảng, Trung cấp | Working | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Working. |
| MS-FS14 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS15 | Junior | — | Working | Không yêu cầu (quyết định của nhóm) | Catalog không yêu cầu ở cấp này; skill DDaT ánh xạ rộng hơn nên đây là quyết định phạm vi của nhóm. |
| MS-FS15 | Middle | Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS15 | Senior | Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |
| MS-FS16 | Junior | Nền tảng | Working | Khớp DDaT | Mức cao nhất Nền tảng nằm trong khoảng của DDaT Working. |
| MS-FS16 | Middle | Nền tảng, Trung cấp | Practitioner | Khớp DDaT | Mức cao nhất Trung cấp nằm trong khoảng của DDaT Practitioner. |
| MS-FS16 | Senior | Nền tảng, Trung cấp, Nâng cao | Practitioner | Khớp DDaT | Mức cao nhất Nâng cao nằm trong khoảng của DDaT Practitioner. |

Tổng hợp: Thấp hơn DDaT (thu hẹp phạm vi): 2; Khớp DDaT: 56; Không yêu cầu (quyết định của nhóm): 2.

## 3. Cạnh tiên quyết

| Cạnh | Phụ thuộc | Tiên quyết | Cơ sở | Ghi chú |
|---|---|---|---|---|
| RQP-001 | MS-FS01/FOUNDATION | MS-CORE03/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Interface states require an understood user task. |
| RQP-002 | MS-FS02/FOUNDATION | MS-FS10/FOUNDATION | Có nguồn MDN-CORE | MDN xếp Semantic HTML (Core 2) trước Accessibility (Core 7). |
| RQP-003 | MS-FS02/INTERMEDIATE | MS-FS10/FOUNDATION | Có nguồn MDN-CORE | MDN xếp Semantic HTML (Core 2) trước Accessibility (Core 7). |
| RQP-004 | MS-FS09/FOUNDATION | MS-FS10/FOUNDATION | Có nguồn MDN-CORE | MDN xếp Semantic HTML (Core 2) trước CSS layout (Core 5). |
| RQP-005 | MS-FS09/INTERMEDIATE | MS-FS10/FOUNDATION | Có nguồn MDN-CORE | MDN xếp Semantic HTML (Core 2) trước CSS layout (Core 5). |
| RQP-006 | MS-FS03/FOUNDATION | MS-CORE01/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Request processing examples assume basic executable logic. |
| RQP-007 | MS-FS03/INTERMEDIATE | MS-CORE03/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: API behavior must reflect stated requirements. |
| RQP-008 | MS-FS05/FOUNDATION | MS-FS03/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Integration interpretation requires an interface contract. |
| RQP-009 | MS-FS05/INTERMEDIATE | MS-FS03/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Independent coordination requires explicit failure contracts. |
| RQP-010 | MS-FS11/FOUNDATION | MS-CORE01/FOUNDATION | Có nguồn MDN-CORE | MDN xếp JavaScript fundamentals ở Core 6, còn Web APIs ở phần Extensions. |
| RQP-011 | MS-FS11/INTERMEDIATE | MS-FS03/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Client failures must distinguish response contract meanings. |
| RQP-012 | MS-FS12/FOUNDATION | MS-CORE01/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Validation examples rely on predicates and branches. |
| RQP-013 | MS-FS13/FOUNDATION | MS-CORE01/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Permission decisions require conditional logic. |
| RQP-014 | MS-FS13/INTERMEDIATE | MS-FS03/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Protected operations need a defined request boundary. |
| RQP-015 | MS-FS14/FOUNDATION | MS-FS04/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Atomic updates assume knowledge of data manipulation. |
| RQP-016 | MS-FS14/INTERMEDIATE | MS-FS04/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Concurrent update scenarios require independent query construction. |
| RQP-017 | MS-FS06/FOUNDATION | MS-CORE01/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Diagnosis requires interpreting the failing program. |
| RQP-018 | MS-FS07/FOUNDATION | MS-CORE01/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Unit assertions require understanding program outputs. |
| RQP-019 | MS-FS08/INTERMEDIATE | MS-CORE01/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Review of implementation depends on independent code comprehension. |
| RQP-020 | MS-FS15/INTERMEDIATE | MS-FS07/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Restructuring relies on regression checks around collaborators. |
| RQP-021 | MS-FS16/FOUNDATION | MS-CORE02/FOUNDATION | Có nguồn GH | GitHub Actions mô tả workflow được kích hoạt bởi push commit hoặc mở pull request, tức là cần thay đổi đã được quản lý phiên bản. |
| RQP-022 | MS-FS16/INTERMEDIATE | MS-FS07/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: Build verification needs interpretable automated test results. |
| RQP-023 | MS-CORE04/INTERMEDIATE | MS-CORE02/FOUNDATION | Lý do của nhóm | Lý do logic do nhóm biên soạn: A repeatable release requires an identifiable revision. |
| RQP-024 | MS-FS03/ADVANCED | MS-CORE03/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Compatibility decisions depend on explicit workflow constraints. |
| RQP-025 | MS-FS05/ADVANCED | MS-FS03/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Recovery across services requires stable failure contracts. |
| RQP-026 | MS-FS11/ADVANCED | MS-FS03/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Client coordination must respect repeat-request behavior. |
| RQP-027 | MS-FS13/ADVANCED | MS-FS03/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Distributed permission checks need explicit operation contracts. |
| RQP-028 | MS-FS14/ADVANCED | MS-FS04/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Isolation analysis depends on understanding concurrent queries. |
| RQP-029 | MS-FS15/ADVANCED | MS-FS07/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Legacy restructuring requires independent regression-test design. |
| RQP-030 | MS-FS16/ADVANCED | MS-CORE02/INTERMEDIATE | Có nguồn GH | Workflow CI gắn với nhánh và sự kiện thay đổi mã nguồn. |
| RQP-031 | MS-CORE04/ADVANCED | MS-CORE02/INTERMEDIATE | Lý do của nhóm | Lý do logic do nhóm biên soạn: Coexisting releases require reliable revision management. |

## 4. Module phủ outcome nào

Mỗi outcome của module diễn đạt độc lập và phủ đúng một outcome của skill. Cột cuối giữ câu gốc của skill để người rà đối chiếu; câu gốc **không** xuất hiện trong văn bản module.

| Module | Tiêu đề | Skill / cấp | Outcome của module | Phủ outcome skill |
|---|---|---|---|---|
| RQM-36A294466D67 | Tracing a shopping-basket calculator | MS-CORE01 / Nền tảng | Follow if/else decisions and loops over basket lines to predict the final total | `MS-CORE01-FOUNDATION-01`: Trace branching and collection operations for a small order calculator |
| | | | Choose edge-case baskets, such as an empty basket or the largest permitted quantity, and state what the program should print | `MS-CORE01-FOUNDATION-02`: Identify boundary inputs and explain the expected result |
| RQM-9913EA625E9E | Implementing a subscription price engine | MS-CORE01 / Trung cấp | Break a plan-pricing rule sheet into small functions that raise clear errors for invalid plans or coupons | `MS-CORE01-INTERMEDIATE-01`: Implement decomposed pricing logic with explicit error handling |
| | | | Exercise zero-month, expired-coupon and unknown-plan inputs while keeping every documented pricing rule intact | `MS-CORE01-INTERMEDIATE-02`: Verify empty, invalid and boundary cases without changing the stated rules |
| RQM-E404CAA61743 | Evolving promotion rules safely | MS-CORE01 / Nâng cao | Compare a conditional chain with a rule-table design as seasonal promotions are added and combined | `MS-CORE01-ADVANCED-01`: Evaluate alternative implementations under changing discount policies |
| | | | Argue for one design using recorded failures, runtime cost and the effort needed to add a new promotion | `MS-CORE01-ADVANCED-02`: Justify complexity and maintainability trade-offs using failure cases |
| RQM-54F0D846F365 | Recovering a local edit | MS-CORE02 / Nền tảng | Describe what a commit records, what a branch points to and how unstaged edits differ from staged ones | `MS-CORE02-FOUNDATION-01`: Explain commits, branches and working-tree changes |
| | | | Restore one wrongly edited file from the last commit while keeping other uncommitted work in place | `MS-CORE02-FOUNDATION-02`: Recover a mistaken local edit without losing unrelated work |
| RQM-F9F7B9FAA3B4 | Reconciling two checkout changes | MS-CORE02 / Trung cấp | Settle a merge conflict in a shared checkout function so that both features still pass their checks | `MS-CORE02-INTERMEDIATE-01`: Resolve a conflicting feature change while preserving both intended behaviors |
| | | | Arrange commits into a readable sequence and mark which commit was tested before asking for review | `MS-CORE02-INTERMEDIATE-02`: Prepare a reviewable history and identify the tested revision |
| RQM-49A8B9DC554E | Coordinating a hotfix across releases | MS-CORE02 / Nâng cao | Propose a branching and tagging scheme that lets an urgent fix ship to several supported versions | `MS-CORE02-ADVANCED-01`: Design a branching and hotfix strategy for concurrent releases |
| | | | Assess the risk of missed back-ports, unclear provenance and failed reverts in each scheme | `MS-CORE02-ADVANCED-02`: Evaluate rollback and traceability risks across maintained versions |
| RQM-070396F558FD | Specifying a password-change request | MS-CORE03 / Nền tảng | List the user roles, data entered and system responses in a short feature request | `MS-CORE03-FOUNDATION-01`: Identify actors, inputs and outputs in a small user request |
| | | | Write given/when/then examples for a password change, including a rejected attempt | `MS-CORE03-FOUNDATION-02`: Write observable acceptance examples including one failure case |
| RQM-A6D56EBA3698 | Clarifying a booking workflow | MS-CORE03 / Trung cấp | Find unclear or contradictory steps in a multi-stage booking request and record the agreed answers | `MS-CORE03-INTERMEDIATE-01`: Resolve ambiguities in a multi-step user workflow |
| | | | State booking rules together with their limits so each rule can be checked by a test | `MS-CORE03-INTERMEDIATE-02`: Define testable business rules and boundaries before implementation |
| RQM-CC34569CE6A5 | Negotiating a constrained product release | MS-CORE03 / Nâng cao | Balance feature requests against performance, privacy and deadline constraints that pull in different directions | `MS-CORE03-ADVANCED-01`: Reconcile conflicting functional and quality constraints |
| | | | Define a reduced release that links each item to acceptance criteria and names the risks left open | `MS-CORE03-ADVANCED-02`: Prioritize a bounded release with traceable acceptance and explicit residual risk |
| RQM-25E84C5FDDBA | Reading a release checklist | MS-CORE04 / Nền tảng | Explain the part played by a build artifact, environment settings and a health endpoint during deployment | `MS-CORE04-FOUNDATION-01`: Explain configuration, artifact and health-check roles in a release |
| | | | Point to the step in a written procedure after which the previous version can still be restored | `MS-CORE04-FOUNDATION-02`: Identify the rollback point in a supplied deployment procedure |
| RQM-67572E5548A5 | Rolling out a booking service | MS-CORE04 / Trung cấp | Prepare a repeatable rollout plan in which staging and production differ only by settings | `MS-CORE04-INTERMEDIATE-01`: Plan a reproducible application rollout with environment-specific configuration |
| | | | Choose health signals to watch after release and set the conditions that trigger a revert | `MS-CORE04-INTERMEDIATE-02`: Verify service health and define rollback triggers |
| RQM-386342038EA4 | Planning a staged release with schema changes | MS-CORE04 / Nâng cao | Compare blue-green, canary and expand-and-contract rollouts when the database schema must change | `MS-CORE04-ADVANCED-01`: Evaluate staged rollout alternatives under migration and availability constraints |
| | | | Specify the checks proving that old and new application versions can run against the same data | `MS-CORE04-ADVANCED-02`: Specify evidence for safe rollback when versions coexist |
| RQM-460DAAB7C11C | Mapping a registration journey | MS-FS01 / Nền tảng | Sketch the screens and transitions a user passes through when registering | `MS-FS01-FOUNDATION-01`: Identify interface states and navigation for a simple user task |
| | | | Explain how clear labels and helpful messages guide a user to the next action | `MS-FS01-FOUNDATION-02`: Explain the purpose of clear labels and actionable feedback |
| RQM-4C1B281AD645 | Designing resumable checkout | MS-FS01 / Trung cấp | Model the saved, interrupted and resumed states of a checkout that spans several screens | `MS-FS01-INTERMEDIATE-01`: Specify interaction states for an interrupted multi-step task |
| | | | Use a flow diagram to settle navigation and recovery after errors or interruptions | `MS-FS01-INTERMEDIATE-02`: Resolve navigation and error-recovery ambiguities with a flow model |
| RQM-FD52058090D1 | Reviewing complex account-management flows | MS-FS01 / Nâng cao | Weigh alternative designs that serve novice and expert users with conflicting expectations | `MS-FS01-ADVANCED-01`: Compare interaction alternatives for conflicting user needs |
| | | | Defend choices about undo, confirmation and consistent behaviour across several related screens | `MS-FS01-ADVANCED-02`: Justify recovery and consistency decisions across complex workflows |
| RQM-9AD7623CFB27 | Finding barriers in a sign-up form | MS-FS02 / Nền tảng | Describe why native controls, programmatic names and a logical tab sequence matter to assistive technology users | `MS-FS02-FOUNDATION-01`: Explain semantic controls, accessible names and keyboard order |
| | | | Find the parts of a short form that cannot be used with a keyboard or a screen reader | `MS-FS02-FOUNDATION-02`: Identify inaccessible interactions in a small form |
| RQM-3576E488BF31 | Managing focus in a confirmation dialog | MS-FS02 / Trung cấp | Implement focus placement, trapping and return for a modal confirmation dialog | `MS-FS02-INTERMEDIATE-01`: Specify keyboard and focus behavior for a dialog and validation flow |
| | | | Test that error messages and status updates are announced and that every control has a name | `MS-FS02-INTERMEDIATE-02`: Check accessible names and dynamic feedback against observable criteria |
| RQM-215EA3B96152 | Reviewing an interactive data workspace | MS-FS02 / Nâng cao | Judge accessibility compromises in a grid with sorting, drag-and-drop and live updates | `MS-FS02-ADVANCED-01`: Evaluate accessibility trade-offs in a complex interactive widget |
| | | | Plan testing that covers keyboard, voice control and screen reader use for one complex component | `MS-FS02-ADVANCED-02`: Design a verification strategy across input methods and assistive use |
| RQM-1F23A4315BCA | Describing a notes API | MS-FS03 / Nền tảng | Document methods, status codes and error bodies for a simple notes resource | `MS-FS03-FOUNDATION-01`: Explain request, response and error conventions for a resource API |
| | | | Match create, read, update and delete actions to fitting HTTP methods and responses | `MS-FS03-FOUNDATION-02`: Select suitable operations and response meanings for basic CRUD |
| RQM-F0EA6C643C74 | A library lending endpoint | MS-FS03 / Nền tảng | Describe how an identifier, a status code and an error body work together in a lending endpoint | `MS-FS03-FOUNDATION-01`: Explain request, response and error conventions for a resource API |
| | | | Choose responses for missing books, loans that already exist and successful returns | `MS-FS03-FOUNDATION-02`: Select suitable operations and response meanings for basic CRUD |
| RQM-1ED251ADA864 | Specifying a paginated inventory API | MS-FS03 / Trung cấp | Define page size, cursors and validation errors for a stock listing endpoint | `MS-FS03-INTERMEDIATE-01`: Specify pagination, validation and repeat-request behavior for an API |
| | | | Review request and response examples so that success and error formats stay consistent | `MS-FS03-INTERMEDIATE-02`: Check examples for consistent success and failure contracts |
| RQM-815D6FC46FF7 | A support-ticket search endpoint | MS-FS03 / Trung cấp | Specify how combined filters, empty results and invalid filter values are answered | `MS-FS03-INTERMEDIATE-01`: Specify pagination, validation and repeat-request behavior for an API |
| | | | Make ticket creation safe against duplicate submission by using an idempotency key | `MS-FS03-INTERMEDIATE-02`: Check examples for consistent success and failure contracts |
| RQM-8DB140806477 | Evolving a reservation API contract | MS-FS03 / Nâng cao | Compare versioning approaches for an API whose client apps upgrade at different times | `MS-FS03-ADVANCED-01`: Evaluate versioning and compatibility strategies for changing consumers |
| | | | Define retry and failure behaviour when a reservation request completes only in part | `MS-FS03-ADVANCED-02`: Justify idempotency and failure semantics under partial completion |
| RQM-5BFAC5D874C2 | A partner-facing billing contract | MS-FS03 / Nâng cao | Plan a deprecation and migration path for partners that depend on an existing billing interface | `MS-FS03-ADVANCED-01`: Evaluate versioning and compatibility strategies for changing consumers |
| | | | Decide how duplicate charges are prevented when a partner retries after a timeout | `MS-FS03-ADVANCED-02`: Justify idempotency and failure semantics under partial completion |
| RQM-FD5BC7D33325 | Reading customer and order queries | MS-FS04 / Nền tảng | Read WHERE, JOIN and GROUP BY clauses over customer and order tables | `MS-FS04-FOUNDATION-01`: Explain filtering, joining and aggregation on related tables |
| | | | Work out statement output by hand when rows contain NULLs or duplicates | `MS-FS04-FOUNDATION-02`: Predict the result of a query with missing or duplicate rows |
| RQM-9FAD42B7BAA5 | Building a stock movement report | MS-FS04 / Trung cấp | Write grouped SQL for a weekly stock report and decide how NULL values are counted | `MS-FS04-INTERMEDIATE-01`: Construct queries for grouped business reports with explicit null handling |
| | | | Confirm a report is correct by comparing it with expected totals on a small sample | `MS-FS04-INTERMEDIATE-02`: Check result correctness against a small reference dataset |
| RQM-19EB174400CE | Reviewing a high-volume reporting query | MS-FS04 / Nâng cao | Compare rewritten forms of a slow report using execution plans on unevenly distributed data | `MS-FS04-ADVANCED-01`: Compare equivalent query formulations under skewed data and access constraints |
| | | | Show that a proposed speed-up returns exactly the same rows as the original statement | `MS-FS04-ADVANCED-02`: Justify an optimization while preserving result semantics |
| RQM-935D1D6EBEFD | Following an order notification | MS-FS05 / Nền tảng | Name the sender, receiver and message content when an order triggers a notification | `MS-FS05-FOUNDATION-01`: Identify producer, consumer and exchanged data in an integration |
| | | | Describe what a customer experiences when a downstream service is unavailable | `MS-FS05-FOUNDATION-02`: Explain how a failed dependency affects a user operation |
| RQM-94EF97152E2B | Connecting checkout to a notification service | MS-FS05 / Trung cấp | Coordinate checkout and notification calls with timeouts and handling for partial success | `MS-FS05-INTERMEDIATE-01`: Specify component coordination with timeouts and partial-failure handling |
| | | | Write contract and end-to-end checks covering the two services working together | `MS-FS05-INTERMEDIATE-02`: Define contract and integration checks for the combined workflow |
| RQM-162A3783727F | Recovering a distributed fulfillment workflow | MS-FS05 / Nâng cao | Compare deduplication, sequencing and compensation approaches for messages between fulfilment services | `MS-FS05-ADVANCED-01`: Evaluate recovery strategies for repeated or out-of-order messages |
| | | | Argue how tightly services should depend on one another given the consistency each step needs | `MS-FS05-ADVANCED-02`: Justify consistency and coupling trade-offs across service boundaries |
| RQM-991380A07B3B | Diagnosing an incorrect total | MS-FS06 / Nền tảng | Reproduce a wrong invoice total reliably from one specific input | `MS-FS06-FOUNDATION-01`: Reproduce a defect from a bounded input and observed output |
| | | | Turn an observed symptom into a possible cause that can be confirmed or ruled out | `MS-FS06-FOUNDATION-02`: Distinguish symptoms from a testable causal hypothesis |
| RQM-69EFF23103D5 | Tracing a lost form update | MS-FS06 / Trung cấp | Follow a lost update through the browser, API and database layers to locate the fault | `MS-FS06-INTERMEDIATE-01`: Trace a failure across UI, API and persistence boundaries |
| | | | Apply the smallest justified fix and add a test that would have caught the defect | `MS-FS06-INTERMEDIATE-02`: Verify the smallest justified correction with a regression case |
| RQM-6379AC5A32BF | Investigating an intermittent duplicate order | MS-FS06 / Nâng cao | Rank competing explanations for a fault that appears only occasionally | `MS-FS06-ADVANCED-01`: Evaluate competing explanations for an intermittent production-like fault |
| | | | Design observations that separate the explanations and confirm the fix under realistic load | `MS-FS06-ADVANCED-02`: Design discriminating observations and validate a fix under recurrence conditions |
| RQM-3CBE1C18D90D | Checking a quantity validator | MS-FS07 / Nền tảng | Write independent assertions for a quantity-checking function | `MS-FS07-FOUNDATION-01`: Explain assertions, test isolation and boundary cases |
| | | | Pick edge values such as zero, the maximum and one above it as test inputs | `MS-FS07-FOUNDATION-02`: Identify useful tests for a pure validation function |
| RQM-A805E6072730 | A date-range validator | MS-FS07 / Nền tảng | Write separate tests for valid, empty and reversed date ranges | `MS-FS07-FOUNDATION-01`: Explain assertions, test isolation and boundary cases |
| | | | Explain why each test should run on its own without shared state | `MS-FS07-FOUNDATION-02`: Identify useful tests for a pure validation function |
| RQM-FE3734588299 | Testing a stock reservation service | MS-FS07 / Trung cấp | Use fakes for the repository and clock so reservation tests give the same result on every run | `MS-FS07-INTERMEDIATE-01`: Design deterministic unit tests around service collaborators |
| | | | Check error handling through public methods rather than internal helpers | `MS-FS07-INTERMEDIATE-02`: Verify error behavior without coupling tests to private implementation details |
| RQM-A20690381438 | A notification scheduling unit | MS-FS07 / Trung cấp | Control time in tests of a reminder scheduler instead of waiting for real time to pass | `MS-FS07-INTERMEDIATE-01`: Design deterministic unit tests around service collaborators |
| | | | Simulate a failing delivery service and check the scheduler's reaction | `MS-FS07-INTERMEDIATE-02`: Verify error behavior without coupling tests to private implementation details |
| RQM-9555C97CBC43 | Reviewing tests for a pricing state machine | MS-FS07 / Nâng cao | Find untested transitions and over-mocked dependencies in an existing suite | `MS-FS07-ADVANCED-01`: Evaluate a unit-test suite for blind spots and brittle doubles |
| | | | Choose the few extra tests that would catch the most likely faults in state changes | `MS-FS07-ADVANCED-02`: Select high-value cases for complex state transitions and mutation risks |
| RQM-7C96DA007C29 | An entitlement decision suite | MS-FS07 / Nâng cao | Judge whether the fakes in an entitlement suite behave like the real service | `MS-FS07-ADVANCED-01`: Evaluate a unit-test suite for blind spots and brittle doubles |
| | | | Prioritise tests for plan upgrades, downgrades and expiry using mutation results | `MS-FS07-ADVANCED-02`: Select high-value cases for complex state transitions and mutation risks |
| RQM-B6B672688C49 | Commenting on a small validation patch | MS-FS08 / Nền tảng | Tell a genuine defect apart from a formatting or naming preference in a short patch | `MS-FS08-FOUNDATION-01`: Distinguish correctness defects from style preferences in a patch |
| | | | Write review comments that state the risk and suggest a concrete change | `MS-FS08-FOUNDATION-02`: Write actionable feedback tied to an observable risk |
| RQM-467E1AF9AF41 | Reviewing an account-update feature | MS-FS08 / Trung cấp | Review a feature change for edge cases, missing tests and long-term maintainability | `MS-FS08-INTERMEDIATE-01`: Review a feature diff for boundary behavior, tests and maintainability |
| | | | Separate must-fix comments from suggestions and justify each requested change | `MS-FS08-INTERMEDIATE-02`: Prioritize blocking findings and explain suggested corrections |
| RQM-C728A8009DCD | Reviewing a cross-service permission change | MS-FS08 / Nâng cao | Spot security and design risks that span several services when one big change lands | `MS-FS08-ADVANCED-01`: Evaluate cross-cutting design and security risks in a large change |
| | | | Decide on approval and the amount of extra verification in proportion to the risk | `MS-FS08-ADVANCED-02`: Justify review decisions with evidence and proportionate verification |
| RQM-5266FC1A2CC8 | Understanding a flexible product grid | MS-FS09 / Nền tảng | Explain how flexible units, wrapping and media queries change a product grid | `MS-FS09-FOUNDATION-01`: Explain flexible sizing, flow and viewport-dependent layout |
| | | | Find the cause of horizontal overflow on a narrow screen | `MS-FS09-FOUNDATION-02`: Identify overflow causes in a simple page |
| RQM-0B270FCE7190 | Adapting a management screen | MS-FS09 / Trung cấp | Plan breakpoints for a management screen used on phones and wide monitors | `MS-FS09-INTERMEDIATE-01`: Specify a responsive layout across narrow and wide viewports |
| | | | Keep reading sequence and usable buttons when labels are long and tables are wide | `MS-FS09-INTERMEDIATE-02`: Preserve content order and usable controls with long text and tables |
| RQM-E809B874333E | Reviewing a localized analytics layout | MS-FS09 / Nâng cao | Compare layout approaches for crowded dashboards translated into longer or right-to-left languages | `MS-FS09-ADVANCED-01`: Evaluate layout strategies for dense data and localization constraints |
| | | | Define checks that catch clipped content, broken reflow and controls that shift under the pointer | `MS-FS09-ADVANCED-02`: Define checks for content loss, reflow and interaction stability |
| RQM-1A1E535ADE00 | Structuring a contact page | MS-FS10 / Nền tảng | Mark up headings, navigation and a form with elements that match their purpose | `MS-FS10-FOUNDATION-01`: Choose elements matching headings, navigation and form intent |
| | | | Choose a link or a button depending on whether the element navigates or performs an action | `MS-FS10-FOUNDATION-02`: Explain the difference between a link and an action control |
| RQM-E227DD0C9E1B | Marking up a grouped application form | MS-FS10 / Trung cấp | Organise a long form with sections, fieldsets, legends and linked help text | `MS-FS10-INTERMEDIATE-01`: Structure a complex document and form with meaningful relationships |
| | | | Check labels, groupings and built-in element behaviour with validators and browser tools | `MS-FS10-INTERMEDIATE-02`: Validate labels, groups and native interaction semantics |
| RQM-56B6C1293FA2 | Reviewing reusable page primitives | MS-FS10 / Nâng cao | Compare markup choices for reusable card, tab and menu components | `MS-FS10-ADVANCED-01`: Evaluate competing markup structures for reusable components |
| | | | Argue when native elements must be kept and how nesting components can break their meaning | `MS-FS10-ADVANCED-02`: Justify native-element choices and semantic constraints during composition |
| RQM-6ED110AAFBB0 | Reading a remote-list request | MS-FS11 / Nền tảng | Identify the loading, loaded and failed states of a fetch call that loads a list | `MS-FS11-FOUNDATION-01`: Explain pending, success and failure states of a browser request |
| | | | Explain why a 200 response with no items differs from a 404 or 500 response | `MS-FS11-FOUNDATION-02`: Distinguish HTTP failure from a successful empty response |
| RQM-C97FCC59875C | A remote weather panel | MS-FS11 / Nền tảng | Describe what a weather panel should display while waiting, on success and on failure | `MS-FS11-FOUNDATION-01`: Explain pending, success and failure states of a browser request |
| | | | Separate a network error from a valid response that contains no forecast | `MS-FS11-FOUNDATION-02`: Distinguish HTTP failure from a successful empty response |
| RQM-1C35929CF055 | Preventing stale search results | MS-FS11 / Trung cấp | Cancel or ignore outdated requests so older search results never replace newer ones | `MS-FS11-INTERMEDIATE-01`: Handle cancellation and stale responses in an interactive search |
| | | | Design matching loading, no-results and retry displays for a live search box | `MS-FS11-INTERMEDIATE-02`: Specify consistent loading, empty and retry states |
| RQM-5DD6DD6878EC | A dependent address selector | MS-FS11 / Trung cấp | Abort pending region or city requests when the parent selection changes | `MS-FS11-INTERMEDIATE-01`: Handle cancellation and stale responses in an interactive search |
| | | | Keep dependent drop-downs consistent while new options are loading | `MS-FS11-INTERMEDIATE-02`: Specify consistent loading, empty and retry states |
| RQM-BAD2447DD7AB | Coordinating edits during unreliable connectivity | MS-FS11 / Nâng cao | Compare queueing, debouncing and optimistic updates for overlapping saves on an unstable connection | `MS-FS11-ADVANCED-01`: Evaluate coordination strategies for overlapping browser operations |
| | | | Set rules for which version wins and how the interface recovers after reconnecting | `MS-FS11-ADVANCED-02`: Justify freshness and recovery rules under races and intermittent connectivity |
| RQM-095282DD9FC2 | An offline-tolerant draft editor | MS-FS11 / Nâng cao | Design how an offline draft is merged with changes saved meanwhile in another tab | `MS-FS11-ADVANCED-01`: Evaluate coordination strategies for overlapping browser operations |
| | | | Justify when the user must be asked to resolve a conflicting save | `MS-FS11-ADVANCED-02`: Justify freshness and recovery rules under races and intermittent connectivity |
| RQM-9B283985D80E | Checking a registration payload | MS-FS12 / Nền tảng | Classify registration values as missing, badly formatted or outside allowed limits | `MS-FS12-FOUNDATION-01`: Distinguish required, malformed and out-of-range input |
| | | | Explain why a request crafted outside the browser must still be checked by the server | `MS-FS12-FOUNDATION-02`: Explain why client checks do not replace server validation |
| RQM-5F28225F4C98 | Validating a nested order request | MS-FS12 / Trung cấp | Apply one validation scheme with consistent error messages where order requests enter the API | `MS-FS12-INTERMEDIATE-01`: Specify consistent validation and feedback at request boundaries |
| | | | Test nested, incomplete and malicious payloads without relying on browser checks | `MS-FS12-INTERMEDIATE-02`: Check nested, missing and adversarial input without trusting the client |
| RQM-A13EFC8777BB | Reviewing validation across evolving clients | MS-FS12 / Nâng cao | Assess where validation belongs when web, mobile and partner clients use different schema versions | `MS-FS12-ADVANCED-01`: Evaluate validation policy across multiple entry points and schema versions |
| | | | Decide how Unicode, whitespace and encoding variants are normalised before checks run | `MS-FS12-ADVANCED-02`: Justify canonicalization and compatibility decisions against ambiguous input |
| RQM-0BF6C9E304D5 | Explaining access to a private note | MS-FS13 / Nền tảng | Explain the difference between proving identity and being permitted to read a specific note | `MS-FS13-FOUNDATION-01`: Distinguish authentication from permission to act on a resource |
| | | | Find the missing owner check that lets one user open another user's note | `MS-FS13-FOUNDATION-02`: Identify missing ownership checks in a simple access scenario |
| RQM-53338A249C50 | Protecting a multi-tenant project API | MS-FS13 / Trung cấp | Add checks on user, tenant and project for each protected API operation | `MS-FS13-INTERMEDIATE-01`: Specify trusted actor, organization and resource checks for protected operations |
| | | | Write tests for permitted, refused and cross-tenant requests | `MS-FS13-INTERMEDIATE-02`: Verify allowed and denied cases including cross-organization access |
| RQM-45F1034C455E | Reviewing delegated access during permission changes | MS-FS13 / Nâng cao | Evaluate whether delegated users and background jobs follow the same permission policy | `MS-FS13-ADVANCED-01`: Evaluate authorization consistency across delegated and asynchronous actions |
| | | | Decide how revoked or outdated grants are handled while operations are still in progress | `MS-FS13-ADVANCED-02`: Justify policy decisions under stale grants and concurrent changes |
| RQM-F6DB2919E556 | Reasoning about an account transfer | MS-FS14 / Nền tảng | Describe how commit and rollback keep two account balances in step during a transfer | `MS-FS14-FOUNDATION-01`: Explain commit and rollback for related database changes |
| | | | Spot the failure point where money could disappear if the two updates were not grouped | `MS-FS14-FOUNDATION-02`: Identify a partial-update failure that violates a business invariant |
| RQM-47EB270FF841 | A booking and payment record | MS-FS14 / Nền tảng | Explain why a booking row and its payment row must be saved or discarded together | `MS-FS14-FOUNDATION-01`: Explain commit and rollback for related database changes |
| | | | Trace what is left in the database when the second write fails and nothing is undone | `MS-FS14-FOUNDATION-02`: Identify a partial-update failure that violates a business invariant |
| RQM-8DD629D58323 | Protecting inventory reservations | MS-FS14 / Trung cấp | Decide transaction start and end points for reserving the last unit of stock | `MS-FS14-INTERMEDIATE-01`: Define transaction boundaries for a concurrent reservation |
| | | | Test simultaneous reservations to show that stock can never become negative | `MS-FS14-INTERMEDIATE-02`: Check rollback and competing updates against a stated invariant |
| RQM-47C78D8480BF | A limited-seat booking transaction | MS-FS14 / Trung cấp | Implement seat booking so that clashing attempts cannot oversell an event | `MS-FS14-INTERMEDIATE-01`: Define transaction boundaries for a concurrent reservation |
| | | | Retry a failed booking attempt without creating a second reservation | `MS-FS14-INTERMEDIATE-02`: Check rollback and competing updates against a stated invariant |
| RQM-D3B28CE0F87E | Reviewing a contended allocation workflow | MS-FS14 / Nâng cao | Compare isolation levels, explicit locking and retries for a heavily competed allocation | `MS-FS14-ADVANCED-01`: Evaluate isolation, lock and retry alternatives under contention |
| | | | Weigh correctness against throughput when choosing among these approaches | `MS-FS14-ADVANCED-02`: Justify correctness and throughput trade-offs for overlapping transactions |
| RQM-3CF437DB0428 | A concurrent credit-allocation process | MS-FS14 / Nâng cao | Identify lost updates and write skew in parallel credit allocation | `MS-FS14-ADVANCED-01`: Evaluate isolation, lock and retry alternatives under contention |
| | | | Choose a locking sequence that prevents deadlock between overlapping allocations | `MS-FS14-ADVANCED-02`: Justify correctness and throughput trade-offs for overlapping transactions |
| RQM-AEC0B7987AFC | Recognizing duplication in order rules | MS-FS15 / Nền tảng | Point out repeated logic and mixed concerns inside one long order-rule function | `MS-FS15-FOUNDATION-01`: Identify duplication and mixed responsibilities in a small function |
| | | | Explain how tests that capture today's output protect the code during later edits | `MS-FS15-FOUNDATION-02`: Explain how characterization checks protect existing behavior |
| RQM-CDFE062DD04E | Separating a coupled checkout service | MS-FS15 / Trung cấp | Plan a sequence of small steps to separate pricing, payment and email logic | `MS-FS15-INTERMEDIATE-01`: Plan incremental restructuring of a coupled service |
| | | | Keep the service's public behaviour unchanged using targeted regression tests | `MS-FS15-INTERMEDIATE-02`: Preserve public behavior with focused regression checks |
| RQM-3EB85A87E1C3 | Restructuring a legacy pricing subsystem | MS-FS15 / Nâng cao | Compare ways to divide a legacy pricing subsystem into clearer modules | `MS-FS15-ADVANCED-01`: Evaluate alternative decompositions for a legacy subsystem |
| | | | Plan a step-by-step migration with compatibility checks while feature work continues | `MS-FS15-ADVANCED-02`: Justify migration steps and compatibility checks under ongoing change |
| RQM-5EC010180AD5 | Reading a pull-request check | MS-FS16 / Nền tảng | Explain what event starts a pipeline and which build and test jobs it runs | `MS-FS16-FOUNDATION-01`: Explain triggers, jobs and build-test artifacts in a pipeline |
| | | | Describe how a failed check prevents a risky change from being merged | `MS-FS16-FOUNDATION-02`: Identify how a failing check blocks an unsafe merge |
| RQM-9FDABE9A3731 | Building a repeatable verification pipeline | MS-FS16 / Trung cấp | Create a pipeline that installs pinned dependencies, builds the app and runs its tests the same way each time | `MS-FS16-INTERMEDIATE-01`: Specify a reproducible build and test workflow for a web application |
| | | | Keep logs, test reports and screenshots as downloadable artifacts when a job fails | `MS-FS16-INTERMEDIATE-02`: Handle dependency setup and diagnostic artifacts on failure |
| RQM-B7884284AF1C | Reviewing a secure parallel build workflow | MS-FS16 / Nâng cao | Judge caching, parallel jobs and isolation in a slow shared pipeline | `MS-FS16-ADVANCED-01`: Evaluate pipeline isolation, caching and parallelization trade-offs |
| | | | Decide how to keep checks reliable when untrusted contributions run on limited build machines | `MS-FS16-ADVANCED-02`: Justify reliable checks under untrusted changes and constrained runners |

## 5. Kiểm tra độc lập văn bản

Quy tắc: No 4-word sequence shared between a module outcome and the outcomes of its skill-knowledge pair; description must not contain the skill researchFocus phrase.

Số module còn chuỗi 4 từ trùng với outcome skill: 0.

