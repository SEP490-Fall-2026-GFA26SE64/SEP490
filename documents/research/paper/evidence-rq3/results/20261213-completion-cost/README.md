# RQ3: Chi phí tới khi học xong (13/12/2026)

Dùng cho Bảng 7b trong paper.

## Cách làm
- Giữ nguyên cấu hình chính: cùng người học, cùng chuỗi ngẫu nhiên, cùng ba chính sách, η = 0.2, λ = 0.5, chi phí học và thi đều bằng 1.
- Chỉ nâng ngân sách từ 40 lên 400 đơn vị. Mỗi lần chạy dừng khi lộ trình hoàn thành, nên cả 3,000 lần chạy của mỗi chính sách đều học xong và chi phí đo được trực tiếp, không bị cắt.
- Chi phí của một người học là trung bình qua 30 replicate của số đơn vị đã dùng (học + thi, tính cả lần trượt và thi lại).
- Code:
  - `backend/.../research/Rq3CompletionCost.java` ghi `report.json` và `per-profile.csv`.
  - `paper/analysis/rq3_completion_stats.py` ghi `stats.json` (Wilcoxon, rank-biserial, phân tầng).

## Kết quả

| | S0 | A0 | S1 |
|---|---:|---:|---:|
| Chi phí tới khi học xong (đơn vị) | 50.57 | 35.89 | 34.09 |
| Số lần thi lại trung bình | 20.96 | 12.35 | 11.37 |

- S0 − A0 = 14.68 đơn vị, 95% CI [11.56, 17.94], tức A0 rẻ hơn 29%. A0 rẻ hơn ở 74 hồ sơ, hòa 26, đắt hơn 0. Wilcoxon p = 7.7 × 10⁻¹⁴.
- A0 − S1 = 1.80 đơn vị, 95% CI [1.45, 2.16]: S1 rẻ hơn A0 5%. S1 rẻ hơn ở 73 hồ sơ, hòa 26, đắt hơn 1. Wilcoxon p = 9.1 × 10⁻¹⁴.
- 25 hồ sơ đã đạt hết tiên quyết: cả ba chính sách bằng nhau (14.68).

## Quy đổi ra giờ (chỉ minh họa)
Ở mọi chính sách, số lần học luôn bằng số lần thi. Vì vậy số giờ = số lần học × (giờ học một module + giờ một bài thi), và thứ tự giữa ba chính sách không phụ thuộc cách quy đổi. Với giả định 2 giờ học, 1 giờ thi: S0 75.8 giờ, A0 53.8 giờ, S1 51.1 giờ. Đây là con số giả định, không phải đo được.
