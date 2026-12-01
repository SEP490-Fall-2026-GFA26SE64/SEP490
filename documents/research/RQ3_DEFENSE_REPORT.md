# BÁO CÁO KẾT QUẢ RQ3 VÀ HƯỚNG DẪN BẢO VỆ TRƯỚC HỘI ĐỒNG

> Mọi con số trong tài liệu này lấy từ 2 lần chạy:
> - [results/rq3/20261129-until-completion/report.json](results/rq3/20261129-until-completion/report.json): phân tích phụ, chạy tới khi hoàn thành lộ trình.
> - [results/rq3/20261126-final/report.json](results/rq3/20261126-final/report.json): kết quả đã đăng ký, ngân sách 40.
>
> Hồ sơ kiểm chứng: [evidence/rq3/20261129-until-completion](evidence/rq3/20261129-until-completion/README.md). Bộ mô phỏng và rubric vẫn ở trạng thái **chờ chuyên gia rà soát**.
>
> **Tái lập (29/11/2026):** mỗi chế độ được chạy lại thêm 3 lần với cùng đầu vào và cùng seed `20261125`. Cả 3 lần đều cho `report.json` trùng từng byte với bản đã lưu.
> - Chạy tới khi hoàn thành: SHA-256 `8e307b6f…`.
> - Ngân sách 40: chỉ khác mã băm của file runner, mọi con số giống hệt.
>
> Vì vậy các con số dưới đây là con số cuối cùng.

---

### 📌 Câu hỏi nghiên cứu đã đăng ký (RQ3)
> *"Does dynamic pathway recalculation (Knowledge Tracing) result in a mathematically shorter distance to the Target Role profile compared to static predefined pathways?"*

"Knowledge Tracing" ở đây nghĩa là **tính lại lộ trình theo bằng chứng thi**, không phải mô hình Bayesian Knowledge Tracing.

Ba chính sách được so sánh, cùng nhắm tới một Target Role:
- **S0, tĩnh chuẩn:** chỉ học các môn còn thiếu theo baseline, không bổ sung môn tiên quyết.
- **A0, động:** khi bài thi cho thấy hổng môn tiên quyết, hệ thống bổ sung đúng môn đó vào lộ trình. Đây là luồng runtime thật của hệ thống.
- **S1, tĩnh mở rộng:** giao toàn bộ môn tiên quyết chưa đạt ngay từ đầu.

---

## 1. Trả lời trực tiếp

**CÓ, so với lộ trình tĩnh chuẩn S0. KHÔNG, so với lộ trình tĩnh mở rộng S1: S1 ngắn hơn A0 một chút.**

Kết quả khi chạy tới khi hoàn thành (100 hồ sơ × 30 lần lặp; cả 3.000 lượt của mỗi chính sách đều hoàn thành):
- **A0 ngắn hơn S0 trung bình 7.34 bước** (CI 95% [+5.80, +9.05]). Xét từng hồ sơ: A0 thắng 72, hòa 28, **không thua hồ sơ nào**.
- **S1 ngắn hơn A0 trung bình 0.90 bước** (CI 95% [−1.08, −0.73]). Xét từng hồ sơ: A0 thắng 0, hòa 41, thua 59.

Kết quả đã đăng ký ở ngân sách 40 cùng chiều: A0 thắng S0 ở 72 hồ sơ, hòa 27, thua 1. ΔD = +0.0427, CI [+0.034, +0.052]. Ở đây S1 cũng tốt hơn A0: ΔD = −0.0136.

---

## 2. Bảng chỉ số (chạy tới khi hoàn thành)

Cách tính:
- **Tổng số bước = Số môn được giao + Số lần thi lại.**
- Tỷ lệ dậm chân = số lần thi lại / tổng số bước.
- Giờ lãng phí = số lần thi lại × 2 giờ. Con số 2 giờ chỉ là **giả định minh họa**.

| Chỉ số | S0 (tĩnh chuẩn) | A0 (động) | S1 (tĩnh mở rộng) |
|---|---:|---:|---:|
| Số môn được giao | 4.32 | 5.59 | 5.67 |
| Số lần thi lại (Mean Retakes) | 20.96 | 12.35 | 11.37 |
| Tổng số bước (TB / trung vị / p90) | **25.28** / 21 / 53 | **17.94** / 16 / 34 | **17.04** / 15 / 32 |
| Tỷ lệ bước dậm chân | 82.9% | 68.8% | 66.7% |
| Giờ lãng phí ước tính (2h/lần thi lại) | 41.9 | 24.7 | 22.7 |
| Đối đầu per-profile so với A0 (A0 thắng / hòa / thua) | 72 / 28 / 0 | — | 0 / 41 / 59 |

Cách đọc bảng:
- **S0 giao ít môn nhất nhưng đi xa nhất.** Học viên S0 không được học môn tiên quyết, nên rớt đi rớt lại cùng một môn. 83% số bước của S0 là thi lại.
- **A0 giao thêm khoảng 1.27 môn mỗi người** (số yêu cầu bù trung bình 1.27). Nhờ vậy số lần thi lại giảm từ 20.96 xuống 12.35 và tiết kiệm khoảng 17 giờ cho mỗi người (theo giả định 2h/lần).
- **S1 giao nhiều môn nhất (5.67) nhưng tổng số bước thấp nhất.** Trong mô phỏng này, học trước toàn bộ tiên quyết không gây "học thừa" đáng kể: S1 chỉ giao hơn A0 khoảng 0.08 môn mỗi người.

Kết quả cùng chiều ở Junior, Middle và Senior. A0 so với S0 chênh +6.9 đến +7.6 bước; S1 so với A0 chênh −0.8 đến −1.0 bước.

---

## 3. Câu hỏi "thi nhiều lần thì nhớ đề?"

Học viên **không được xem đáp án đúng**. Họ chỉ thấy đáp án mình đã chọn và số câu đúng của từng nhóm. Vì vậy, nhớ đề ở đây nghĩa là **loại được phương án sai đã chọn**, không phải biết đáp án.

Mô phỏng nhớ đề:
- Câu hỏi lấy từ ngân hàng hữu hạn và có thể lặp lại. Ngân hàng seed thật có 3 câu cho mỗi kỹ năng và cấp độ, mỗi câu 4 lựa chọn.
- Sau một nhóm 0/2, học viên nhớ từng câu với xác suất μ và loại phương án sai đã chọn.
- Quy tắc áp như nhau cho cả 3 chính sách.
- Mỗi lần trong 30 lần lặp đều **reset trí nhớ**, tức bắt đầu với học viên giả lập mới. Trí nhớ chỉ tích lũy qua các lần thi trong cùng một lượt chạy, không mang sang lần lặp khác hay chính sách khác.

| Ngân hàng, μ | S0 − A0 (bước) | A0 thắng / hòa / thua so với S0 | S1 − A0 (bước) |
|---|---:|---|---:|
| Không nhớ đề | +7.34 | 72 / 28 / 0 | −0.90 |
| 3 câu (thật), μ = 0.3 | +5.08 | 72 / 28 / 0 | −0.85 |
| 3 câu (thật), μ = 0.6 | +3.79 | 70 / 30 / 0 | −0.79 |
| 2 câu (1 bộ đề), μ = 0.6 | +2.95 | 67 / 32 / 1 | −0.75 |

Kết luận phần này:
- Nhớ đề **giúp S0 nhiều nhất**, vì S0 thi lại nhiều nhất. Khoảng cách giữa S0 và A0 thu hẹp lại nhưng **A0 vẫn ngắn hơn S0 có ý nghĩa ở mọi dòng**.
- Phần S0 rút ngắn được là nhờ **đậu bằng loại trừ phương án, không phải nhờ kiến thức thật**. Với ngân hàng thật và μ = 0.6, S0 trung bình có 0.25 lần đậu nhờ loại trừ trên mỗi lượt chạy.

---

## 4. Giới hạn cần nói thẳng

1. **S1 nhỉnh hơn A0.** Lợi ích của A0 so với S0 không chứng minh rằng phản ứng theo bằng chứng tốt hơn việc học trước mọi tiên quyết.
   - Cả A0 và S1 đều dựa trên cùng bản đồ tiên quyết đã khai báo. Khác biệt là A0 chỉ bổ sung khi có bằng chứng thi trượt, còn S1 giao trước mọi tiên quyết chưa đạt.
   - Trong mô phỏng này hai cách cho kết quả gần nhau, và S1 nhỉnh hơn.
2. **Đây là mô phỏng.** Kết quả không phải số giờ tiết kiệm thật, cũng không phải năng suất nhân sự. Con số 2 giờ cho mỗi lần thi lại là giả định.
3. **Cohort là pilot.** 100 hồ sơ tổng hợp: 34 Junior, 33 Middle, 33 Senior. Bộ mô phỏng và rubric đang chờ chuyên gia rà soát.

---

## 5. Kịch bản trả lời mẫu (2 phút)

> **Giám khảo hỏi:** *"Lộ trình động có giúp đi tới vị trí mục tiêu ngắn hơn lộ trình tĩnh không? Số liệu là gì?"*

> *"Kính thưa Hội đồng,*
>
> *Nhóm đo quãng đường tới khi hoàn thành lộ trình bằng **tổng số bước = số môn được giao + số lần thi lại**. Mô phỏng gồm 100 hồ sơ kỹ sư, mỗi hồ sơ chạy 30 lần, và mọi lượt đều chạy tới khi hoàn thành.*
>
> ***So với lộ trình tĩnh chuẩn S0:** S0 chỉ giao 4.32 môn, nhưng học viên phải thi lại gần 21 lần vì thiếu kiến thức nền, nên tổng quãng đường là 25.3 bước. Lộ trình động A0 phát hiện lỗ hổng qua bài thi và bổ sung đúng môn tiên quyết. Số lần thi lại giảm còn 12.4 và tổng quãng đường còn 17.9 bước, tức ngắn hơn 7.3 bước. A0 ngắn hơn ở 72 hồ sơ, bằng ở 28, và không thua hồ sơ nào.*
>
> ***Về việc nhớ đề:** hệ thống không hiện đáp án, nên nhóm mô phỏng việc học viên loại được phương án sai đã chọn, với ngân hàng thật 3 câu cho mỗi kỹ năng. S0 được lợi nhiều nhất, nhưng A0 vẫn ngắn hơn khoảng 3.8 đến 5 bước. Phần S0 rút ngắn được là đậu nhờ loại trừ, không phải nhờ kiến thức.*
>
> ***Giới hạn:** phương án tĩnh mở rộng S1, tức học trước toàn bộ tiên quyết, còn ngắn hơn A0 khoảng 0.9 bước. Vì vậy nhóm không khẳng định A0 là tối ưu. Kết luận chỉ là: tính lại lộ trình theo bằng chứng ngắn hơn rõ rệt so với lộ trình tĩnh chuẩn, và gần với phương án học trước mọi tiên quyết.*
>
> *Em xin cảm ơn Hội đồng."*
