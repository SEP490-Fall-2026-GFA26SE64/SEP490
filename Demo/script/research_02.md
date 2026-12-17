# Kịch bản thuyết trình: Nghiên cứu Khoa học RQ2 (Neo4j vs. PostgreSQL)
## Trọng tâm: Khả năng Mở rộng (Scalability) & Độ ổn định Truy vấn Đồ thị Tri thức

---

### 🎙️ Lời thoại trình bày:

> *"Đến với RQ2, câu hỏi nghiên cứu nhóm em muốn tìm hiểu là tốc độ trung bình truy vấn tìm đường đi từ 3 đến 5 bước nhảy giữa Neo4j và PostgreSQL sẽ thay đổi như thế nào khi biểu đồ mở rộng từ 1.000 node lên 10.000 node.*
>
> *Về Setup, nhóm em giả lập 8 tầng và 9 mối quan hệ, chạy 50 lượt warm-up và đo trên 1.000 truy vấn cho cả hai database ở hai mức: 1k node và 10k node.*
>
> *Trên biểu đồ so sánh, cột xanh là Neo4j và cột cam là PostgreSQL. Nếu chỉ dựa vào giá trị trung bình (Mean), mình sẽ không thấy hết toàn cảnh và cũng không biết tốc độ truy vấn có thực sự ổn định hay không. Vì vậy, nhóm em đo thêm P50 để xác định chính xác trải nghiệm thông thường của người dùng, và P95 để đánh giá trải nghiệm khi hệ thống gặp tải lớn hoặc các truy vấn phức tạp hơn.*
>
> *Ở 1k node, trung bình Neo4j nhanh hơn 4,26 lần so với PostgreSQL, và P50, P95 của cả hai đều khá ổn định. Khi lên 10k node, Neo4j nhanh hơn 6,91 lần, trong khi P50 và P95 của Neo4j chỉ tăng thêm khoảng 3 ms, còn PostgreSQL tăng thêm gần 34 ms ở P95. Nhờ đó, nhóm em xác nhận Neo4j truy vấn ổn định hơn PostgreSQL và có khả năng scalability tốt."*

---

## 💡 Bảng tóm tắt nhanh để liếc nhìn khi thuyết trình

| Phần | Nội dung chính | Con số cần nhớ |
| :--- | :--- | :--- |
| **Câu hỏi RQ2** | Tốc độ trung bình truy vấn 3–5 bước nhảy giữa Neo4j vs. PostgreSQL khi mở rộng đồ thị | `1.000` node $\rightarrow$ `10.000` node |
| **Setup** | Giả lập 8 tầng, 9 mối quan hệ cho cả 2 database | `50` warm-up; `1.000` truy vấn đo ở `1k` & `10k` |
| **Ý nghĩa P50 & P95** | Tránh nhìn mỗi Mean; đo trải nghiệm phổ biến (`P50`) và tải lớn/phức tạp (`P95`) | Cột xanh = Neo4j; Cột cam = PostgreSQL |
| **Kết quả 1k node** | Neo4j nhanh hơn PostgreSQL; P50 & P95 cả hai ổn định | **4,26 lần** (`4.74` vs `20.18` ms) |
| **Kết quả 10k node** | Neo4j tăng ~3 ms ở P50/P95; PostgreSQL tăng gần 34 ms ở P95 | **6,91 lần** (`6.10` vs `42.13` ms; P95 Neo4j `9.32` ms vs PG `71.67` ms) |
