# RQ1 evidence: recommendation agreement (G0 vs C0)

Bằng chứng cho mục 5.1 và 6.1 của [paper.md](../paper.md). Đây là bản sao các file kết quả gốc. Khi hai bản khác nhau thì bản gốc trong `documents/research/` là bản chuẩn.

## Câu hỏi đã đăng ký

> RQ1: How does the Recommendation Relevance (Hit Rate@5) of the Graph-Traversal algorithm compare to a baseline Content-Based Filtering approach for matching learning modules to skill gaps?

Cách đo thực tế: số module trùng **đúng mã** giữa Top 5 của mỗi phương pháp và danh sách ưu tiên đồng thuận của hai chuyên gia (EX-9, EX-10), trên 50 hồ sơ giữ riêng. Chưa có nhãn 0/1/2 trên toàn catalog, nên đây là **độ đồng thuận với shortlist**, không phải relevance toàn catalog.

## Nội dung thư mục

| File | Nội dung | Gốc |
|---|---|---|
| `inputs/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx` | 50 hồ sơ giữ riêng + kết quả baseline | `../../RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx` |
| `inputs/RQ1_Golden_Set_50_Dong_Thuan.xlsx` | Danh sách đồng thuận Top 5 của 2 chuyên gia | `../../RQ1_Golden_Set_50_Dong_Thuan.xlsx` |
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
- **Còn thiếu:** workbook chỉ lưu phần giao, không lưu danh sách đầy đủ của từng chuyên gia, nên chưa tính được Jaccard hay overlap@5 giữa hai người. Cần tìm lại hai file nộp gốc.

## Giới hạn

- Tham chiếu chỉ gồm phần giao của hai danh sách; module tương đương thay thế không được tính.
- Cùng một định nghĩa role tạo ra cả ánh xạ catalog mà G0 dùng và learning needs hiển thị cho chuyên gia, nên có lợi cho G0.
- `RQ1_Input_2_50_Golden_Expert_Evaluation.xlsx` là file minh hoạ cũ, **không** được dùng làm nhãn.
- Nhật ký kiểm chứng đầy đủ: [evidence/rq1/20261125/README.md](../../evidence/rq1/20261125/README.md).
