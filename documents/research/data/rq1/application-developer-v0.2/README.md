# Catalog benchmark Application Developer v0.2

Ngày 03/12/2026. **Bản nháp chưa được nhóm thẩm định duyệt và chưa khóa.** Dựng từ [v0.1](../application-developer-v0.1/README.md) bằng `tools/build_application_developer_catalog_v02.py`.

## Thay đổi so với v0.1

1. **Văn bản module viết lại độc lập.** Ở v0.1, `learningOutcomes` của module chép nguyên câu outcome của skill, và `description` sinh từ một khuôn có chứa `researchFocus` của skill. Hệ quả:
   - Lọc theo nội dung chỉ cần dò chữ trùng.
   - Người chấm mù cũng chỉ cần dò câu trùng giữa nhu cầu và thẻ module.

   Ở v0.2, cả 72 module có mô tả theo tình huống và hoạt động học, và outcomes diễn đạt lại. Validator chặn mọi chuỗi 4 từ trùng giữa outcome module và outcome skill, và chặn mô tả chứa `researchFocus`.
2. **Ma trận truy vết.** [TRACEABILITY_MATRIX.md](TRACEABILITY_MATRIX.md) (bản máy đọc: `traceability.json`) gồm:
   - Vì sao vai trò cần từng skill, theo DDaT, SFIA 9, MDN, OWASP ASVS 5.0.0, PostgreSQL và GitHub Actions.
   - Mức yêu cầu theo Junior/Middle/Senior so với DDaT.
   - Cơ sở của 31 cạnh tiên quyết.
   - Mỗi outcome của module phủ outcome nào của skill.
3. **Giữ nguyên:** mã module, tiêu đề, cấp kiến thức, phạm vi, teaching bindings, skills, requirements và prerequisites. 500 hồ sơ và gold50 vẫn dùng được, vì chúng chỉ tham chiếu skill/requirement. Module có `revision=2`, `contentVersion=research-ad-0.2`. Skill vẫn ở `research-ad-0.1`.

## Kết quả đối chiếu nguồn (tóm tắt)

- **Requirements:** 56/58 dòng khớp khoảng mức DDaT theo quy ước của nhóm.
  - MS-FS10 (Semantic HTML) ở Middle và Senior chỉ yêu cầu Nền tảng, thấp hơn mức DDaT của skill được ánh xạ. Đây là quyết định thu hẹp phạm vi.
  - MS-FS08 (code review) và MS-FS15 (refactoring) không yêu cầu ở Junior. Đây là quyết định của nhóm.
- **Prerequisites:** 7/31 cạnh có nguồn hỗ trợ (MDN, GitHub Actions). 24 cạnh còn lại là lý do logic của nhóm, ghi rõ trong ma trận.
- **Giới hạn nguồn:**
  - Ánh xạ sang DDaT dựa trên tên skill, vì đa số trang mô tả skill DDaT chưa được đọc.
  - 9 skill SFIA chỉ đọc mục lục.
  - Chưa xác minh số chương của ASVS.

## Chưa làm

- Nhóm thẩm định rà `review-items.json` (đã thêm mục `traceability` cho từng skill) rồi mới khóa.
- Fixture của trang benchmark (`frontend/public/fixtures/rq1-catalog/`) **vẫn là v0.1**. Chuyển sang v0.2 sẽ làm thay đổi Top 5 của C0 và kết quả RQ1 đã chạy, nên cần làm như một lần chạy mới, không ghi đè `results/rq1/20261125-rerun/`.

## Dựng và kiểm tra

```sh
python3 documents/research/tools/build_application_developer_catalog_v02.py
python3 documents/research/tools/validate_application_developer_catalog.py --catalog documents/research/data/rq1/application-developer-v0.2 --output documents/research/data/rq1/application-developer-v0.2/validation-report.json
```
