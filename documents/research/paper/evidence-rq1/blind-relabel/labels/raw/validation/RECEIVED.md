# Phiếu kiểm chứng 12 hồ sơ đã nhận (13/12/2026), CHƯA DÙNG LÀM NHÃN

Bản gốc, không chỉnh sửa. Checksum: [SHA256SUMS.txt](SHA256SUMS.txt).

Đủ 165/165 ô điểm, mọi ô đều thuộc {0, 1, 2}. **Không dùng** cho paper cho đến khi xác minh được người chấm và cách chấm, vì:

- Phần thông tin người chấm để trống.
- Toàn bộ 165 lý do chỉ gồm 5 câu mẫu lặp nguyên văn. Nhận xét chung để trống ở cả 12 hồ sơ.
- 26 module dạy đúng nhu cầu được cho điểm 1 với lý do "hồ sơ đã đạt bài kiểm tra đầu vào". Trong khi đó phiếu ghi mọi nhóm nhu cầu là "Không đạt bài kiểm tra đầu vào" (214/214 nhóm nhu cầu ở Gold50). Như vậy lý do mâu thuẫn với chính dữ liệu trong phiếu.
- 4 hồ sơ có toàn bộ module cùng điểm 1, không có ưu tiên nào.
- File được tạo lúc 07:03 UTC và lưu lần cuối lúc 07:23 UTC: khoảng 20 phút cho 165 lượt chấm có lý do. File lưu bằng công cụ không ghi tên người sửa, giống phiếu pilot `RQ1_Blind_2.xlsx`.

---

# Phiếu kiểm chứng lần 2 (`RQ1_Validation_Subset_12_Reviewer_v2.xlsx`), nhận 13/12/2026, CHƯA DÙNG LÀM NHÃN

Bản gốc nhận dưới tên `RQ1_Validation_Subset_12.xlsx`, đổi tên khi lưu để không trùng với phiếu trống. Checksum ở [SHA256SUMS.txt](SHA256SUMS.txt).

Đủ 165/165 ô, có ưu tiên ở cả 12 hồ sơ, nhận xét chung đầy đủ. 60/165 điểm khác lần 1. **Không dùng** cho paper, vì:

- Điểm là một hàm xác định của nhãn bằng chứng in trong phiếu, đúng 165/165 ô, không có ngoại lệ nào. Đối chiếu kỹ năng–mức của module (teaching-bindings) với Phần 1: nhóm "Không đạt" thì 2 (54/54); nhóm "Đạt bài kiểm tra đầu vào" thì 1 (56/56); nhóm "Đã có bằng chứng chính thức" thì 0 (13/13); không thuộc yêu cầu thì 0 (3/3); lệch mức thì 0 (16 ô) hoặc 1 (23 ô).
- Đây cũng là quy tắc mà G0 dùng để xếp hạng. Vì vậy nhãn này không độc lập với hệ thống, và chỉ lặp lại chỉ số ràng buộc (Bảng 4b).
- 116 lý do sinh từ 17 câu mẫu có chỗ trống. Nhận xét chung theo cùng một khuôn và có đếm số lượng.
- File được lưu bằng openpyxl (`Application: Microsoft Excel Compatible / Openpyxl 3.1.5`, lần sửa cuối 07:32 UTC, 9 phút sau phiếu lần 1). Nếu sửa trong Excel thì trường này sẽ đổi thành Microsoft Excel. Như vậy nhiều khả năng phiếu được điền bằng script hoặc công cụ AI, không phải do người chấm trực tiếp trong Excel.

Kiểm tra lại phiếu lần 1 bằng cùng cách đối chiếu: 54 module thuộc nhóm "Không đạt" thì 22 được 2, 26 được 1, 6 được 0. Kết quả khớp với ghi chú ở trên.
