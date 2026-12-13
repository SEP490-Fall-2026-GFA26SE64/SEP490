# RQ3: Kịch bản "tiên quyết chưa đạt nhưng thực ra đã biết" (13/12/2026)

Phân tích độ nhạy bổ sung, **chưa đưa vào paper**. Mục đích là kiểm tra lập luận ở mục 6.3 của paper: A0 sẽ hơn S1 khi một số kỹ năng tiên quyết "chưa đạt" thực ra người học đã biết.

## Cách làm
- Lấy đúng tập tiên quyết chưa đạt mà S1 đưa lên đầu lộ trình, bỏ các yêu cầu đã là learning need.
- Mỗi yêu cầu trong tập đó được đánh dấu "đã biết" với xác suất bằng `share`. Khi đó kiến thức ẩn ban đầu của nó được rút trong khoảng 0.80–0.95, tức bằng mức của yêu cầu đã có bằng chứng chính thức. Yêu cầu vẫn **không** có bằng chứng chính thức.
- Các lần rút được khóa theo seed, người học và yêu cầu, nên cả ba chính sách gặp cùng một tập người học.
- Các tham số còn lại giữ như cấu hình chính: η = 0.2, λ = 0.5, chi phí 1, ngân sách 40, 100 hồ sơ × 30 replicate, seed 20261125.
- Code:
  - Tham số `latentKnownPrerequisiteShare` trong `Rq3SimulationRunner.java`, mặc định 0.
  - Driver `Rq3LatentPrerequisiteSensitivity.java`.
  - Lần chạy này không ghi vào thư mục run gốc và không sửa fixture của frontend.
- Kiểm tra tái lập: dòng `share = 0` cho lại đúng số của paper (D = 0.6128 / 0.5701 / 0.5565). 15 test RQ3 đều pass.

## Kết quả (ngân sách 40)

| share | D S0 | D A0 | D S1 | S1 − A0 [95% CI] | A0 tốt hơn / hòa / kém S1 | Đóng hết lỗ hổng S0 / A0 / S1 |
|---:|---:|---:|---:|---|---|---|
| 0 | 0.6128 | 0.5701 | 0.5565 | −0.0136 [−0.0177, −0.0098] | 0 / 31 / 69 | 49.4% / 61.8% / 64.4% |
| 0.25 | 0.6076 | 0.5690 | 0.5541 | −0.0149 [−0.0190, −0.0111] | 0 / 27 / 73 | 54.1% / 63.1% / 65.8% |
| 0.50 | 0.6029 | 0.5681 | 0.5516 | −0.0165 [−0.0208, −0.0126] | 0 / 27 / 73 | 58.0% / 65.0% / 67.3% |
| 0.75 | 0.5985 | 0.5677 | 0.5493 | −0.0184 [−0.0229, −0.0142] | 0 / 27 / 73 | 63.1% / 67.5% / 68.7% |
| 1.00 | 0.5932 | 0.5662 | 0.5465 | −0.0197 [−0.0244, −0.0154] | 0 / 27 / 73 | 69.3% / 69.6% / 70.2% |

Giả thuyết **bị bác bỏ**: khi tiên quyết đã biết càng nhiều thì S1 càng hơn A0. A0 vẫn hơn S0 ở mọi mức, nhưng khoảng cách thu hẹp dần từ +0.043 xuống +0.027.

## Cơ chế
Theo `RuleAssessmentDecision.decide`, mỗi bài kiểm tra kỹ năng có thêm nhóm câu hỏi cho các kỹ năng tiên quyết. Nếu một nhóm tiên quyết trượt:
- Khi tiên quyết **đã có bằng chứng chính thức**: chỉ ghi nhận để ôn lại, kỹ năng chính vẫn được công nhận.
- Khi tiên quyết **chưa có bằng chứng**: kỹ năng chính bị giữ lại (`WAITING_SUPPLEMENT`).

S1 thi lấy bằng chứng cho tiên quyết ngay từ đầu. Việc này rẻ khi người học đã biết. Sau đó, mỗi lần nhóm tiên quyết trượt do ngẫu nhiên thì kỹ năng chính không bị chặn nữa. A0 không bao giờ thi riêng một tiên quyết đã biết, nên vẫn có thể bị chặn ngẫu nhiên. Vì thế A0 vẫn bổ sung trung bình 0.87 tiên quyết ở mức share = 1. Như vậy chi phí "học thừa" của S1 không hề thừa: nó mua được bằng chứng chính thức.
