# RQ2 evidence: Neo4j vs. PostgreSQL 8-layer ontology latency

Bằng chứng cho mục 5.2 và 6.2 của [paper.md](../paper.md), lấy từ [../../results/rq2/20261209-neo4j-vs-postgresql/](../../results/rq2/20261209-neo4j-vs-postgresql/) và dữ liệu đầu vào tại [../../data/rq2/](../../data/rq2/).

## Câu hỏi đã đăng ký

> RQ2: What is the query latency of deep pathfinding operations in Neo4j (e.g., 3-hop to 5-hop depth) as the number of nodes/edges in the competency ontology scales from 1,000 to 10,000?

Cách đo: benchmark song song **Neo4j 5.26.34** (`allShortestPaths`) và **PostgreSQL 17.6** (`WITH RECURSIVE` trên bảng cạnh `rq2_benchmark_edge` có index + 8 bảng chuẩn hóa) trên đồ thị **8 tầng, 9 loại quan hệ** ở hai quy mô **1k** (1.000 node / 6.100 quan hệ) và **10k** (10.000 node / 511.000 quan hệ), gồm **50 warm-up + 1.000 truy vấn đo cân bằng** (334 3-hop, 333 4-hop, 333 5-hop) trên cùng tập cặp node cho cả hai hệ quản trị.

## Kết quả

- **1k (1.000 / 6.100):** Neo4j đạt mean `4.74` ms, P50 `4.65` ms, P95 `6.42` ms (`stdDev = 1.08` ms) so với PostgreSQL mean `20.18` ms, P50 `19.57` ms, P95 `25.61` ms (**4.26x** nhanh hơn).
- **10k (10.000 / 511.000):** Neo4j đạt mean `6.10` ms, P50 `6.14` ms, P95 `9.32` ms (`stdDev = 2.01` ms) so với PostgreSQL mean `42.13` ms, P50 `38.15` ms, P95 `71.67` ms (**6.91x** nhanh hơn).

## Nội dung thư mục

| Thư mục / Tệp | Nội dung | Ghi chú |
|---|---|---|
| `results/20261209-neo4j-vs-postgresql/` | `result-1k.json`, `result-10k.json`, `README.md` | Kết quả đo Neo4j 5.26.34 vs. PostgreSQL 17.6 (`1k` & `10k`, 1.000 truy vấn/quy mô) |
| [../../data/rq2/](../../data/rq2/) | `db/neo4j/`, `db/postgresql/`, `node-pairs/`, `rq2-defense-data.json` | Toàn bộ 118 file JSON dữ liệu 8 tầng & cặp node 3–5 hop |

## Giới hạn

- Đợt benchmark chạy tuần tự (single-thread benchmark) trên dữ liệu synthetic 8 tầng ở quy mô 1k và 10k; chưa đo tải đồng thời nhiều người dùng (concurrent load) hay đồ thị >10k node.
