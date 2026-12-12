# RQ2 evidence: directed prerequisite query latency

Bằng chứng cho mục 5.2 và 6.2 của [paper.md](../paper.md). Đây là bản sao các file kết quả gốc trong `documents/research/results/rq2/` và `documents/research/evidence/rq2/`; bản gốc là bản chuẩn.

## Câu hỏi đã đăng ký

> RQ2: What is the query latency of deep pathfinding operations in Neo4j (e.g., 3-hop to 5-hop depth) as the number of nodes/edges in the competency ontology scales from 1,000 to 10,000?

Cách đo thực tế: microbenchmark truy vấn shortest path có hướng 3–5 hops trên quan hệ `HAS_SKILL_PREREQUISITE`, ba đồ thị synthetic tách biệt. Không đo end-to-end, không so với SQL.

## Thiết lập chung

- Neo4j Community 5.26.33, image `neo4j@sha256:c5fd91e41d44858ea678813fd53f8e60602e771a7656c502385247ffbcb0aec0`, mỗi quy mô một container (256 MB heap, 64 MB page cache, 1.5 CPU).
- Đồ thị: chỉ node MicroSkill, 1.8 cạnh có hướng/node → 1.000/1.800, 5.000/9.000, 10.000/18.000.
- Mỗi lần chạy: 50 truy vấn warm-up + 100 truy vấn đo. Thời gian đo từ lúc gửi tới lúc đọc hết kết quả (driver).
- Máy: Apple M1, 8 GB RAM, macOS 26.5, JDK 24.0.1, Docker 29.2.0.

## Nội dung thư mục

| Thư mục | Nội dung | Ghi chú |
|---|---|---|
| `results/20261124-standalone/` | 1 lần chạy mỗi quy mô | P50 9.24 / 6.01 / 12.13 ms |
| `results/20261125-rerun/` | 3 vòng xoay thứ tự + `summary.json` | Stack dev (PostgreSQL, MinIO) cùng chạy trên máy. `rq2-1k-round1.json` bị loại vì chạy trùng Vite/Playwright, đã chạy lại thành `rq2-1k-round1-redo.json` |
| `results/20261126-rerun/` | 3 vòng xoay thứ tự + `summary.json` | Đồ thị seed mới, không có tải khác trên máy, không loại lần nào |
| `results/20261122-current-service-audit/` | Audit service cũ | **Không phải** kết quả co giãn hợp lệ: service báo nhãn quy mô sai và điều chỉnh thời gian. Giữ lại để giải thích vì sao phải dựng runner standalone |

Thứ tự vòng: (1) 1k→5k→10k, (2) 5k→10k→1k, (3) 10k→1k→5k.

## Lệnh chạy lại

```bash
documents/research/tools/run-rq2-standalone.sh <scale>
```

```bash
python3 documents/research/tools/summarize_rq2_runs.py documents/research/results/rq2/<run-id> [--exclude <file>]
```

Hướng dẫn đầy đủ: [RQ2_LOCAL_SETUP.md](../../RQ2_LOCAL_SETUP.md).

## Kết quả (P50 / P95 / Mean, ms)

| Nodes | 24/11 (1 lần) | 25/11: trung vị 3 vòng [min–max] | 26/11: trung vị 3 vòng [min–max] |
|---:|---|---|---|
| 1.000 | 9.24 / 37.16 / 13.51 | 12.77 [11.10–16.25] / 45.29 / 16.90 | 8.23 [8.02–9.26] / 27.61 / 10.08 |
| 5.000 | 6.01 / 17.25 / 7.65 | 17.79 [15.79–20.27] / 58.67 / 24.83 | 10.52 [9.45–11.45] / 27.32 / 13.16 |
| 10.000 | 12.13 / 51.82 / 18.73 | 16.34 [15.39–16.54] / 53.11 / 21.50 | 10.13 [10.00–12.84] / 18.35 / 12.25 |

Kết luận: không có xu hướng tăng đơn điệu từ 1k tới 10k; trạng thái máy ảnh hưởng tới giá trị tuyệt đối nhiều hơn kích thước đồ thị.

## Giới hạn

- Mỗi quy mô chỉ có 1 seed đồ thị, 100 truy vấn đo mỗi lần; file export chỉ giữ 30 mẫu thời gian thô.
- Protocol đề xuất (3 seed, 1.000 truy vấn/khối) chưa chạy.
- Nhật ký: [evidence/rq2/20261125-rerun/README.md](../../evidence/rq2/20261125-rerun/README.md), [evidence/rerun-20261126/README.md](../../evidence/rerun-20261126/README.md).
