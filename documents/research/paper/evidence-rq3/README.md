# RQ3 evidence: adaptive vs static pathway efficiency (simulation)

Bằng chứng cho mục 5.3 và 6.3 của [paper.md](../paper.md). Đây là bản sao các file kết quả gốc; bản gốc trong `documents/research/results/rq3/` là bản chuẩn.

## Câu hỏi đã đăng ký

> RQ3: Does dynamic pathway recalculation (Knowledge Tracing) result in a mathematically shorter distance to the Target Role profile compared to static predefined pathways?

Lưu ý thuật ngữ: hệ thống được đánh giá là **evidence-driven recalculation** dùng luật tất định, **không** phải Bayesian Knowledge Tracing. Câu chữ đăng ký giữ nguyên; paper mô tả đúng cơ chế thực tế.

## Thiết kế

- 100 hồ sơ synthetic (34 Junior / 33 Middle / 33 Senior), tách biệt với Gold50 của RQ1. 30 replicate có seed (base seed `20261125`), ngân sách 40 đơn vị, checkpoint 0/10/20/30/40.
- Chính sách: **S0** lộ trình tĩnh từ baseline; **A0** gọi `RequirementPathwayRecalculationService.supplement` sau mỗi lần đánh giá kỹ năng; **S1** tĩnh, mở rộng trước mọi tiên quyết chưa đạt.
- Cả ba chính sách refresh qua `RequirementPathwayGenerationService.step` + `RequirementPathwayPlanningService.refreshedStep`, chấm bằng `RuleAssessment.score` + `RuleAssessmentDecision.decide`.
- Mô hình học viên: `z' = z + η(1 − z)`; xác suất đúng `clip(g + (1 − g − s)·z·((1 − λ) + λ·q), 0.01, 0.99)`; tham số chính η = 0.2, g = 0.2, s = 0.1, λ = 0.5.

## Nội dung thư mục

| File | Nội dung |
|---|---|
| `inputs/pilot-v0.1-manifest.json` | Manifest cohort 100 hồ sơ (gốc: `../../data/rq3/pilot-v0.1/`) |
| `results/20261125-r2-runtime-parity/report.json` | Kết quả dùng trong paper: quỹ đạo, ΔD, phân tầng, bảng độ nhạy, theo hồ sơ |
| `results/20261125-r2-runtime-parity/run-manifest.json` | Commit, SHA-256 của 8 file engine và 5 input, thời gian chạy 254 s |
| `results/20261125-r2-runtime-parity/SHA256SUMS.txt` | Checksum gốc (gồm cả 2 file log lớn không sao chép) |
| `results/20261126-rerun-verify/` | Lần chạy lại ngày 26/11: `report.json` giống từng byte với r2 |
| `results/20261213-completion-cost/` | Bảng 7b: chi phí tới khi học xong (ngân sách 400, không bị cắt). Kiểm định trong `stats.json`. Xem [README](results/20261213-completion-cost/README.md) |
| `results/20261213-latent-prereq/` | Bảng 8b: kịch bản tiên quyết chưa đạt nhưng đã biết (share 0–1). Dòng share = 0 khớp r2. Xem [README](results/20261213-latent-prereq/README.md) |

**Không sao chép** (10 MB, xem tại chỗ): [`events.jsonl.gz`](../../results/rq3/20261125-r2-runtime-parity/events.jsonl.gz) (265.904 sự kiện phía policy) và [`hidden-state.jsonl.gz`](../../results/rq3/20261125-r2-runtime-parity/hidden-state.jsonl.gz) (trạng thái ẩn chỉ evaluator thấy).

Lần chạy r1 ([`results/rq3/20261125-r1-superseded/`](../../results/rq3/20261125-r1-superseded/report.json)) đã bị thay thế vì A0 tự cài lại logic bổ sung; không dùng trong paper.

## Lệnh chạy lại

```bash
java -cp backend/target/classes:<maven classpath> com.adaptlearngraph.research.Rq3SimulationRunner <scratch root> <git commit>
```

Đặc tả đầy đủ: [RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.md](../../RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.md).

## Kết quả chính (budget 40)

| | S0 | A0 | S1 |
|---|---:|---:|---:|
| D(u, 40) | 0.6128 | 0.5701 | 0.5565 |
| D_gap(u, 40) | 0.2616 | 0.1921 | — |
| Tỷ lệ đóng lỗ hổng ban đầu | 49.40% | 61.83% | 64.40% |

- ΔD (S0 − A0) = +0.0427, CI 95% [+0.0342, +0.0520]; A0 tốt hơn 72, hoà 27, kém 1 hồ sơ.
- S1 − A0 = −0.0136, CI 95% [−0.0177, −0.0098].
- 25 hồ sơ đã đạt mọi tiên quyết: ba chính sách cho kết quả giống hệt (ΔD = 0).
- Độ nhạy: ΔD dương ở cả 10 cấu hình (+0.0177 tới +0.0524); S1 luôn thấp hơn A0.

## Hai góc nhìn trong paper (từ 13/12/2026)

Paper báo cáo RQ3 theo hai góc nhìn bổ sung cho nhau (Bảng 6a):

| Góc nhìn | Chỉ số | S0 | A0 | S1 |
|---|---|---:|---:|---:|
| Ngân sách cố định (40) | D(u, 40) | 0.613 | 0.570 | 0.557 |
| Học đến xong (ngân sách 400) | Chi phí tới khi học xong (đơn vị) | 50.6 | 35.9 | 34.1 |

D(u, 40) là chỉ số chính đã định trước. Góc nhìn học đến xong được thêm sau pilot, vì ở ngân sách 40 khoảng một nửa số lần chạy chưa học xong. Paper ghi rõ điều này ở mục 4.4. Hai kiểm định của nó được đưa vào cùng nhóm hiệu chỉnh Holm với bốn kiểm định chính (`analysis/compute_stats.py`, `analysis/stats.json`). Chi tiết ở [results/20261213-completion-cost/](results/20261213-completion-cost/README.md).

## Giới hạn

- Simulator, rubric và quan hệ tiên quyết chưa được chuyên gia độc lập rà; manifest cohort vẫn là `DRAFT_PILOT_INPUTS`.
- Không lượt nào đạt D = 0 vì yêu cầu được miễn qua baseline không bao giờ có bằng chứng chính thức.
- Nhật ký kiểm chứng: [evidence/rq3/20261125/README.md](../../evidence/rq3/20261125/README.md).
