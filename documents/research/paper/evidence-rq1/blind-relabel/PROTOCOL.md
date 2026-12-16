# RQ1 — Protocol gán nhãn mù theo pool (v0.3)

Ngày soạn: 13/12/2026. Trạng thái: **bản nháp, chưa có nhãn nào**. Thay thế cách tham chiếu cũ là "trùng mã với shortlist đồng thuận" (protocol 0.2).

## 0. Trạng thái 13/12/2026: chưa thực hiện được

Nhóm không có chuyên gia độc lập và không có kinh phí cho LLM chấm thay. Vì vậy **vòng gán nhãn mù chưa được thực hiện**. RQ1 trong paper dùng:

| Phần | Cách làm | File |
|---|---|---|
| Shortlist đồng thuận cũ | Giữ nguyên số liệu, nhưng ghi rõ nguy cơ vòng tròn | `results/20261126-rerun/` |
| **Chỉ số ràng buộc** (không cần người chấm) | Phân loại từng vị trí trong Top-5 từ dữ liệu đã khoá: đúng nhu cầu, trùng, sai mức, đã được công nhận, đã đạt test, không được yêu cầu | `analysis/rq1_constraint_metrics.py` → `results/20261213-constraint-metrics/` |

Toàn bộ vật liệu ở thư mục này được giữ lại để dùng khi có người chấm: pool, phiếu A/B, phiếu pilot, phiếu kiểm chứng 12 hồ sơ (`RQ1_Validation_Subset_12.xlsx`, rubric 0.3.1), và script tính κ/nDCG (`analysis/rq1_score_labels.py`). Script `analysis/rq1_llm_judge.py` đã viết nhưng **không chạy**.

**Rubric 0.3.1** (rút ra từ phiếu pilot 1): module dạy nhóm mà học viên đã *đạt bài kiểm tra đầu vào* nhận tối đa điểm 1; ưu tiên 1–5 phải theo thứ tự nên học, không theo thứ tự dòng.

Phiếu pilot thứ hai (`RQ1_Blind_2.xlsx`) không được dùng làm nhãn, vì chưa xác minh được ai điền và điền bằng cách nào.

## 1. Vì sao cần làm lại

Ở bộ tham chiếu cũ có một vấn đề: chuyên gia được xem danh sách "Initial learning needs", tức danh sách nhu cầu do chính hệ thống tính từ graph. Họ chọn module dựa trên danh sách đó. G0 lại khớp đúng trên các nhu cầu ấy qua `TEACHES`. Như vậy tham chiếu và phương pháp dùng chung một nguồn thông tin, nên HR@5 = 96% chủ yếu cho thấy dữ liệu nhất quán với chính nó, không cho thấy chất lượng gợi ý. Ngoài ra repo chỉ lưu phần giao giữa hai chuyên gia, nên không tính được độ đồng thuận.

Protocol này tách nguồn thông tin ra:

| Thành phần | Protocol 0.2 (cũ) | Protocol 0.3 (này) |
|---|---|---|
| Chuyên gia thấy nhu cầu do hệ thống tính | Có | **Không**. Chỉ thấy yêu cầu của cấp mục tiêu và bằng chứng thô |
| Chuyên gia thấy trạng thái `NEEDS_LEARNING` / `BASELINE_EXEMPT` | Có | **Không**. Bằng chứng được diễn đạt bằng lời |
| Chuyên gia thấy teaching binding / outcome của skill | Có thể suy ra | **Không**. Chỉ thấy tên và định nghĩa skill, cùng nội dung module |
| Đơn vị chấm | Chọn tối đa 5 module | **Chấm từng module** trong pool, thang 0/1/2, cộng thêm thứ tự ưu tiên tuỳ chọn |
| Biết module do phương pháp nào đề xuất | Không áp dụng | **Không**. Thứ tự xáo riêng cho từng người chấm và từng hồ sơ |
| Lưu phiếu riêng của từng người | Không (chỉ còn phần giao) | **Có**. Phiếu A và phiếu B được lưu nguyên bản |
| Chỉ số | Trùng mã (HR@5, P@5) | **nDCG@5 có mức**, P@5, HR@5, κ |

## 2. Thư mục và file

| File | Gửi cho ai | Nội dung |
|---|---|---|
| `RQ1_Blind_Pool_Pilot_Calibration.xlsx` | Cả hai chuyên gia | 5 hồ sơ thuộc pilot10 (tập development), 56 lượt chấm. Chỉ dùng để thống nhất cách hiểu thang điểm, **không tính kết quả** |
| `RQ1_Blind_Pool_Reviewer_A.xlsx` | Chuyên gia A | 50 hồ sơ gold, 676 lượt chấm, thứ tự riêng của A |
| `RQ1_Blind_Pool_Reviewer_B.xlsx` | Chuyên gia B | Cùng 676 cặp (hồ sơ, module), thứ tự riêng của B |
| `KEY_DO_NOT_SEND/pool-key.csv` | **Chỉ điều phối viên** | Module nào do phương pháp nào đề xuất, ở thứ hạng nào, và vị trí hiển thị trong phiếu A/B |
| `KEY_DO_NOT_SEND/pilot-key.csv` | **Chỉ điều phối viên** | Khoá tương tự cho pilot |
| `pool-manifest.json` | Lưu cùng bằng chứng | Seed, cỡ pool, số module theo từng nguồn, SHA-256 của input/output |
| `../../analysis/build_rq1_blind_pool.py` | Lưu cùng bằng chứng | Script tạo toàn bộ file trên |

Tạo lại: chạy `python3 analysis/build_rq1_blind_pool.py` từ `documents/research/paper`. Nội dung (pool, thứ tự) là tất định theo seed `20261213`. Riêng SHA-256 của file `.xlsx` sẽ thay đổi mỗi lần tạo vì openpyxl ghi kèm thời điểm tạo file. Vì vậy **chỉ tạo một lần rồi gửi đúng bản đó**, đồng thời giữ `pool-manifest.json` của lần tạo ấy.

## 3. Cách dựng pool

Với mỗi hồ sơ gold, pool là hợp của các nguồn sau. Mọi thứ hạng của G0/C0 lấy từ lần chạy đã khoá `results/20261126-rerun/report.json`.

| Nguồn | Mô tả | Số module |
|---|---|---|
| G0 | Top-5 của graph matching | 5 |
| C0 | Top-5 của TF-IDF | 5 |
| OLD_SHORTLIST | Shortlist đồng thuận cũ, để đo xem nhãn cũ lệch bao nhiêu so với nhãn mù | 1–5 |
| BM25 | Baseline từ vựng mới. Tài liệu = tiêu đề + mô tả + outcomes + phạm vi; truy vấn = tên + định nghĩa skill của các nhu cầu; k1 = 1.2, b = 0.75 | 5 |
| PREREQ | Module dạy prerequisite (theo `HAS_SKILL_PREREQUISITE`) của các nhu cầu, trừ các nhóm đã có bằng chứng chính thức; tối đa 5. Dùng cho ablation G0-flat và G0-graph | 0–5 |
| RANDOM | 2 module ngẫu nhiên ngoài các nguồn trên. Dùng làm đối chứng tỉ lệ nền và để kiểm tra mức độ tập trung của người chấm | 2 |

Kết quả: pool 9–17 module mỗi hồ sơ (trung bình 13.5), tổng 676 lượt chấm cho mỗi người. Top-5 của G0, C0 và BM25 nằm **trọn trong pool** (script có kiểm tra), nên ba phương pháp này không có module chưa được chấm.

Nếu sau này thêm một phương pháp khác (ví dụ embedding), các module của nó nằm ngoài pool sẽ chưa có nhãn. Khi đó cần một vòng chấm bổ sung, cùng hai chuyên gia, cũng theo cách mù, **trước khi** báo kết quả cho phương pháp mới. Không được coi module chưa chấm là điểm 0.

## 4. Vai trò

| Vai trò | Ai | Nhiệm vụ |
|---|---|---|
| Điều phối viên | Một thành viên nhóm, nên là người không chạy thuật toán RQ1 | Giữ `KEY_DO_NOT_SEND/`, gửi và nhận phiếu, kiểm tra phiếu điền đủ, tính độ đồng thuận, chủ trì buổi hoà giải |
| Chuyên gia A, B | 2 người, khuyến nghị 3 | Chấm độc lập |
| Chuyên gia C (tuỳ chọn) | Người thứ ba | Phân xử khi A và B không thống nhất được sau hoà giải |

**Tiêu chí chọn chuyên gia**
- Có ít nhất 3 năm kinh nghiệm phát triển web full-stack, hoặc giảng dạy nội dung tương đương.
- Không tham gia biên soạn catalog, hồ sơ hay thuật toán RQ1. Nếu có, phải khai báo trong phiếu và nêu trong paper.
- Ưu tiên người mới thay cho EX-9 và EX-10. Nếu dùng lại hai người này, phải cách ít nhất 4 tuần kể từ lần chấm cũ và họ không được xem lại shortlist cũ.
- Ghi danh tính thật và thời gian thật. Không điền thay, không tạo danh tính hay thời gian giả.

**Giữ mù**
- Chuyên gia không có quyền truy cập repo, vì repo chứa `report.json` và `pool-key.csv`.
- Không gửi kèm paper, slide hay kết quả RQ1 cũ.

## 5. Quy trình

| Bước | Việc | Đầu ra | Thời lượng ước tính |
|---|---|---|---|
| 0 | Điều phối viên tạo file một lần, ghi lại SHA-256 từ `pool-manifest.json` và **khoá** các thuật toán (không sửa G0/C0/BM25 sau bước này) | Manifest | — |
| 1 | Gửi file pilot cho A và B. Mỗi người chấm độc lập 5 hồ sơ | 2 phiếu pilot | 30–45 phút/người |
| 2 | Họp hiệu chỉnh khoảng 30 phút: so các chỗ lệch, làm rõ quy tắc biên (mục 7). **Chỉ sửa câu chữ của hướng dẫn**, không sửa pool. Ghi biên bản | Biên bản hiệu chỉnh, hướng dẫn v0.3.x nếu có sửa | 30 phút |
| 3 | Gửi phiếu Gold50: A nhận file A, B nhận file B. Hai người làm độc lập | — | 5–7 giờ/người, có thể chia nhiều buổi |
| 4 | Nhận phiếu. Kiểm tra tab "Tien do" đạt 100%, mọi ô ĐIỂM thuộc {0, 1, 2}, không lặp số ưu tiên. Lưu **nguyên bản** vào `labels/raw/` kèm SHA-256 | Phiếu thô đã khoá | — |
| 5 | Tính độ đồng thuận trên nhãn thô **trước** hoà giải (mục 8.1) | `agreement.json` | — |
| 6 | Hoà giải: chỉ bàn các cặp (hồ sơ, module) mà A và B lệch điểm. Mỗi cặp ghi nhãn cuối, lý do và người quyết định. Nếu không thống nhất thì chuyển cho C; nếu không có C thì lấy điểm thấp hơn (quy tắc bảo thủ) | `labels/adjudicated.csv` | 1–2 giờ |
| 7 | Khoá nhãn cuối, ghi SHA-256. Sau đó mới mở `pool-key.csv` để chấm điểm phương pháp | — | — |
| 8 | Tính chỉ số theo kế hoạch đăng ký trước (mục 8.2) và báo **mọi** chỉ số đã đăng ký, kể cả khi bất lợi cho G0 | `rq1-blind-report.json` | — |

## 6. Thang điểm

| Điểm | Nhãn | Định nghĩa |
|---|---|---|
| **2** | Ưu tiên | Dạy trực tiếp một kỹ năng học viên còn thiếu, đúng mức kiến thức mà cấp mục tiêu yêu cầu; nên có trong lộ trình |
| **1** | Có ích một phần | Liên quan một nhu cầu nhưng lệch mức kiến thức, chỉ phủ một phần, hoặc là kiến thức tiền đề có ích |
| **0** | Không phù hợp | Không liên quan nhu cầu nào, hoặc dạy nội dung học viên đã được công nhận chính thức |

- **Ưu tiên 1–5 (tuỳ chọn):** đánh số tối đa 5 module mà chuyên gia sẽ đưa vào lộ trình trước. Dùng làm thứ hạng lý tưởng phụ, không bắt buộc.
- **Lý do:** bắt buộc với mọi module điểm 1, khuyến khích khi phân vân.

## 7. Quy tắc biên (thống nhất ở bước 2)

1. **Đạt bài kiểm tra đầu vào nhưng chưa được công nhận:** chuyên gia tự quyết theo chuyên môn. Gợi ý mặc định là điểm 0 hoặc 1, vì học viên đã chứng tỏ được kỹ năng. Phải ghi lý do nếu cho 2. Sau đó so với quy tắc miễn học của hệ thống như một phát hiện riêng.
2. **Hai module tương đương cho cùng một nhu cầu:** cả hai có thể nhận điểm 2. Không giới hạn số module điểm 2.
3. **Module mức thấp hơn yêu cầu** (ví dụ cần mức I mà module ở mức F): thường là 1. Có thể cho 2 nếu học viên chưa có cả mức thấp hơn.
4. **Module mức cao hơn yêu cầu:** thường là 1 hoặc 0.
5. **Module dạy prerequisite của một nhu cầu:** thường là 1. Cho 2 chỉ khi học viên rõ ràng chưa có prerequisite đó.
6. **Hồ sơ trông bất hợp lý:** vẫn chấm, rồi ghi vào ô "Nhận xét chung".

## 8. Kế hoạch phân tích (đăng ký trước khi có nhãn)

### 8.1 Độ đồng thuận (trên nhãn thô)
- Cohen's κ có trọng số bậc hai trên điểm 0/1/2, tỉ lệ trùng tuyệt đối, Krippendorff's α (thang thứ bậc). Báo cáo chung và theo từng cấp Junior/Middle/Senior.
- Ngưỡng diễn giải: κ ≥ 0.60 là chấp nhận được; 0.40–0.60 là trung bình, phải nêu trong mục Threats; dưới 0.40 thì bộ nhãn không đủ tin cậy, phải sửa hướng dẫn và chấm lại bằng pool mới, không giữ nhãn cũ.
- Mức độ nhất quán: điểm trung bình của nhóm RANDOM theo từng người. Nếu một người cho điểm 2 cho hơn 25% module RANDOM mà không có lý do hợp lý, đánh dấu phiếu đó để xem xét.

### 8.2 Chất lượng gợi ý (trên nhãn đã hoà giải)

| Loại | Chỉ số | Định nghĩa |
|---|---|---|
| **Chính** | nDCG@5 | Gain = 2^điểm − 1. IDCG tính từ toàn bộ module đã chấm trong pool của hồ sơ đó |
| Phụ | P@5 (≥1), P@5 (=2) | Tỉ lệ module trong Top-5 đạt điểm ≥ 1 hoặc = 2 |
| Phụ | HR@5 | Top-5 có ít nhất một module điểm 2 |
| Phụ | Recall@5 (=2) | Tỉ lệ module điểm 2 trong pool lọt vào Top-5 |

- **So sánh chính:** G0 với C0 trên nDCG@5. **So sánh phụ:** G0 với BM25, C0 với BM25.
- **Kiểm định:** Wilcoxon signed-rank theo cặp, khoảng tin cậy 95% bằng paired bootstrap (10.000 lần, seed 20261212), hiệu chỉnh Holm trên các so sánh đã đăng ký. Báo hiệu ứng bằng rank-biserial.
- **Ablation:** G0-flat (chỉ khớp trực tiếp) so với G0-graph (lấp chỗ trống bằng PREREQ). Tính được vì module PREREQ đã nằm trong pool.
- **Đo mức vòng tròn của nhãn cũ:** tỉ lệ module OLD_SHORTLIST nhận điểm 2 trong nhãn mù, và HR@5/P@5 của G0 tính lại trên nhãn mới so với số cũ.
- **Báo cáo tất cả**, kể cả khi G0 không còn thắng. Kết quả không có ý nghĩa thống kê vẫn được ghi trong paper.

## 9. Giới hạn còn lại sau khi làm mù

1. **Văn bản module phản ánh taxonomy skill.** Outcome của module trùng nguyên văn outcome của skill trong `skills.json`, và mô tả nêu `researchFocus`. Phiếu đã ẩn outcome của skill, nhưng tên và định nghĩa skill vẫn trùng từ vựng với mô tả module. Làm mù loại bỏ được việc chuyên gia dựa vào nhu cầu và binding do hệ thống tính, nhưng **không** loại bỏ việc catalog được viết từ cùng một khung năng lực. Muốn tách hẳn thì cần catalog do người khác viết hoặc rà soát độc lập.
2. **Yêu cầu của cấp mục tiêu vẫn dùng chung.** Chuyên gia và G0 cùng dựa trên ma trận năng lực của nhóm. Đây là giả định có chủ đích: RQ1 đánh giá việc *chọn module khi đã biết yêu cầu*, không đánh giá bản thân ma trận năng lực.
3. **Hồ sơ synthetic.** Kết quả chỉ khái quát trong phân bố synthetic hiện có.
4. **Pool chỉ gồm G0, C0, BM25, PREREQ, RANDOM.** Module tốt mà không phương pháp nào đề xuất sẽ không được chấm, nên IDCG có thể bị ước lượng thấp. Điều này áp dụng như nhau cho mọi phương pháp trong pool.
5. **Hai chuyên gia** là mức tối thiểu. Có ba người thì κ và hoà giải đáng tin hơn.

## 10. Checklist trước khi gửi

- [ ] Đã chọn A và B, đã nhận khai báo về xung đột lợi ích
- [ ] Đã tạo file một lần và lưu `pool-manifest.json` của lần tạo đó
- [ ] Đã chuyển `KEY_DO_NOT_SEND/` ra khỏi mọi nơi chuyên gia truy cập được
- [ ] Đã gửi file pilot, đã họp hiệu chỉnh, đã có biên bản
- [ ] Đã gửi đúng file A cho A, file B cho B
- [ ] Đã nhận phiếu thô, kiểm tra đủ, lưu nguyên bản kèm SHA-256
- [ ] Đã tính κ trước hoà giải
- [ ] Đã hoà giải, lưu biên bản, khoá nhãn cuối
- [ ] Sau đó mới mở khoá và chấm điểm phương pháp
