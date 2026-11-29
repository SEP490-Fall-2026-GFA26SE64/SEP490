# Script thuyết trình 3 câu hỏi nghiên cứu (RQ1–RQ3)

Thời lượng gợi ý: khoảng 3–4 phút. Phần này nói overview sau khi đã trình bày main flow.
Số liệu lấy từ lần chạy cuối ngày 26/11/2026 (`documents/research/results/*/20261126-final/`).

---

## Mở đầu (~20 giây)

> Sau phần main flow, nhóm em xin trình bày ngắn phần nghiên cứu. Nhóm đặt ra 3 câu hỏi để kiểm chứng ba điểm cốt lõi của hệ thống:
> gợi ý học phần có **đúng** không (RQ1), truy vấn đồ thị có **đủ nhanh** khi dữ liệu lớn lên không (RQ2), và lộ trình thích ứng có **hiệu quả hơn** lộ trình cố định không (RQ3).
> Cả ba thí nghiệm đều chạy lại được bằng script, kết quả được lưu kèm manifest và checksum.

## RQ1 — Độ phù hợp của gợi ý (~1 phút)

> **Câu hỏi:** Thuật toán duyệt đồ thị có gợi ý học phần sát với đánh giá của chuyên gia hơn so với phương pháp lọc theo nội dung hay không?
>
> **Cách làm:** Nhóm dựng một catalog cho vị trí Application Developer gồm 20 kỹ năng và 72 học phần, cùng 50 hồ sơ nhân viên giả lập được giữ riêng để đánh giá. Hai chuyên gia chọn độc lập 5 học phần nên học cho từng hồ sơ; phần giao của hai danh sách là đáp án tham chiếu.
> Nhóm so sánh hai phương pháp: **G0** khớp theo cấu trúc đồ thị (kỹ năng thiếu → học phần dạy kỹ năng đó), và **C0** là TF‑IDF so khớp văn bản, đóng vai baseline.
>
> **Kết quả:** Hit Rate@5 của G0 là **96%** (48/50 hồ sơ), C0 là **82%**. Trung bình G0 trùng **2,30/5** học phần với chuyên gia, C0 chỉ **1,28/5**. Chênh lệch +14 điểm phần trăm, khoảng tin cậy 95% từ +6 đến +24. G0 tốt hơn ở 29 hồ sơ, bằng ở 21 và **không thua ở hồ sơ nào**.
>
> **Ý nghĩa:** Ánh xạ tường minh giữa kỹ năng và học phần trong đồ thị cho gợi ý sát với chuyên gia hơn so khớp văn bản.

## RQ2 — Độ trễ truy vấn đồ thị (~1 phút)

> **Câu hỏi:** Truy vấn tìm đường tiên quyết sâu 3 đến 5 bước trên Neo4j chậm đi bao nhiêu khi đồ thị tăng từ 1.000 lên 10.000 node?
>
> **Cách làm:** Nhóm dựng ba đồ thị Neo4j tách biệt 1k, 5k và 10k node, mỗi node trung bình 1,8 cạnh, chạy trong container giới hạn tài nguyên (256 MB heap, 1,5 CPU). Mỗi lượt chạy 50 truy vấn khởi động rồi đo 1.000 truy vấn; mỗi quy mô chạy 3 vòng, đổi thứ tự giữa các vòng để tránh thiên lệch.
>
> **Kết quả:** Độ trễ trung vị P50 là **3,2 ms** ở 1k, **3,9 ms** ở 5k và **5,1 ms** ở 10k node. P95 tương ứng 6,6 / 8,9 / 12,0 ms.
> Khi đồ thị lớn gấp 10 lần, độ trễ chỉ tăng khoảng **1,6 lần** ở P50 và vẫn dưới **15 ms** ở P95.
>
> **Ý nghĩa:** Trong khoảng quy mô này, truy vấn tiên quyết sâu đủ nhanh để dùng trực tiếp khi sinh lộ trình, không cần tính trước hay cache.

## RQ3 — Hiệu quả lộ trình thích ứng (~1 phút 15 giây)

> **Câu hỏi:** Lộ trình được tính lại động theo kết quả đánh giá có đưa người học tới gần hồ sơ vị trí mục tiêu hơn lộ trình tĩnh định sẵn hay không?
>
> **Cách làm:** Nhóm mô phỏng 100 hồ sơ (Junior, Middle, Senior), mỗi hồ sơ lặp lại 30 lần với seed cố định, cùng ngân sách 40 đơn vị hoạt động học và đánh giá. Ba chính sách được so sánh trên cùng hồ sơ và cùng seed:
> - **S0:** lộ trình tĩnh, cố định từ đầu;
> - **A0:** lộ trình thích ứng — điểm quan trọng là A0 gọi **đúng service tính lại lộ trình của ứng dụng**, không cài lại logic riêng cho thí nghiệm;
> - **S1:** lộ trình tĩnh nhưng thêm sẵn mọi tiên quyết ngay từ đầu, dùng để kiểm tra độ nhạy.
>
> Thước đo là **D** — tỷ lệ yêu cầu mục tiêu chưa đạt; D càng nhỏ càng tốt.
>
> **Kết quả:** Sau ngân sách 40, D của S0 là **0,613**, A0 là **0,570**. A0 rút ngắn khoảng cách **0,043**, khoảng tin cậy 95% từ 0,034 đến 0,052. A0 tốt hơn ở 72/100 hồ sơ, hòa 27, thua 1. Kết quả giữ nguyên chiều ở cả 10 cấu hình phân tích độ nhạy.
>
> Nhóm cũng nêu rõ: S1 còn thấp hơn A0 một chút (0,557). Nghĩa là lợi thế của A0 là so với lộ trình tĩnh **không** mở rộng tiên quyết; nếu biết trước toàn bộ tiên quyết thì lộ trình tĩnh cũng làm được tương đương. Điểm mạnh của A0 là không cần biết trước, mà tự bổ sung khi có bằng chứng.

## Kết luận và giới hạn (~20 giây)

> Tóm lại: gợi ý dựa trên đồ thị sát chuyên gia hơn baseline, truy vấn đồ thị đủ nhanh ở quy mô 10.000 node, và lộ trình thích ứng giúp người học tiến gần mục tiêu hơn lộ trình tĩnh.
> Các kết quả hiện ở mức **pilot**: hồ sơ là dữ liệu giả lập, catalog và mô phỏng RQ3 vẫn cần chuyên gia độc lập rà soát. Nhóm em xin hết phần nghiên cứu.
