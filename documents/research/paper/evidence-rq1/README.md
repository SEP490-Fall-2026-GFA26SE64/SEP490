# RQ1 evidence: recommendation agreement (G0 vs C0)

Bằng chứng cho mục 5.1 và 6.1 của [paper.md](../paper.md). Đây là bản sao các file kết quả gốc. Khi hai bản khác nhau thì bản gốc trong `documents/research/` là bản chuẩn.

## Câu hỏi đã đăng ký

> RQ1: How does the Recommendation Relevance (Hit Rate@5) of the Graph-Traversal algorithm compare to a baseline Content-Based Filtering approach for matching learning modules to skill gaps?

Cách đo thực tế: số module trùng **đúng mã** giữa Top 5 của mỗi phương pháp và danh sách ưu tiên đồng thuận của hai người chấm (EX-9, EX-10), trên 50 hồ sơ giữ riêng. Đây là vòng thẩm định nội bộ do nhóm tổ chức: hai người chấm là sinh viên CNTT năm cuối, quen nhóm tác giả, không tham gia xây hệ thống, không phải chuyên gia. Thẩm định bởi chuyên gia độc lập để lại cho hướng phát triển. Chưa có nhãn 0/1/2 trên toàn catalog, nên đây là **độ đồng thuận với shortlist**, không phải relevance toàn catalog.

## Nội dung thư mục

| File | Nội dung | Gốc |
|---|---|---|
| `inputs/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx` | 50 hồ sơ giữ riêng + kết quả baseline | `../../RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx` |
| `inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx` | Danh sách đồng thuận Top 5 của 2 người chấm (sinh viên CNTT năm cuối, thẩm định nội bộ) | `../../RQ1_Golden_Set_50_Dong_Thuan.xlsx` |
| `inputs/reviewer-submissions/` | Bài nộp gốc của EX-9 và EX-10 (`RQ1_GOLD50_TOP5_EX-9.csv`, `RQ1_GOLD50_TOP5_EX_10.csv`, có `SHA256SUMS`) và `agreement.json` | Copy từ máy của nhóm ngày 13/12/2026; giao của hai danh sách trùng khớp 50/50 với file đồng thuận. Tạo lại: `python3 analysis/rq1_reviewer_agreement.py` |
| `inputs/profiles-v0.1-manifest.json` | Manifest 500 hồ sơ synthetic (450 dev / 50 gold) | `../../data/rq1/profiles-v0.1/manifest.json` |
| `results/20261125-rerun/` | `report.json` + `run-manifest.json` (SHA-256 input và engine). Đây là lần chạy dùng trong paper | `../../results/rq1/20261125-rerun/` |
| `results/20261126-rerun/` | Lần chạy lại kiểm chứng, giống hệt 25/11 trừ `runId` | `../../results/rq1/20261126-rerun/` |

Catalog 72 module: [`data/rq1/application-developer-v0.1/`](../../data/rq1/application-developer-v0.1/README.md) (không sao chép).

## Lệnh chạy lại (từ gốc repo)

```bash
node documents/research/tools/run_rq1_shortlist_agreement.mjs
```

Bootstrap: 10.000 lần lấy mẫu lại theo hồ sơ, seed `20261125`.

## Kết quả chính (report `20261125-rerun`)

| Thước đo | G0 | C0 | G0 − C0 [CI 95%] |
|---|---:|---:|---:|
| Hit Rate@5 | 48/50 (0.96) | 41/50 (0.82) | +0.14 [+0.06, +0.24] |
| Mean exact matches | 2.30 | 1.28 | +1.02 [+0.72, +1.32] |
| Precision@5 | 0.460 | 0.256 | — |
| Shortlist recall | 0.836 | 0.548 | +0.288 [+0.210, +0.369] |

Theo từng hồ sơ: G0 hơn ở 29, hoà 21, kém 0. 24 hồ sơ có ít hơn 5 ứng viên khớp đúng trong đồ thị.

Theo cấp: Junior (17) HR@5 1.00 / 0.82; Middle (17) 0.88 / 0.82; Senior (16) 1.00 / 0.81 (G0 / C0).

## Độ tin cậy của tham chiếu (mục 4.2 của paper)

Tính từ `inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx`:

- Hai danh sách của EX-9 và EX-10 trùng hoàn toàn ở 23/50 hồ sơ (46%), khác nhau ở 27 hồ sơ (cột *Kết quả đối chiếu*).
- Kích thước tham chiếu (cột *Số module*): 1 module ở 11 hồ sơ, 2 ở 12, 3 ở 9, 4 ở 13, 5 ở 5; trung bình 2.78.
- 12 hồ sơ có ghi phương án tương đương (cột *Phương án tương đương cùng ghi nhận*), không được tính điểm.
- **Còn thiếu:** workbook chỉ lưu phần giao, không lưu danh sách đầy đủ của từng người chấm, nên chưa tính được Jaccard hay overlap@5 giữa hai người. Cần tìm lại hai file nộp gốc.

## Chỉ số ràng buộc (13/12/2026)

Không cần người chấm. Chạy bằng `python3 analysis/rq1_constraint_metrics.py` từ `documents/research/paper`. Kết quả nằm trong [results/20261213-constraint-metrics/](results/20261213-constraint-metrics/report.json).

| Phương pháp | Độ phủ nhu cầu | Tỉ lệ vi phạm | Sai mức kiến thức (số vị trí) |
|---|---:|---:|---:|
| G0 | 0.959 | 0.264 | 4 |
| C0 TF-IDF | 0.652 | 0.580 | 133 |
| BM25 | 0.630 | 0.564 | 91 |

- G0 so với C0: độ phủ +0.307, CI [+0.230, +0.390]; vi phạm −0.316, CI [−0.396, −0.240]; cả hai p < 10⁻⁶.
- BM25 không khác C0.
- Mọi vi phạm của G0 đều là vị trí lấp chỗ khi hồ sơ có ít hơn 5 module khớp. G0 đạt các ràng buộc này theo thiết kế, nên đây là phép kiểm tra ràng buộc, không phải độ phù hợp cảm nhận.

## Gán nhãn mù theo pool (đã chuẩn bị, chưa thực hiện)

Để xử lý nguy cơ vòng tròn của tham chiếu cũ (hai người chấm đã xem nhu cầu do graph tính), thư mục [blind-relabel/](blind-relabel/) chuẩn bị một vòng gán nhãn mới. Xem chi tiết trong [blind-relabel/PROTOCOL.md](blind-relabel/PROTOCOL.md).

- Pool mỗi hồ sơ gồm G0, C0, shortlist cũ, BM25, PREREQ và 2 module ngẫu nhiên: 9–17 module, tổng 676 lượt chấm cho mỗi chuyên gia.
- Chuyên gia chỉ thấy yêu cầu của cấp mục tiêu, bằng chứng thô và nội dung module. Không thấy nhu cầu do hệ thống tính, trạng thái requirement hay nguồn đề xuất. Thứ tự được xáo riêng cho A và B.
- Chỉ số chính là nDCG@5 trên thang 0/1/2. Độ đồng thuận đo bằng Cohen's κ có trọng số trước khi hoà giải.
- Tạo lại bằng `python3 analysis/build_rq1_blind_pool.py` từ `documents/research/paper`. Thư mục `blind-relabel/KEY_DO_NOT_SEND/` chỉ dành cho điều phối viên.
- **Trạng thái 13/12/2026:** chưa thực hiện, vì không có chuyên gia độc lập và không có kinh phí cho LLM. Vật liệu được giữ lại để dùng sau. Xem mục 0 của protocol.

## Giới hạn

- Tham chiếu chỉ gồm phần giao của hai danh sách; module tương đương thay thế không được tính.
- Cùng một định nghĩa role tạo ra cả ánh xạ catalog mà G0 dùng và learning needs hiển thị cho người chấm, nên có lợi cho G0.
- Hai người chấm là sinh viên CNTT năm cuối, ít kinh nghiệm nghề và quen nhóm tác giả; ưu tiên của họ có thể khác lập trình viên hay quản lý đào tạo, và quan hệ quen biết là nguồn thiên lệch có thể có.
- `RQ1_Input_2_50_Golden_Expert_Evaluation.xlsx` là file minh hoạ cũ, **không** được dùng làm nhãn.
- Nhật ký kiểm chứng đầy đủ: [evidence/rq1/20261125/README.md](../../evidence/rq1/20261125/README.md).

## Độ đồng thuận giữa hai người chấm (13/12/2026)

Tính bằng `analysis/rq1_reviewer_agreement.py` từ bài nộp gốc:
- Trùng khớp hoàn toàn: 23/50 hồ sơ.
- Jaccard trung bình 0.76 (trung vị 0.80, thấp nhất 0.11); overlap@5 trung bình 0.80.
- 26 hồ sơ có ít nhất một người chọn đủ 5 module: Jaccard trung bình 0.62.
- Lưu ý: phần lý do (`profileFeedback`) của EX-10 gần như theo mẫu (6 mẫu câu cho 50 hồ sơ, thời gian 3–6 phút/hồ sơ). Phân tích chỉ dùng mã module đã chọn, không dùng phần lý do.
