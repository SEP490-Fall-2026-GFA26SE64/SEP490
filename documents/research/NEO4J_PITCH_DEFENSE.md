# Giải thích lựa chọn Neo4j trong nghiên cứu

## Lập luận có thể sử dụng

Hệ thống biểu diễn quan hệ Role–Level, skill, prerequisite và learning module một cách tường minh. Neo4j hỗ trợ mô hình và truy vấn đường đi phù hợp với cấu trúc này. Đây là lý do lựa chọn thiết kế; hiệu quả thực tế phải được kiểm chứng theo workload cụ thể.

RQ2 đo độ trễ tìm shortest path đa tầng (3–5 hops) trên cùng bộ dữ liệu ontology 8 tầng / 9 loại quan hệ ở hai quy mô `1k` (1.000 nodes / 6.100 quan hệ) và `10k` (10.000 nodes / 511.000 quan hệ), đối chứng song song giữa **Neo4j 5.26.34** (`allShortestPaths`) và **PostgreSQL 17.6** có đánh chỉ mục (`WITH RECURSIVE`) với 50 warm-up + 1.000 truy vấn đo mỗi quy mô. Xem [protocol RQ2](RQ2_GRAPH_LATENCY_EXPERIMENT_2.md), [dữ liệu JSON](data/rq2/rq2-defense-data.json) và [kết quả đo](results/rq2/20261209-neo4j-vs-postgresql/).

## Bằng chứng hiện tại và giới hạn

[Audit ngày 22/11/2026](evidence/rq2/20261122-current-service-audit/RESULTS.md) cho thấy bộ đo cũ dùng cùng một graph 1.059 nodes cho cả ba lựa chọn và có điều chỉnh số đo, nên kết quả từ bộ đó không dùng được. Bộ đo đã được sửa (`PlatformGraphBenchmarkService` + `Rq2BenchmarkSeedBootstrap`) để chạy trên dữ liệu thật 1k và 10k ở cả Neo4j và PostgreSQL:

- **`1k` (1.000 nodes / 6.100 quan hệ, 1.000 truy vấn đo)**: Neo4j Mean **4.74 ms** (P50 **4.65 ms**, P95 **6.42 ms**) so với PostgreSQL Mean **20.18 ms** (P50 **19.57 ms**, P95 **25.61 ms**) → **nhanh hơn 4.26x**.
- **`10k` (10.000 nodes / 511.000 quan hệ, 1.000 truy vấn đo)**: Neo4j Mean **6.10 ms** (P50 **6.14 ms**, P95 **9.32 ms**) so với PostgreSQL Mean **42.13 ms** (P50 **38.15 ms**, P95 **71.67 ms**) → **nhanh hơn 6.91x**.

Khi bảo vệ, có thể trình bày rõ: khi quy mô tăng 10x số node và 83.77x số cạnh (`1k` → `10k`), độ trễ trung bình của Neo4j chỉ tăng +1.36 ms (+28.7%), trong khi PostgreSQL `WITH RECURSIVE` tăng hơn gấp đôi (+21.95 ms, +108.8%, P95 lên tới 71.67 ms). Cần giữ đúng phạm vi kết luận: đây là benchmark đơn luồng (1 client tuần tự, warm-cache) trên một seed đồ thị xác định cho mỗi quy mô, không chứng minh throughput production hay hiệu quả học tập.
