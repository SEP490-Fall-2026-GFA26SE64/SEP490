# Thí nghiệm 1: Độ phù hợp của gợi ý

> Bản dịch tiếng Việt để tham khảo. Bản chính là [RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.md](RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.md); nếu hai bản khác nhau thì theo bản tiếng Anh.

Protocol phiên bản 0.4.1, ngày 04/12/2026. v0.4 (sửa thành 0.4.1 cùng ngày, trước khi chấm chính thức) là một thực nghiệm mới, được đăng ký trước khi chấm. Run v0.3 và kết quả của nó giữ nguyên, được báo cáo là thực nghiệm trước. Nội dung v0.2 bên dưới được giữ làm lịch sử.

## Protocol 0.4.1 (hiện hành, đăng ký 04/12/2026; kết quả tạm thời từ một phiếu có AI hỗ trợ)

**Vì sao có v0.4 và 0.4.1**
1. Ở v0.3, người chấm chấm thẻ module của các phương pháp theo danh sách nhu cầu do đồ thị tính. Phiếu hiện trạng thái suy ra, nhu cầu `N1…` và cấp của module. Người chấm thứ hai cho mức 2 cả 247 thẻ khớp liên kết: có thể người chấm đã khớp cấp với danh sách thay vì đánh giá nội dung.
2. Trong bộ gold, 118/214 lỗ hổng (55%, ở 32/50 hồ sơ) là lỗ hổng cấp độ: người học đã có kỹ năng ở cấp khác.
3. v0.4 để chuyên gia tự chọn module trong toàn bộ catalog mà không thấy cấp của module.
4. **0.4.1 (quyết định của người dùng ngày 04/12/2026, trước khi chấm chính thức) làm phép so sánh công bằng ở bốn điểm:**
   - **Thông tin.** Mọi phương pháp đều nhận lỗ hổng kèm mức, nên giấu mức khỏi phương pháp nội dung sẽ biến nó thành hình nộm. Thêm C+ (nội dung có cấp); so sánh chính là G − C+. Giữ C (không cấp) để đo giá trị của cấp độ: C+ − C.
   - **Ngân sách.** Mọi phương pháp đề xuất đúng 5 module. G lấy module theo thứ tự bước; ở v0.3, một bước của G có thể chứa 2 module thay thế mà chỉ tính một lần.
   - **Đáp án.** Với mỗi lỗ hổng, chuyên gia ghi tất cả module phù hợp, không giới hạn, để một module thay thế đúng không bị tính là sai. Danh sách "5 module học trước" là phần phụ, đo việc ưu tiên.
   - **Độc lập.** Phiếu yêu cầu cam kết bằng văn bản (không xem kết quả thuật toán, `rankings.json`, liên kết catalog, không dùng AI hay script) và giờ bắt đầu, kết thúc. Trang cảnh báo khi lựa chọn gần như trùng hoàn toàn liên kết catalog.
   - Phiếu thử của 0.4 (một người chấm, run `20261204-v04`) trùng liên kết catalog ở cả 214 lỗ hổng. Phiếu được giữ làm thử nghiệm, không tính vào kết quả.

**Mỗi bên nhận gì**

| | Lỗ hổng của người học | Cấp của module | Đầu vào khác |
|---|---|---|---|
| G | Kỹ năng × cấp | Có (liên kết TEACHES) | Quan hệ tiên quyết |
| C+ | Kỹ năng × cấp | Không: văn bản module gồm tiêu đề, mô tả, đầu ra | không |
| C | Chỉ kỹ năng thiếu, không có cấp | Không | không |
| Chuyên gia | Kỹ năng × cấp, kèm mục tiêu cần đạt ở cấp đó | **Không**: mã ngẫu nhiên M01–M72 với tiêu đề, mô tả, đầu ra; không cấp, không kỹ năng, không liên kết | Mục tiêu nghề nghiệp (Application Developer và cấp, kèm phạm vi) và yêu cầu của cấp theo Nền tảng / Trung cấp / Nâng cao, đánh dấu đã đạt hay còn thiếu |

- Lỗ hổng là các yêu cầu của cấp chưa có bằng chứng chính thức hay kết quả đầu vào Đạt, suy ra từ dữ kiện thô; engine kiểm tra chúng trùng lỗ hổng của bộ dữ liệu.
- Đã quét văn bản module tìm chữ chỉ cấp: chỉ 2 cách dùng thông thường ("intermediate values", "expert users"), không sửa nội dung.

**Phương pháp (mỗi phương pháp 5 module)**

| Mã | Đề xuất |
|---|---|
| G | Lỗ hổng theo thứ tự tiên quyết; mỗi bước liệt kê mọi module DẠY lỗ hổng; lấy 5 module đầu theo thứ tự bước. |
| C+ | Mỗi lỗ hổng một truy vấn TF-IDF (tên kỹ năng, định nghĩa, đầu ra của đúng mức) so với văn bản module không cấp; điểm = cosine lớn nhất. Không liên kết, không cạnh. |
| C | Mỗi kỹ năng thiếu một truy vấn (tên, định nghĩa, đầu ra của mọi mức); còn lại như C+. |
| G0 | Khớp liên kết chính xác trên lỗ hổng (tham chiếu). |
| R | Ngẫu nhiên có seed (kiểm tra). |

Seed `rq1-v04-20261204` (giữ nguyên để mã M01… giống 0.4). Engine: `frontend/src/features/platform-admin/rq1PanelEngineV4.ts`, dùng chung cho trang và `tools/rq1_v04.mjs`. Run `20261204-v041`: 50 hồ sơ, 214 lỗ hổng (118 lỗ hổng cấp độ ở 32 hồ sơ).

**Tham chiếu: nhóm thẩm định nội bộ**
- Một phiếu `RQ1_v041_Phieu_Chon_Module.xlsx`, giống nhau cho mọi người chấm: `Huong_dan`, `Tong_quan`, `Catalog_module`, `HS01`–`HS50`, `Nguoi_cham`.
- Phần ②: với từng lỗ hổng `L01…`, mã tất cả module lấp được lỗ hổng ở đúng mức, hoặc "Không". Ô trống bị từ chối.
- Phần ③: "nếu người học chỉ học được 5 module", mỗi dòng T1–T5 một mã theo thứ tự học; được ít hơn 5, tối thiểu 1, không trùng.
- `Nguoi_cham`: bí danh, ngày, có tham gia dựng catalog không, cam kết độc lập (Có/Không), giờ bắt đầu và kết thúc, ghi chú minh bạch.
- Hai người làm độc lập. Đồng thuận: số lỗ hổng chọn giống hệt, Jaccard trung bình theo lỗ hổng, κ Cohen trên mọi quyết định lỗ hổng × module; với phần ③: số danh sách giống hệt kể cả thứ tự, và Jaccard trung bình.
- Người thứ ba phân xử mọi lỗ hổng và mọi Top 5 mà hai người khác nhau. Phiếu cuối giữ các câu trả lời trùng nhau.

**Thước đo (so với phiếu sau phân xử)**
- **Phủ lỗ hổng@5 (thước đo chính đã đăng ký):** tỷ lệ lỗ hổng của hồ sơ có ít nhất một module chuyên gia chọn nằm trong 5 module của phương pháp. Lỗ hổng ghi "Không" bị bỏ qua.
- Phủ / trần: số lỗ hổng được phủ chia cho min(5, số lỗ hổng), cùng trần cho mọi phương pháp. Phủ lỗ hổng cấp độ@5.
- HR@5, P@5, recall của module được chọn, nDCG@5 (nhị phân).
- So với phần ③ (phụ, mô tả): trùng Top 5 và khớp thứ tự (nDCG có trọng số, gain = 6 − thứ hạng của chuyên gia). Thứ tự tiên quyết cho G lợi thế ở đây; chỉ báo cáo, không kiểm định.
- G tính theo bước (đơn vị v0.3, tính cả module thay thế): chỉ để tham khảo.
- **So cặp:** G − C+ (chính), C+ − C, G − C, G − G0, G − R; 10.000 lần bootstrap hồ sơ có seed, khoảng phân vị 95%; thắng/hòa/thua theo phủ lỗ hổng.
- **Phân tầng:** có/không lỗ hổng cấp độ (32/18), lộ trình ≤5 và >5 bước, Junior/Middle/Senior.
- **Chẩn đoán (liên kết catalog, phụ):**
  - Chuyên gia so với catalog: trong các module được chọn, bao nhiêu gắn với đúng kỹ năng ở đúng cấp, cùng kỹ năng khác cấp, hay kỹ năng khác; và bao nhiêu lỗ hổng trùng nguyên tập của catalog.
  - Top 5 đúng cấp trước khi chấm: G 184/184 (vài hồ sơ có ít hơn 5 module); C+ 127/250, 50 cùng kỹ năng khác cấp, 73 kỹ năng khác; C 78/250, 141, 31; G0 184/250; R 15/250.

**Giả thuyết**
- H1 (chính): phủ lỗ hổng@5 của G − C+ > 0 (khoảng 95% không chứa 0).
- H2: C+ − C > 0: biết cấp giúp ích ngay cả khi không có đồ thị.
- H3: chênh lệch G − C+ lớn hơn ở hồ sơ có lỗ hổng cấp độ.
- H4 (mô tả): phần lớn lựa chọn của chuyên gia gắn với đúng kỹ năng và đúng cấp của lỗ hổng.

**Hạn chế cần báo cáo**
- Nhóm thẩm định là nội bộ, không phải chuyên gia độc lập; một vai trò và một nhóm hồ sơ tổng hợp.
- Lỗ hổng được cho sẵn; v0.4.1 kiểm tra việc đề xuất, không kiểm tra việc tìm lỗ hổng.
- Tiêu đề và đầu ra module vẫn có thể gợi độ sâu; nhiệm vụ chỉ mù cấp ở nhãn.
- Cam kết độc lập là tự khai.
- C và C+ là một thiết kế dựa trên nội dung; cách biểu diễn văn bản khác có thể tốt hơn.

**Lệnh**
```sh
node documents/research/tools/rq1_v04.mjs form 20261204-v041                                  # đã chạy
node documents/research/tools/rq1_v04.mjs adjudicate 20261204-v041 <phieu-A.xlsx> <phieu-B.xlsx>
node documents/research/tools/rq1_v04.mjs score 20261204-v041 <phieu-A.xlsx> [<phieu-B.xlsx> [<phan-xu.xlsx>]]
```

### Kết quả tạm thời (run 20261204-v041, một phiếu có AI hỗ trợ, chốt ngày 04/12/2026)

**Trạng thái.** Một phiếu (bí danh UE-01) được chấm bằng `rq1_v04.mjs score 20261204-v041 inputs/RQ1_v041_UE-01.xlsx`. Phiếu tự ghi vai trò là "Đánh giá tham khảo do AI hỗ trợ; không phải chuyên gia độc lập" và để trống cam kết độc lập, giờ bắt đầu/kết thúc và mục tham gia dựng catalog. Người dùng chốt các con số này làm kết quả tạm thời ngày 04/12/2026. Đây **không** phải kết quả nhóm thẩm định đã đăng ký: chỉ một người chấm, chưa phân xử, phiếu không độc lập. SHA-256 đầu vào bắt đầu bằng `5a2879dbeb98`; `report.json` có `preliminary: true`.

**Tên gọi.** Thước đo chính được trình bày là **Gap Hit Rate@5 (GHR@5)**, "tỷ lệ trúng Top 5 theo lỗ hổng": tỷ lệ lỗ hổng của người học mà 5 module gợi ý có chứa module được chọn cho lỗ hổng đó. Đây chính là phủ lỗ hổng@5 đã đăng ký, với tên rõ hơn. HR@5 chuẩn (theo người học) vẫn được tính và đưa vào phụ lục: nó bão hòa (G, C+ và G0 đều 100%).

| Phương pháp | GHR@5 | GHR@5 / trần | GHR@5 ở lỗ hổng cấp độ | HR@5 (chuẩn) | Trùng Top 5 |
|---|---|---|---|---|---|
| G | **84,2%** | 93,1% | 84,7% | 100% | 70,5% |
| C+ | 69,2% | 76,8% | 71,4% | 100% | 54,0% |
| C | 47,9% | 52,3% | 44,3% | 92% | 40,0% |
| G0 | 86,3% | 96,0% | 85,9% | 100% | 77,1% |
| R | 5,5% | 7,0% | 4,2% | 26% | 5,0% |

| Chênh lệch so cặp (GHR@5, điểm %, KTC 95% bootstrap) | Mọi lỗ hổng | Lỗ hổng cấp độ | Thắng / hòa / thua |
|---|---|---|---|
| **G − C+ (H1)** | **+15,0 [9,9; 20,4]** | +13,3 [6,1; 21,5] | 24 / 25 / 1 |
| C+ − C (H2) | +21,3 [14,8; 28,5] | +27,1 [16,7; 38,2] | 29 / 21 / 0 |
| G − C | +36,3 [28,9; 44,0] | +40,4 [28,4; 52,7] | 39 / 11 / 0 |
| G − G0 | −2,1 [−4,1; −0,3] | −1,2 [−4,9; 2,8] | 1 / 41 / 8 |
| G − R | +78,7 [71,1; 85,8] | +80,5 [71,0; 89,4] | 50 / 0 / 0 |

- H1 và H2 được ủng hộ trên phiếu này. H3 thì không: G − C+ là +10,4 điểm % ở 32 hồ sơ có lỗ hổng cấp độ (84,1% so với 73,7%) và +23,1 điểm % ở 18 hồ sơ không có (84,4% so với 61,3%).
- G − G0 hơi âm: với 5 module, G dành chỗ cho module thay thế của cùng một lỗ hổng. Tính theo bước (đơn vị v0.3), G đạt 89,5%.
- Độ dài lộ trình: >5 bước (n=15) G 54,3%, C+ 45,4%, C 29,3%; ≤5 bước (n=35) G 97,0%, C+ 79,4%, C 55,9%.
- Chuyên gia so với catalog (H4): 251/280 module được chọn đúng kỹ năng và cấp của lỗ hổng, 22 cùng kỹ năng khác cấp, 7 kỹ năng khác; 172/214 lỗ hổng trùng nguyên tập của catalog.
- Cách đọc: biết cấp độ giúp nhiều nhất (C+ ≫ C), liên kết của đồ thị cải thiện thêm (G > C+), còn thứ tự tiên quyết không làm tăng độ phủ khi chỉ có 5 module.

## Protocol 0.3 (trước đó)

**Trạng thái:** đã tính điểm ngày 03/12/2026 từ phiếu của một người chấm (`results/rq1/20261203-v03/report.json`). Kết quả sơ bộ cho tới khi xử lý xong các mục còn mở ở phần "Kết quả".

**Vì sao đổi so với v0.2**
1. G0 không phải duyệt đồ thị. Nó chấm 1/0 theo khớp chính xác, phá hòa bằng hash, và điền module ngẫu nhiên cho đủ 5. Sản phẩm thật lại gợi ý theo từng bước có thứ tự.
2. Tham chiếu bị vòng lặp. Người chọn danh sách ở v0.2 thấy nhu cầu dưới dạng mã `SKILL|LEVEL`, cũng chính là khóa mà G0 dùng để khớp.
3. Ở catalog v0.1, outcomes của module chép nguyên câu outcome của skill, nên khớp văn bản chỉ còn là dò chữ trùng.

**Đầu vào cố định**
- 50 hồ sơ giữ riêng (`gold50-profiles.jsonl`).
- Catalog v0.2 ([application-developer-v0.2](data/rq1/application-developer-v0.2/README.md)): giữ nguyên mã và binding, viết lại văn bản module bằng lời độc lập, có thêm ma trận truy vết.
- Mọi phương pháp nhận cùng một danh sách nhu cầu học. Danh sách này được tính một lần, tất định: yêu cầu của vị trí trừ đi bằng chứng chính thức và các mục được miễn qua baseline.

**Các phương pháp**

| Mã | Phương pháp | Đơn vị Top 5 |
|---|---|---|
| G | Lộ trình của sản phẩm. Nhu cầu sắp theo thứ tự tiên quyết; mỗi bước là một cặp skill–cấp, gồm mọi module TEACHES cặp đó làm phương án thay thế. | 5 bước đầu. Lộ trình ngắn hơn thì không điền thêm. |
| G0 | Ablation khớp chính xác (G0 của v0.2) | 5 module |
| C | Lọc nội dung TF-IDF. Mỗi nhu cầu một truy vấn (tên skill, định nghĩa, outcomes mục tiêu, cấp); điểm module là cosine lớn nhất qua các nhu cầu. Không dùng binding, cạnh đồ thị hay nhãn. | 5 module |
| R | Ngẫu nhiên có seed (sanity check) | 5 module |

Seed `rq1-v03-20261203`. Engine `frontend/src/features/platform-admin/rq1PanelEngine.ts` dùng chung cho tab "RQ1 v0.3" của trang benchmark và script `tools/rq1_v03.mjs`.

**Tham chiếu: nhóm thẩm định nội bộ, chấm mù trên pool**
- Pool của mỗi hồ sơ là hợp Top 5 của 4 phương pháp: 10–17 thẻ mỗi hồ sơ, tổng 645 thẻ. Thẻ được trộn bằng seed và đặt mã `P01…` riêng cho từng hồ sơ.
- Người chấm thấy: cấp vị trí, số yêu cầu đã đạt và được miễn, và các nhu cầu `N1…` viết bằng tên skill, cấp và outcome, không có mã.
- Người chấm không thấy: mã module, mã skill, binding, tên phương pháp, thứ hạng hay điểm.
- Thang chấm:
  - 2 = đáp ứng trực tiếp một nhu cầu hiện tại.
  - 1 = bổ trợ.
  - 0 = không phù hợp.
- Thẻ mức 2 phải ghi mã nhu cầu nó đáp ứng. Thẻ ngoài pool là chưa chấm, không phải 0.
- Nhóm thẩm định gồm thành viên dự án. Người dựng catalog hoặc thuật toán không nên chấm; nếu có thì phải công khai. Người chấm thứ 2 dùng để tính κ có trọng số tuyến tính; người thứ 3 phân xử bất đồng. Phiếu cuối ghi nhãn đã phân xử.

**Thước đo** (tính theo từng hồ sơ rồi lấy trung bình)
- **HR@5** (thước đo chính đã đăng ký): 1 nếu có ít nhất một đơn vị trong Top 5 phù hợp.
- **Độ phù hợp của một bước G:**
  - Mức dễ: có ít nhất một phương án đạt mức 2.
  - Mức chặt: mọi phương án đều đạt mức 2.
  - Báo cáo riêng cả hai mức.
- **P@5:** số đơn vị phù hợp / 5. Đơn vị thiếu tính là không phù hợp.
- **Phủ nhu cầu@5:** tỉ lệ nhu cầu của hồ sơ được phủ bởi ít nhất một thẻ mức 2 trong Top 5 có gắn mã nhu cầu đó.
- **nDCG@5:** gain tuyến tính. Với một bước G, gain là mức cao nhất trong các phương án của bước. Thứ hạng lý tưởng lấy từ pool đã chấm. Không áp dụng khi DCG lý tưởng bằng 0.
- **Phân tích so cặp:** G−C, G−G0 và G−R; bootstrap 10.000 lần theo hồ sơ với seed cố định, khoảng phân vị 95%; thắng/hòa/thua tính trên phủ nhu cầu.
- **Phân tầng:** lộ trình ≤5 bước và >5 bước (15/50 hồ sơ có >5 bước), và theo cấp Junior/Middle/Senior.

**Giới hạn phải nêu trong bài**
- HR@5 của G dự kiến bão hòa: catalog phần lớn có một module cho mỗi cặp skill–cấp, và G đưa ra mọi phương án. Sự khác biệt thật nằm ở precision, mức trúng chặt, phủ nhu cầu và tầng >5 bước.
- Người chấm là nhóm nội bộ, không phải chuyên gia độc lập.
- Chỉ có một vai trò.
- Catalog chưa được rà độc lập trước khi chạy.
- Kết quả trùng danh sách đồng thuận của v0.2 (48/50 so với 41/50) chỉ còn là kết quả thăm dò.

**Lệnh**
```sh
node documents/research/tools/rq1_v03.mjs form 20261203-v03                       # đã chạy
node documents/research/tools/rq1_v03.mjs score 20261203-v03 <phieu_cuoi.xlsx> [nguoi_cham_2.xlsx]
```

---

### Kết quả (run 20261203-v03, một người chấm, sơ bộ)

**Đầu vào.** Người chấm `UE-01` chấm 645/645 thẻ:
- điểm: 472 thẻ mức 0, 159 thẻ mức 1, 14 thẻ mức 2;
- thẻ mức 2 chỉ có ở 12/50 hồ sơ;
- chưa có phiếu thứ 2 nên chưa tính κ;
- mục còn mở:
  - phần người chấm có tham gia dựng catalog hay thuật toán hay không đang ghi "Không xác định";
  - ngày chấm ghi 02/12/2026, sớm hơn ngày xuất phiếu 03/12/2026, nên người chấm cần sửa lại.

**Phân tích đã đăng ký** (đơn vị phù hợp khi đạt mức 2; `report.json`):

| Phương pháp | HR@5 | P@5 | Phủ nhu cầu@5 | nDCG@5 (12 hồ sơ có thẻ mức 2) |
|---|---|---|---|---|
| G (bước lộ trình) | 0,22 | 0,044 | 0,049 | 0,740 |
| G0 (khớp chính xác) | 0,18 | 0,040 | 0,047 | 0,659 |
| C (TF-IDF) | 0,24 | 0,056 | 0,057 | 0,893 |
| R (ngẫu nhiên) | 0,04 | 0,008 | 0,013 | 0,106 |

Với G, mức trúng chặt bằng mức dễ trên run này. Có 39/171 bước G trong Top 5 có phương án thay thế, nhưng không bước nào làm thay đổi kết quả trúng/trượt.

| Chênh lệch so cặp (bootstrap, KTC 95%) | HR@5 | Phủ nhu cầu@5 | Thắng / hòa / thua |
|---|---|---|---|
| G − C | −0,02 [−0,06; 0,00] | −0,009 [−0,020; 0,000] | 0 / 47 / 3 |
| G − G0 | +0,04 [0,00; 0,10] | +0,002 [−0,006; 0,010] | 2 / 47 / 1 |
| G − R | +0,18 [0,08; 0,30] | +0,036 [0,013; 0,064] | 9 / 41 / 0 |

**Trả lời RQ1 trên run này.**
- Lộ trình đồ thị không cho Hit Rate@5 cao hơn lọc nội dung: G − C = −0,02, KTC [−0,06; 0,00].
- Cả hai phương pháp đều hơn ngẫu nhiên.
- Kết quả bị trần giới hạn: chỉ 12 hồ sơ có thẻ mức 2, nên không phương pháp nào vượt được HR@5 = 0,24.
- Theo tầng (`report.json`): ở tầng ≤5 bước, G = C (cùng 0,11); ở tầng >5 bước, C cao hơn (0,53 so với 0,47, n = 15).

**Thăm dò, quyết định sau khi xem điểm** (`posthoc.json`, `tools/rq1_v03_posthoc.mjs`):
- Nếu tính mức ≥ 1 là phù hợp, HR@5 là G 0,84, G0 0,86, C 0,88 và R 0,30.
- P@5 là G 0,48 và C 0,52, với G − C = −0,044 [−0,080; −0,008].
- So điểm chấm với binding của catalog:
  - Thẻ TEACHES đúng một nhu cầu hiện tại (cùng skill và cấp): 99 thẻ mức 0, 134 mức 1, 14 mức 2.
  - Thẻ đúng skill của nhu cầu nhưng khác cấp: 50 thẻ mức 0, 24 mức 1, 0 mức 2.
  - Thẻ không liên quan: 323 thẻ mức 0, 1 mức 1, 0 mức 2.
- Người chấm loại gần hết thẻ không liên quan. Tuy nhiên, chỉ 6% thẻ dạy đúng nhu cầu được chấm mức 2. Điều này cho thấy người chấm hiểu "đáp ứng trực tiếp" rất chặt, và đó là lý do chính khiến thước đo đã đăng ký gần sàn.

**Người chấm thứ 2 (`second-reviewer.json`, `tools/rq1_v03_second.mjs`).**
- Người chấm `UE-02` chấm 645/645 thẻ: 184 thẻ mức 0, 208 mức 1, 253 mức 2. Ngày chấm và phần công khai việc tham gia dựng catalog còn để trống.
- Đồng thuận với `UE-01`: trùng khớp 0,34, κ có trọng số tuyến tính = 0,18 (rất thấp); 433 thẻ khác nhau.
- `UE-02` chấm mức 2 cho cả 247 thẻ TEACHES đúng nhu cầu, và ở 247/253 thẻ mức 2 thì mã nhu cầu trùng binding của catalog. Người này cũng cho mức 1 ở 136 thẻ không liên quan.
- Nếu chỉ dùng `UE-02`:
  - HR@5 = 1,00 cho G, G0 và C; 0,34 cho R.
  - G − C: precision +0,16 [0,10; 0,22], phủ nhu cầu +0,13 [0,07; 0,18].
  - Vì điểm này trùng với binding mà G dựa vào, phép so sánh này đo mức khớp với catalog nhiều hơn là một đánh giá độc lập. Nó chỉ hợp lệ nếu `UE-02` không dựng hay biết binding, điều này chưa được công khai.
- Hai người chấm dẫn tới kết luận phụ trái ngược nhau. Chưa có kết quả RQ1 cuối cùng cho tới khi người thứ 3 phân xử 433 thẻ (`adjudication/RQ1_v03_Phan_Xu.xlsx`).

**Trước khi báo cáo chính thức:** cần phiếu thứ 2 chấm độc lập để tính κ và phân xử; cần người chấm ghi đúng ngày chấm và công khai việc có tham gia dựng catalog hay không.

## Protocol 0.2 (lịch sử)

## Câu hỏi đã đăng ký

> How does the Recommendation Relevance (Hit Rate@5) of the Graph-Traversal algorithm compare to a baseline Content-Based Filtering approach for matching learning modules to skill gaps?
>
> (Dịch: Độ phù hợp gợi ý (Hit Rate@5) của thuật toán duyệt đồ thị so với phương pháp đối chứng Content-Based Filtering như thế nào khi ghép học phần với lỗ hổng kỹ năng?)

Nguồn: [trích yêu cầu nghiên cứu Version 3](sources/version-3/research-scope-extract.md). Câu chữ giữ nguyên. Protocol này vận hành hoá độ phù hợp của học phần ở bước gợi ý ban đầu, không đo hiệu quả học thực tế.

## Đối tượng nghiên cứu và đầu vào chung

**Bộ hồ sơ.** Một trường hợp duy nhất: Application Developer, cấp Junior/Middle/Senior.
- Tạo 500 hồ sơ giả lập khác nhau: 450 hồ sơ development và 50 hồ sơ giữ riêng để chuyên gia gắn nhãn.
- Chọn 5–10 hồ sơ pilot từ 450 hồ sơ development, không bao giờ lấy từ 50 hồ sơ cuối.
- Hai chuyên gia thật trở lên gắn nhãn độc lập cho hồ sơ pilot và hồ sơ cuối. Người phụ trách dự án báo cáo về khả năng tham gia của chuyên gia; gói này chưa thu thập nhãn hay phê duyệt nào của chuyên gia.

**Snapshot từng hồ sơ.** Chụp mỗi hồ sơ sau baseline và trước khi chuyên gia duyệt lộ trình. Ghi lại:
- Định danh tổ chức và hồ sơ giả lập.
- Vị trí và cấp đã chọn.
- Các yêu cầu chính xác theo kỹ năng–cấp độ kiến thức–phiên bản.
- Bằng chứng chính thức còn tương thích.
- Kết quả từng nhóm baseline.

**Nhu cầu học ban đầu.** Suy ra qua thành phần đang sở hữu nghiệp vụ này trong ứng dụng.
- Đạt baseline chỉ mang tính chẩn đoán, không phải thành tích chính thức.
- Không mở rộng chuỗi tiên quyết chưa được đánh giá, và không dùng lựa chọn của chuyên gia làm đầu vào cho mô hình.
- Phép đánh giá chính chỉ dùng hồ sơ có nhu cầu học bằng học phần. Các trường hợp không có lỗ hổng, thiếu học phần hoặc chỉ có chứng chỉ được giữ trong một báo cáo độ phủ/độ bền vững riêng.

**Catalog ứng viên chung.** Khóa một catalog ứng viên chung gồm mọi đặc tả học phần giả lập đủ điều kiện benchmark, cùng tổ chức, phiên bản nhất quán.
- Adapter ứng dụng sau này còn phải kiểm tra điều kiện phát hành và truy cập thực tế. Đủ điều kiện benchmark không có nghĩa là học phần đã được phát hành trong ứng dụng.
- Ở phép so sánh chính, không lọc trước tập ứng viên theo đúng lỗ hổng của hồ sơ.
- Phiên bản sửa đổi và phiên bản nội dung của học phần được cố định; nhiều bản sửa đổi không phải là gợi ý trùng lặp.
- Chức năng tra catalog hiện có lọc theo kỹ năng được yêu cầu, nên cần một adapter xuất dữ liệu cho nghiên cứu, không thể dùng nguyên làm tập ứng viên chung.

**Phân tầng và kiểm tra trùng lặp.**
- Phân tầng theo cấp, số lỗ hổng và lịch sử bằng chứng; khóa số lượng thực tế của từng tầng sau khi audit catalog.
- Phát hiện các vector yêu cầu-và-bằng-chứng trùng hoặc gần trùng trước khi chia tập.
- Không coi các catalog tổ chức được sao chép là những miền độc lập.

**Dữ liệu seed cũ (chỉ là bối cảnh).** Seed development quan sát được có 270 tài liệu, 237 cặp kỹ năng–cấp độ và 79 kỹ năng; 204 cặp có một học phần và 33 cặp có hai. Đây là số liệu quan sát trên seed, không phải số ứng viên cuối cùng, và không phải số liệu của Application Developer.

**Catalog dựng lại.** [Catalog](data/rq1/application-developer-v0.1/README.md) dựng lại có 20 kỹ năng và 72 đặc tả. Cần rà mức phù hợp của đặc tả trước khi khóa; bài học hoàn chỉnh nằm ngoài phạm vi.

## Thuật toán có thể tái lập (đề xuất)

Đây là các đề xuất thiết kế v0.1 để chạy pilot rồi khóa, không phải mô tả một mô hình Top 5 đã triển khai sẵn.

### G0: khớp đồ thị có cấu trúc

**Cách tính điểm.**
- Duyệt các yêu cầu của vị trí/cấp đã chọn và các ánh xạ "học phần dạy kỹ năng" đã xác minh.
- Ứng viên được 1 điểm nếu ràng buộc kỹ năng–cấp độ kiến thức–phiên bản của nó khớp đúng một yêu cầu ban đầu chưa đạt đã xác lập; ngược lại 0 điểm.

**Cách xếp hạng.**
- Xếp theo điểm giảm dần, sau đó theo hash có seed của (mã hồ sơ, mã học phần) tăng dần.
- Seed và định nghĩa hash phải giống nhau giữa các lần chạy, và dùng chung để phá hoà điểm cho CBF.
- Trả về 5 ứng viên khác nhau khi có ít nhất 5 ứng viên.
- Các ứng viên không khớp được điền thêm vẫn hiển thị và vẫn bị tính là không phù hợp; không tự tạo thêm học phần hợp lệ.
- Lưu lại lý do ánh xạ để truy vết được.

**Lý do giữ G0 đơn giản.** G0 cố ý đơn giản để cho thấy giá trị của khớp có cấu trúc, không tự đặt trọng số cho độ trung tâm, thời gian, giá hay mức thành thạo. G0 không tối ưu chương trình học và không chứng minh đóng góp của việc duyệt tiên quyết sâu. Bước sinh lộ trình ban đầu trong ứng dụng vẫn giữ mọi lựa chọn thay thế hợp lệ.

### C0: lọc dựa trên nội dung

**Mô hình.** Fit TF-IDF chỉ trên kho văn bản học phần đã khóa.
- Thiết lập đề xuất: văn bản tiếng Anh, chữ thường, unigram/bigram theo từ, chuẩn hoá L2, không có trọng số học từ nhãn.
- Văn bản học phần gồm tiêu đề, learning outcomes, mô tả tình huống và nhãn cấp độ kiến thức ghi rõ.

**Vector truy vấn và xếp hạng.**
- Mỗi vector lỗ hổng dựng từ tên/mô tả kỹ năng và cấp độ. Lấy trung bình các vector lỗ hổng với trọng số bằng nhau rồi chuẩn hoá.
- Xếp hạng theo độ tương đồng cosine, dùng cùng quy tắc phá hoà có seed.
- Ghi lại các trường hợp vector bằng 0, và dùng quy tắc phá hoà thay vì tự đặt điểm.
- Audit ngôn ngữ và độ đầy đủ của văn bản trước khi chọn tiền xử lý cuối. [T2](RELATED_WORK.md) mô tả thư viện nền.

**Tiền xử lý.**
- Loại mã máy, mã quan hệ nhúng và các đoạn lặp về seed/trạng thái bằng một quy tắc tiền xử lý duy nhất có ghi chép.
- Giữ tên kỹ năng thật và văn bản đặc tả có nghĩa: độ tương đồng trên tên tự nhiên tự nó không phải rò rỉ dữ liệu.
- Không dùng cạnh đồ thị, nhãn ẩn hay thứ hạng ưu tiên của chuyên gia trong C0.
- Không chọn cách tiền xử lý hay tham số xếp hạng dựa trên gold50.

### Đối chứng phụ

Áp cùng bộ lọc khớp chính xác cho cả G0 và C0, rồi so thứ tự của chúng trong tập ứng viên hợp lệ. Báo cáo riêng, kể cả các danh sách ngắn hơn 5. Cách này tách hiệu ứng của ánh xạ có cấu trúc khỏi hiệu ứng xếp hạng bên trong tập hợp lệ.

Có thể thêm một bảng xếp hạng ngẫu nhiên có seed, ghi rõ là phép kiểm tra hợp lý (sanity check). Không có phương pháp đối chứng neural nào khác được tuyên bố.

## Đánh giá của chuyên gia và kiểm soát rò rỉ

**Quy tắc chấm.** Dùng [EXPERT_ANNOTATION_GUIDE.md](EXPERT_ANNOTATION_GUIDE.md).
- Thang điểm: 0 không phù hợp, 1 bổ trợ, 2 phù hợp trực tiếp. Mức 2 xác định tập phù hợp.
- Tối đa 5 học phần ưu tiên được ghi riêng; cho phép các học phần tương đương chấp nhận được.
- Chuyên gia xem mô tả, outcomes và phạm vi học phần, không xem kết quả thuật toán hay bảng đáp án TEACHES điền sẵn.
- Giữ lại từng đánh giá độc lập và lịch sử phân xử.

**Cổng mở A1.** Dùng pilot để đo công sức gắn nhãn, rồi chọn chấm toàn catalog hoặc một chiến lược độ phủ có ghi chép trước khi đánh giá chính thức.
- Tập ứng viên xếp hạng phải luôn là toàn bộ catalog chung, kể cả khi gộp (pool) nhãn. Mục chưa được chấm không bao giờ bị coi là mức 0.
- Nếu dùng pool mù: phải gồm kết quả của mọi phương pháp được so sánh và một mẫu đối chứng có ghi chép; chấm mọi mục trong Top 5 trả về; công bố sai lệch do pooling; và không báo cáo Recall/nDCG toàn catalog khi chưa đủ nhãn.
- Với mỗi hồ sơ trong tập truy vấn có đáp án, phải xác nhận độc lập ít nhất một ứng viên phù hợp. Hồ sơ không có đáp án vàng được báo cáo riêng, không âm thầm loại sau khi đã thấy điểm.
- Protocol chấm sửa đổi phải được đánh phiên bản trước khi chấm lần chạy cuối.

**Khóa trước khi lộ nhãn.**
- Nhãn pilot có thể dùng để hoàn thiện hướng dẫn.
- Khóa thuật toán và rubric trước khi nhãn cuối được lộ cho người phát triển; ghi riêng thời điểm có nhãn chuyên gia và thời điểm khóa thuật toán.
- Nếu có thay đổi sau khi đã thấy dữ liệu test, đánh dấu kết quả là khám phá (exploratory) và dùng một bộ test mới cho mọi khẳng định xác nhận.

## Thước đo và phân tích

Gọi P(u) là tập Top 5 trả về và G(u) là mọi ứng viên mức 2 theo protocol độ phủ cuối cùng.

- **HR@5** = trung bình trên các hồ sơ hợp lệ của `1[P(u) giao G(u) khác rỗng]`.
- **Precision@5** = trung bình của `số mục mức 2 trong Top 5 / 5`, cho catalog chính có ít nhất 5 ứng viên; ô gợi ý bị thiếu tính là 0.
- **Recall@5** = trung bình của `số lần trúng / |G(u)|`, chỉ khi tập phù hợp đã được chấm đủ và khác rỗng.
- **nDCG@5 có thang điểm** dùng **gain tuyến tính** `grade/log2(rank+1)`, chia cho DCG lý tưởng tính trên cùng tập ứng viên đã chấm.
  - Mức 1 vẫn đóng góp vào gain dù không tính là phù hợp cho HR.
  - Khi IDCG=0 thì báo cáo là không áp dụng.
  - Không âm thầm thay bằng gain mũ, hay cách xử lý hoà trung bình của thư viện, cho bảng xếp hạng tất định.

**Ví dụ kiểm tra thước đo.** Đáp án A/B/C/D/E và dự đoán A/X/Y/Z/W cho 1 lần trúng, Precision 0.2 và Recall 0.2. Đây là ví dụ kiểm tra công thức, không phải kết quả nghiên cứu. HR có thể bão hoà ở catalog dễ, nên phải báo cáo thêm các thước đo bổ sung và số ứng viên, không chỉ chọn thước đo có lợi nhất.

**Phân tích so cặp.** Tính chênh lệch so cặp G0–C0 trên cùng hồ sơ.
- Phân tích đề xuất: 10.000 lần bootstrap lấy mẫu lại hồ sơ có seed, khoảng phân vị 95%, kèm số trận thắng/hoà/thua và kết quả mô tả theo cấp.
- Nếu các hồ sơ dùng chung một khuôn sinh, phải lấy mẫu lại theo cụm khuôn hoặc công bố sự phụ thuộc.
- 50 hồ sơ gold không phải 500 quan sát độ chính xác: một lần trúng làm HR thay đổi 2 điểm phần trăm.
- Thước đo phụ và đối chứng phụ là khám phá, trừ khi đã đăng ký trước.
- Báo cáo cả trường hợp không có hiệu ứng hoặc kết quả kém hơn, không đổi tiêu chí thành công.

## Hiện vật và cổng kiểm chứng

**Nơi lưu.** Lưu các phiên bản dữ liệu trong `data/rq1/<dataset-version>/` và các lần chạy trong `results/rq1/<run-id>/`. Thư mục lần chạy đầu tiên là `results/rq1/20261125-rerun/`. Quy tắc chung xem [DATA_AND_REPRODUCIBILITY.md](DATA_AND_REPRODUCIBILITY.md).

**Hiện vật bắt buộc:**
- JSONL catalog và hồ sơ, mã của từng tập chia.
- Kết quả rà catalog, manifest tiền xử lý.
- Nhãn độc lập và nhãn đã phân xử.
- Toàn bộ bảng xếp hạng hoặc điểm, thước đo theo từng hồ sơ.
- Phân tích so cặp và danh sách loại trừ.

**Điều kiện trước một lần chạy cuối:**
- Kiểm tra chính xác định danh, phiên bản và tenant.
- 500 hồ sơ khác nhau, chia 450/50; tập pilot và tập test tách biệt.
- Nhãn thật, không có metadata bịa.
- Kiểm tra thước đo bằng các ví dụ tính tay.
- Hành vi với trùng lặp, vector 0, hoà điểm và không có ứng viên.
- Tập ứng viên toàn catalog như nhau cho các phương pháp; không rò rỉ nhãn; chạy lại cho bảng xếp hạng giống hệt.
- Ánh xạ của nguồn pilot và của adapter thật phải khớp nhau.

Sẵn sàng cho bản cuối bị chặn bởi A1 chưa giải quyết, chưa xác thực đặc tả học phần hoặc thiếu nhãn. Một biểu đồ đẹp không thay thế được các điều kiện này.

## Phạm vi kết quả và mức trùng với danh sách đồng thuận (chạy lại 25/11/2026)

**Tham chiếu.** Với mỗi hồ sơ trong 50 hồ sơ giữ riêng ([RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx](RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx)), tham chiếu là phần giao theo đúng mã của hai danh sách ưu tiên của chuyên gia (EX-9 và EX-10) trong [RQ1_Golden_Set_50_Dong_Thuan.xlsx](RQ1_Golden_Set_50_Dong_Thuan.xlsx).
- Hai danh sách trùng hoàn toàn ở 23 hồ sơ và khác nhau ở 27.
- 12 hồ sơ có ghi phương án tương đương không được tính điểm cho các phương án đó.

**Chạy lại:** `node documents/research/tools/run_rq1_shortlist_agreement.mjs`. Script nạp engine của trang benchmark (`rq1BenchmarkEngine.ts`, `rq1Top5Reference.ts`), đọc cả hai workbook, rồi ghi:
- [report.json](results/rq1/20261125-rerun/report.json): Top 5 từng hồ sơ, số lần trùng và bootstrap so cặp.
- [run-manifest.json](results/rq1/20261125-rerun/run-manifest.json): SHA-256 của các workbook, fixture catalog và mã nguồn engine.

Bản tổng hợp của engine và phép tính lại của script khớp nhau.

| Phương pháp | Hồ sơ có ít nhất 1 lần trùng | Hit Rate@5 | Số trùng trung bình | Precision@5 theo danh sách | Recall theo danh sách |
|---|---:|---:|---:|---:|---:|
| G0: khớp đồ thị có cấu trúc | 48/50 | 96% | 2.30 | 0.460 | 0.836 |
| C0: TF–IDF theo nội dung | 41/50 | 82% | 1.28 | 0.256 | 0.548 |
| G0 − C0 (so cặp, CI bootstrap 95%, 10.000 lần) | +7 | +14 điểm % [+6, +24] | +1.02 [+0.72, +1.32] | — | +0.288 [+0.210, +0.369] |

- **Theo từng hồ sơ:** G0 trùng nhiều hơn ở 29 hồ sơ, bằng ở 21, ít hơn ở 0.
- **Theo cấp:**

  | Cấp | G0 Hit Rate@5 | C0 Hit Rate@5 |
  |---|---:|---:|
  | Junior | 17/17 | 14/17 |
  | Middle | 15/17 | 14/17 |
  | Senior | 16/16 | 13/16 |

- **Các trường hợp G0 trượt:** cả hai đều là hồ sơ Middle có 9 lỗ hổng (SYN-58C4FAE37081, SYN-58D3453003CF). Ở mỗi hồ sơ, cả 5 gợi ý của G0 đều là học phần đúng lỗ hổng, nhưng lựa chọn đồng thuận duy nhất nằm ngoài 5 vị trí. Có 24 hồ sơ có ít hơn 5 học phần đúng lỗ hổng, nên G0 điền các vị trí còn lại theo quy tắc phá hoà tất định.
- **Cách hiểu:** precision và recall ở đây chỉ tính theo danh sách đồng thuận. Chúng không phải Precision@5, Recall@5 hay nDCG@5 toàn catalog của protocol, vốn cần nhãn 0/1/2 đầy đủ (cổng mở A1).

**Giới hạn.** Các số liệu này vận hành hoá mức trùng với danh sách đồng thuận (`RESEARCH_MANUSCRIPT.md`, mục 4.1) và không ước lượng recall toàn catalog đối với các phương án chưa được chấm.
- Cùng một bộ định nghĩa vị trí vừa dựng các ràng buộc catalog mà G0 dùng để khớp, vừa tạo ra nhu cầu học mà chuyên gia nhìn thấy. Điều này có lợi cho G0.
- Mức phù hợp theo chuyên gia không phải hiệu quả học tập.
- Một vị trí duy nhất không đủ để suy rộng sang AI, IoT hay mọi nghề nghiệp.

Tài liệu tham khảo và định vị: [RELATED_WORK.md](RELATED_WORK.md).

## Cập nhật chuẩn bị catalog ngày 23/11/2026

Bản nháp Application Developer web full-stack đã kiểm tra cấu trúc nhưng chưa được chuyên gia duyệt và chưa khóa.
- Metadata học phần tách "khả dụng cho benchmark giả lập" khỏi trạng thái phát hành trong ứng dụng.
- Đã có 500 hồ sơ nháp, chưa có nhãn gold của người.
- Trường dùng cho CBF: title, description, learningOutcomes và knowledgeLevel, với quy tắc tiền xử lý hiện có. Loại mã, ràng buộc, metadata nguồn/duyệt và excludedScope khỏi đặc trưng CBF.
- Adapter Top 5 của G0 đã mô tả vẫn là đề xuất và cần đối chiếu với kết quả thật của engine.
- Không thêm mở rộng tiên quyết nào để làm phương pháp đồ thị trông mạnh hơn.

## Cập nhật chuẩn bị hồ sơ

[profiles-v0.1](data/rq1/profiles-v0.1/README.md) gồm 450 hồ sơ development và 50 hồ sơ giữ riêng, lấy mẫu với seed 20261123, cân bằng theo cấp vị trí và các tầng lỗ hổng/bằng chứng.
- Pilot10 chỉ lấy từ development.
- Người dùng đã cho phép tạo bản nháp trước khi chuyên gia khóa catalog; đầu vào được đánh phiên bản và cố định, chưa phải dữ liệu đã duyệt cuối.
- Các tập lỗ hổng cùng vị trí có Jaccard >=0.8 bị loại trên toàn bộ nhóm; điều này không đảm bảo độc lập về ngữ nghĩa.
- Cả 500 trường hợp có 1–9 nhu cầu học bằng học phần. Các trường hợp kiểm tra độ bền vững nằm ngoài nhóm truy vấn có đáp án này là việc cho sau.
- Hai mẫu phiếu chuyên gia trống liệt kê đủ 72 dòng ứng viên cho mỗi hồ sơ gold, không áp đặt độ phủ chấm cuối.
- Lúc đó chưa sinh bảng xếp hạng hay nhãn độ phù hợp nào.
- Tính tương đương đầy đủ với luồng tiếp nhận trong runtime vẫn chưa được xác minh.
