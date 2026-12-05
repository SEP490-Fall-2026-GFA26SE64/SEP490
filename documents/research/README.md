# Research workspace

## Kết quả dùng để đối chiếu

| Câu hỏi | Nguồn hiện hành | Giới hạn |
|---|---|---|
| RQ1 | [Protocol v0.4.1](RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.md) · [Tiếng Việt](RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.vi.md) · [Run 20261204-v041](results/rq1/20261204-v041/report.json) | G 84,2% và C+ 69,2% theo Gap Hit Rate@5. Kết quả sơ bộ từ phiếu UE-01 có AI hỗ trợ, chưa phân xử. |
| RQ2 | Bảng 11 trong báo cáo Research Component ghi benchmark 8 lớp ngày 01/12. [Protocol và kết quả benchmark tháng 11](RQ2_GRAPH_LATENCY_EXPERIMENT_2.md) · [Tiếng Việt](RQ2_GRAPH_LATENCY_EXPERIMENT_2.vi.md) · [Chạy standalone](RQ2_LOCAL_SETUP.md) | Số liệu tháng 11 thuộc cấu hình MicroSkill. Log từng vòng của benchmark 8 lớp chưa có trong thư mục kết quả này. |
| RQ3 | [Protocol](RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.md) · [Tiếng Việt](RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.vi.md) · [Run ngân sách 40](results/rq3/20261126-final/report.json) · [Run đến khi hoàn tất](results/rq3/20261129-until-completion/report.json) | Kết quả mô phỏng. Chênh lệch khoảng cách S0 − A0 ở ngân sách 40 là 0,0427. Phân tích đến khi hoàn tất là thăm dò. |

## Tài liệu phương pháp và lịch sử

- [Khung nghiên cứu](RESEARCH_FRAMEWORK.md) và [bản tiếng Việt](RESEARCH_FRAMEWORK.vi.md).
- [Nghiên cứu liên quan](RELATED_WORK.md) và [bản tiếng Việt](RELATED_WORK.vi.md).
- [Bản thảo pilot](RESEARCH_MANUSCRIPT.md) và [bản tiếng Việt](RESEARCH_MANUSCRIPT.vi.md) ghi lại kết quả thiết kế trước v0.4.1.
- [Hướng dẫn chuẩn bị pilot](HUONG_DAN_THUC_HIEN_RESEARCH.md), [hướng dẫn gắn nhãn](EXPERT_ANNOTATION_GUIDE.md) và [kế hoạch pilot](PILOT_PLAN.md).
- [Quy tắc dữ liệu và tái lập](DATA_AND_REPRODUCIBILITY.md), [mẫu ghi nhận](templates/README.md) và [giải thích lựa chọn Neo4j](NEO4J_PITCH_DEFENSE.md).

## Lưu trữ

[data](data/README.md) lưu snapshot/nhãn/fixture; [results](results/README.md) lưu từng lần chạy bất biến theo `results/<rq>/<run-id>/`; `evidence/<rq>/<ngày>/` lưu lệnh đã chạy, kết quả kiểm thử và giới hạn; [tools](tools/README.md) lưu công cụ dựng dữ liệu, runner và harness.

## Catalog & Bộ hồ sơ Benchmark

- [Application Developer web full-stack v0.1](data/rq1/application-developer-v0.1/README.md): 20 kỹ năng, 72 đặc tả module, 31 prerequisite.
- [profiles-v0.1](data/rq1/profiles-v0.1/README.md): 500 hồ sơ synthetic (450 development, 10 pilot, 50 gold50).
- [rq3/pilot-v0.1](data/rq3/pilot-v0.1/manifest.json): 100 hồ sơ (34 Junior, 33 Middle, 33 Senior) tách biệt với Gold50.
