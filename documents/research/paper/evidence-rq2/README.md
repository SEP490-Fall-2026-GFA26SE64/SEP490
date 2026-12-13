# RQ2 evidence: directed prerequisite query latency

Bằng chứng cho mục 5.2 và 6.2 của [paper.md](../paper.md). Đây là bản sao các file kết quả gốc trong `documents/research/results/rq2/` và `documents/research/evidence/rq2/`; bản gốc là bản chuẩn.

## Câu hỏi đã đăng ký

> RQ2: What is the query latency of deep pathfinding operations in Neo4j (e.g., 3-hop to 5-hop depth) as the number of nodes/edges in the competency ontology scales from 1,000 to 10,000?

Cách đo mới nhất (09/12/2026): benchmark **Neo4j 5.26.34** so với **PostgreSQL 17.6** (`WITH RECURSIVE` có index) trên đồ thị **8 tầng, 9 loại quan hệ** ở hai quy mô **1k** (1.000 node / 6.100 quan hệ) và **10k** (10.000 node / 511.000 quan hệ), gồm **50 warm-up + 1.000 truy vấn đo cân bằng** (334 3-hop, 333 4-hop, 333 5-hop) trên cùng tập cặp node cho cả hai hệ quản trị.

Kết quả 09/12/2026:
- **1k (1.000 / 6.100):** Neo4j đạt mean `4.74` ms, P50 `4.65` ms, P95 `6.42` ms (`stdDev = 1.08` ms) so với PostgreSQL mean `20.18` ms, P50 `19.57` ms, P95 `25.61` ms (**4.26x** nhanh hơn).
- **10k (10.000 / 511.000):** Neo4j đạt mean `6.10` ms, P50 `6.14` ms, P95 `9.32` ms (`stdDev = 2.01` ms) so với PostgreSQL mean `42.13` ms, P50 `38.15` ms, P95 `71.67` ms (**6.91x** nhanh hơn).
- Bộ dữ liệu đầu vào (DB Neo4j, DB PostgreSQL, node-pairs theo hop, bundle tổng hợp): [../../data/rq2/](../../data/rq2/) và [../../data/rq2/rq2-defense-data.json](../../data/rq2/rq2-defense-data.json).
- Kết quả đo 1k / 10k: [../../results/rq2/20261209-neo4j-vs-postgresql/](../../results/rq2/20261209-neo4j-vs-postgresql/).

Các đợt pilot trước đó (24–26/11/2026): microbenchmark truy vấn shortest path có hướng 3–5 hops chỉ trên quan hệ `HAS_SKILL_PREREQUISITE` (3 đồ thị `MicroSkill` tách biệt 1k/5k/10k, 100 truy vấn đo/lần, chưa so với SQL).

## Thiết lập đợt 09/12/2026 (Neo4j vs. PostgreSQL)

- Neo4j 5.26.34 (`allShortestPaths`) và PostgreSQL 17.6 (`WITH RECURSIVE` trên bảng `rq2_benchmark_edge` có index + 8 bảng chuẩn hoá).
- Code: `PlatformGraphBenchmarkService` + `Rq2BenchmarkSeedBootstrap`.
- Máy: Docker Compose (`compose.dev.yml`) trên máy Windows (theo bảng môi trường ở mục 4 của paper).
- Mỗi quy mô và mỗi hệ: 50 truy vấn warm-up + 1.000 truy vấn đo (334/333/333 cho 3/4/5 hops), cùng tập cặp node.
- Chi tiết và kết quả: [results/20261209-neo4j-vs-postgresql/README.md](results/20261209-neo4j-vs-postgresql/README.md).

## Thiết lập các đợt pilot 24–26/11/2026 (chỉ Neo4j)

- Neo4j Community 5.26.33, image `neo4j@sha256:c5fd91e41d44858ea678813fd53f8e60602e771a7656c502385247ffbcb0aec0`, mỗi quy mô một container (256 MB heap, 64 MB page cache, 1.5 CPU).
- Đồ thị: chỉ node MicroSkill, 1.8 cạnh có hướng/node → 1.000/1.800, 5.000/9.000, 10.000/18.000.
- Mỗi lần chạy: 50 truy vấn warm-up + 100 truy vấn đo. Thời gian đo từ lúc gửi tới lúc đọc hết kết quả (driver).
- Máy: Apple M1, 8 GB RAM, macOS 26.5, JDK 24.0.1, Docker 29.2.0.

## Nội dung thư mục

| Thư mục | Nội dung | Ghi chú |
|---|---|---|
| `results/20261209-neo4j-vs-postgresql/` | `result-1k.json`, `result-10k.json`, `README.md` | **Mới nhất (09/12/2026):** 8 tầng, 9 loại quan hệ, Neo4j 5.26.34 vs. PostgreSQL 17.6 (`WITH RECURSIVE`), 50 warm-up + 1.000 truy vấn đo/quy mô (`4.74` vs. `20.18` ms ở 1k; `6.10` vs. `42.13` ms ở 10k) |
| `results/20261124-standalone/` | 1 lần chạy mỗi quy mô (pilot cũ) | P50 9.24 / 6.01 / 12.13 ms |
| `results/20261125-rerun/` | 3 vòng xoay thứ tự + `summary.json` | Stack dev (PostgreSQL, MinIO) cùng chạy trên máy. `rq2-1k-round1.json` bị loại vì chạy trùng Vite/Playwright, đã chạy lại thành `rq2-1k-round1-redo.json` |
| `results/20261126-rerun/` | 3 vòng xoay thứ tự + `summary.json` | Đồ thị seed mới, không có tải khác trên máy, không loại lần nào |
| `results/20261122-current-service-audit/` | Audit service cũ | **Không phải** kết quả co giãn hợp lệ: service báo nhãn quy mô sai và điều chỉnh thời gian. Giữ lại để giải thích vì sao phải dựng runner standalone |

Thứ tự vòng: (1) 1k→5k→10k, (2) 5k→10k→1k, (3) 10k→1k→5k.

## Lệnh chạy lại (pilot 24–26/11)

```bash
documents/research/tools/run-rq2-standalone.sh <scale>
```

```bash
python3 documents/research/tools/summarize_rq2_runs.py documents/research/results/rq2/<run-id> [--exclude <file>]
```

Hướng dẫn đầy đủ: [RQ2_LOCAL_SETUP.md](../../RQ2_LOCAL_SETUP.md).

## Kết quả pilot 24–26/11/2026 (P50 / P95 / Mean, ms)

Kết quả đợt 09/12/2026 nằm ở phần đầu file và trong `results/20261209-neo4j-vs-postgresql/`.

| Nodes | 24/11 (1 lần) | 25/11: trung vị 3 vòng [min–max] | 26/11: trung vị 3 vòng [min–max] |
|---:|---|---|---|
| 1.000 | 9.24 / 37.16 / 13.51 | 12.77 [11.10–16.25] / 45.29 / 16.90 | 8.23 [8.02–9.26] / 27.61 / 10.08 |
| 5.000 | 6.01 / 17.25 / 7.65 | 17.79 [15.79–20.27] / 58.67 / 24.83 | 10.52 [9.45–11.45] / 27.32 / 13.16 |
| 10.000 | 12.13 / 51.82 / 18.73 | 16.34 [15.39–16.54] / 53.11 / 21.50 | 10.13 [10.00–12.84] / 18.35 / 12.25 |

Kết luận của các đợt pilot: không có xu hướng tăng đơn điệu từ 1k tới 10k; trạng thái máy ảnh hưởng tới giá trị tuyệt đối nhiều hơn kích thước đồ thị.

## Giới hạn

- Đợt benchmark 09/12/2026 chạy tuần tự (single-thread benchmark) trên dữ liệu synthetic 8 tầng ở quy mô 1k và 10k; chưa đo tải đồng thời nhiều người dùng (concurrent load) hay đồ thị >10k node.
- Các đợt pilot 24–26/11/2026 chỉ có 1 seed đồ thị mỗi quy mô, 100 truy vấn đo mỗi lần và file export giữ 30 mẫu thời gian thô (tương tự `first30Runs` trong kết quả defense 1.000 truy vấn).
- Nhật ký: [evidence/rq2/20261125-rerun/README.md](../../evidence/rq2/20261125-rerun/README.md), [evidence/rerun-20261126/README.md](../../evidence/rerun-20261126/README.md).
