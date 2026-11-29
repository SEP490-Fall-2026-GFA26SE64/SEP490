# Hướng dẫn demo RQ1–RQ3 khi hội đồng hỏi

Mỗi RQ có 2 mức demo:
- **Mức A — giao diện (nhanh, khuyên dùng):** mở trang benchmark trong app với tài khoản Platform Admin.
- **Mức B — chạy lại bằng lệnh (khi bị hỏi "có chạy lại được không?"):** chạy script ngay trên terminal.

Chạy mọi lệnh từ thư mục gốc repo.

---

## 0. Chuẩn bị trước buổi bảo vệ (làm trước 15–30 phút)

1. Bật stack chính:
   ```bash
   docker compose up -d
   ```
   Chờ web sẵn sàng rồi mở **http://127.0.0.1:8088/login**.
2. Đăng nhập Platform Admin (giá trị mặc định trong `compose.dev.yml`, nếu `.env` không ghi đè): `platform.admin@adaptlearngraph.com`.
3. Mở sẵn 3 tab trình duyệt (menu bên trái, nhóm "RQn · …"):
   - RQ1: `/platform-admin/rq1-benchmark`
   - RQ2: `/platform-admin/graph-benchmark`
   - RQ3: `/platform-admin/rq3-benchmark`
4. Ở trang RQ1, upload sẵn 2 file (xem mục 1) để khi hỏi chỉ cần chuyển tab.
5. Mở sẵn 1 terminal ở thư mục repo cho mức B. Nếu sẽ demo RQ2 mức B, đặt trước mật khẩu Neo4j cục bộ tự chọn:
   ```bash
   export RQ2_NEO4J_PASSWORD='<mật-khẩu-local-tự-đặt>'
   ```
6. Phương án dự phòng nếu app không lên: mở file kết quả trực tiếp (mục 4).

---

## 1. RQ1 — Độ phù hợp gợi ý (G0 vs C0)

### Mức A — giao diện
1. Vào `/platform-admin/rq1-benchmark`.
2. **Bước 1:** upload `documents/research/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx` (50 hồ sơ).
3. **Bước 2:** upload `documents/research/RQ1_Golden_Set_50_Dong_Thuan.xlsx` (Top 5 đồng thuận của chuyên gia).
4. Chỉ cho hội đồng:
   - Thẻ **Hit Rate@5 (Graph G0 vs CBF C0)**: G0 96% vs C0 82%.
   - Tab **1. Lộ trình kỹ năng & học phần gợi ý**: chọn 1 hồ sơ → kỹ năng thiếu → học phần G0 gợi ý.
   - Tab **2. So sánh G0 và CBF**: Top 5 của G0, C0 và chuyên gia đặt cạnh nhau, ô trùng được đánh dấu.
   - Tab **Catalog**: 20 kỹ năng, 72 học phần.

### Mức B — chạy lại (vài giây)
```bash
node documents/research/tools/run_rq1_shortlist_agreement.mjs demo-hoidong
```
Terminal in ra JSON: G0 48/50, C0 41/50, chênh lệch +0.14 [+0.06, +0.24], thắng/hòa/thua 29/21/0 — trùng với lần chạy cuối.
Lệnh tạo thư mục `documents/research/results/rq1/demo-hoidong/`; xoá sau buổi bảo vệ nếu không muốn giữ.

---

## 2. RQ2 — Độ trễ truy vấn đồ thị 3–5 bước

### Mức A — giao diện
Trang `/platform-admin/graph-benchmark` chỉ chạy được khi đã bật thêm 3 Neo4j benchmark. Làm trước buổi bảo vệ (cần `RQ2_NEO4J_PASSWORD` đã export):
```bash
docker compose -f compose.dev.yml -f compose.rq2-dev.yml up --build -d
```
```bash
bash documents/research/tools/seed-rq2.sh
```
Khi demo:
1. Tab **Cấu hình Benchmark**: chọn quy mô (1k / 5k / 10k), số lần warm‑up và số truy vấn đo; xem trước các cặp điểm đầu–cuối 3/4/5 bước.
2. Bấm **Bắt đầu đo kiểm** → tab **Giám sát** hiện P50, P95, độ trễ trung bình và bảng so sánh các quy mô.
3. Lưu ý khi trả lời: số đo trong app chạy cùng cả stack nên thường cao hơn số trong báo cáo; xu hướng (tăng nhẹ theo quy mô) mới là điểm cần chú ý.

### Mức B — chạy độc lập một quy mô (~1–3 phút)
```bash
bash documents/research/tools/run-rq2-standalone.sh 1k /tmp/rq2-demo-1k.json
```
Script tự bật Neo4j riêng, nạp đồ thị 1.000 node, kiểm tra số node/cạnh, warm‑up 50 lần, đo 100 truy vấn và ghi JSON.
Xem nhanh kết quả:
```bash
python3 -m json.tool /tmp/rq2-demo-1k.json | head -40
```
Lưu ý: runner trong repo đo 100 truy vấn; lần chạy cuối dùng 1.000 truy vấn/lượt × 3 vòng, nên số một lần chạy demo sẽ lệch vài ms so với slide.

---

## 3. RQ3 — Lộ trình thích ứng vs tĩnh

### Mức A — giao diện
1. Vào `/platform-admin/rq3-benchmark` (trang tự nạp report).
2. Tab **1. Quỹ đạo & Kết quả tổng quan**: đường D theo ngân sách cho S0 / A0 / S1; thẻ ΔD(40) = +0.0427; thắng/hòa/thua 72/27/1.
3. Tab **2. Phân tầng & Độ nhạy**: kết quả theo Junior/Middle/Senior và 10 cấu hình độ nhạy — ΔD luôn dương.
4. Tab **3. Tra cứu 100 hồ sơ**: chọn 1 hồ sơ để xem quỹ đạo từng chính sách và số tiên quyết A0 đã bổ sung.
5. Nút **Xuất CSV / JSON** nếu được hỏi về dữ liệu gốc.

### Mức B — chứng minh kết quả tái lập và đúng engine
Chứng minh dữ liệu trên giao diện chính là kết quả lần chạy cuối (3 mã băm giống hệt nhau):
```bash
shasum -a 256 documents/research/results/rq3/20261126-final/report.json documents/research/results/rq3/20261125-r2-runtime-parity/report.json frontend/public/fixtures/rq3-samples/rq3-pilot100-20261125-r2-runtime-parity.json
```
Chạy test chứng minh A0 dùng đúng các bước chuyển trạng thái runtime và công thức D:
```bash
mvn -q -f backend/pom.xml -Dtest='Rq3DistanceTest,Rq3RuntimeTransitionTest,Rq3SimulationRunnerTest' test
```
Không nên chạy lại toàn bộ mô phỏng tại chỗ (khoảng 100 giây và cần thư mục scratch riêng để không ghi đè kết quả); nếu bị hỏi, nói rằng lần chạy lại ngày 26/11 cho `report.json` và log sự kiện giống từng byte so với lần chạy trước (ghi trong `documents/research/evidence/rerun-20261126/README.md`).

---

## 4. Dự phòng khi app không chạy

Mở trực tiếp các file sau trong editor:
- Tổng hợp cả 3 RQ: `documents/research/evidence/rerun-20261126/README.md`
- RQ1: `documents/research/results/rq1/20261126-final/report.json`
- RQ2: `documents/research/results/rq2/20261126-final/summary.json`
- RQ3: `documents/research/results/rq3/20261126-final/report.json`

---

## 5. Câu hỏi hội đồng hay hỏi — gợi ý trả lời

| Câu hỏi | Ý trả lời |
|---|---|
| Hồ sơ là dữ liệu thật hay giả? | Giả lập (500 hồ sơ sinh với seed cố định 20261123); 50 hồ sơ đánh giá được tách riêng, không dùng khi phát triển. Đây là giới hạn đã nêu, kết quả ở mức pilot. |
| Vì sao chọn TF‑IDF làm baseline? | Đó là cách content‑based filtering phổ biến, chỉ dùng văn bản học phần, không dùng cạnh đồ thị hay nhãn chuyên gia — đúng định nghĩa baseline trong câu hỏi RQ1. |
| Vì sao chưa có nDCG/Recall đầy đủ? | Chưa có nhãn 0/1/2 cho toàn catalog; hiện chỉ có Top 5 đồng thuận nên dùng Hit Rate@5 và số trùng trung bình. |
| Kết quả RQ2 các lần chạy khác nhau? | Giá trị tuyệt đối phụ thuộc trạng thái máy; vì vậy chạy 3 vòng đổi thứ tự, lấy trung vị. Xu hướng tăng nhẹ (P50 ×1,6 từ 1k lên 10k) lặp lại ở hai đợt đo 1.000 truy vấn. |
| Đồ thị RQ2 có giống đồ thị thật của app? | Không hoàn toàn: chỉ gồm node MicroSkill và cạnh tiên quyết có hướng, để kiểm soát quy mô. Đã ghi rõ là giới hạn. |
| Sao biết A0 trong mô phỏng giống app thật? | A0 gọi trực tiếp `RequirementPathwayRecalculationService.supplement`; cả 3 chính sách đi qua cùng các bước sinh/làm mới lộ trình và chấm điểm của runtime. Bản chạy cũ tự cài lại logic đã bị loại bỏ. |
| S1 tốt hơn A0, vậy thích ứng có ích không? | S1 giả định biết trước mọi tiên quyết, điều app không có trước khi đánh giá. A0 tự bổ sung tiên quyết khi có bằng chứng và vẫn hơn lộ trình tĩnh thông thường S0 ở cả 10 cấu hình. |
| Vì sao không có ai đạt D = 0? | Các yêu cầu được miễn qua bài baseline không bao giờ có bằng chứng chính thức trong mô phỏng, nên D không về 0. |
