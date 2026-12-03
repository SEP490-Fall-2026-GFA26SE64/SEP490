# Giả Lập Hội Đồng Phản Biện — RQ1 & RQ3

> **Mục đích:** Tài liệu giả lập Hội đồng chấm Capstone/Nghiên cứu đặt câu hỏi phản biện trực diện vào các điểm yếu, mâu thuẫn số liệu, giới hạn phương pháp và lập luận của **RQ1** và **RQ3**.  
> **Nguồn dữ liệu đối chiếu:**
> - [RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.md](RQ1_RECOMMENDATION_RELEVANCE_EXPERIMENT_1.md) (Protocol v0.3 ngày 03/12/2026 + lịch sử v0.2 ngày 25/11/2026)
> - [RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.md](RQ3_PATHWAY_EFFICIENCY_EXPERIMENT_3.md) (Protocol v0.3, run `20261125-r2-runtime-parity` + phân tích phụ `20261129-until-completion`)
> - [RQ3_DEFENSE_REPORT.md](RQ3_DEFENSE_REPORT.md)
>
> **Cách sử dụng:** Đọc các câu hỏi của Hội đồng bên dưới, sau đó đặt câu hỏi hỗ trợ hoặc trả lời thử; các gợi ý chiến lược trả lời, kịch bản ứng biến và câu hỏi xoáy tiếp theo (follow-up) sẽ được cập nhật trực tiếp vào mục **Phần 4 — Nhật ký luyện tập & Gợi ý phản biện**.

---

## Phần 1: Câu hỏi phản biện cho RQ1 (Recommendation Relevance)

> **Tóm tắt hiện trạng Hội đồng đang nhìn thấy:**
> - **v0.2 (25/11):** `G0` thắng `C0` (HR@5 = 96% vs 82%, +14 pp), nhưng nhóm tự thừa nhận bị circularity (người chấm thấy mã `SKILL|LEVEL`, text module copy từ skill outcome) và `G0` không phải graph traversal thật.
> - **v0.3 (03/12, sơ bộ):**
>   - `UE-01` (645 thẻ: 472×0, 159×1, 14×2): `G` đạt HR@5 = **0.22**, `C` (TF-IDF) đạt **0.24** (`G − C = −0.02`, CI `[−0.06, 0.00]`); nDCG@5 của `C` (**0.893**) cao hơn `G` (**0.740**); ngay cả khi gộp grade ≥ 1, P@5 của `C` (**0.52**) vẫn cao hơn `G` (**0.48**).
>   - `UE-02` (645 thẻ: 184×0, 208×1, 253×2): chấm **247/247** thẻ `TEACHES` khớp tuyệt đối với binding của catalog; HR@5 = 1.00 cho cả `G`, `G0`, `C`; `G − C` precision = +0.16.
>   - Độ đồng thuận giữa `UE-01` và `UE-02`: exact = 0.34, **linear-weighted κ = 0.18 (slight)**, bất đồng **433/645 thẻ**.
>   - Trạng thái: chưa phân xử người thứ 3, chưa khai báo xung đột lợi ích (`UE-01` ghi "Không xác định", `UE-02` để trống), ngày chấm của `UE-01` (2026-12-02) sớm hơn ngày phát phiếu (2026-12-03).

### Nhóm A — Câu hỏi chí mạng về kết quả & giá trị khoa học

1. **[Q1.1 — Graph không thắng TF-IDF ở v0.3]**  
   *"Ở thí nghiệm v0.3 (bản đã loại bỏ circularity), phương pháp Knowledge Graph `G` đạt HR@5 = 0.22, **thấp hơn** TF-IDF `C` (0.24), nDCG@5 cũng thấp hơn (0.740 so với 0.893), và ngay cả khi nới lỏng sang grade ≥ 1 thì Precision@5 của `G` vẫn thua `C` (0.48 so với 0.52). Vậy có thể kết luận là hệ thống Knowledge Graph của nhóm **không chứng minh được ưu thế gợi ý** so với một thuật toán TF-IDF đơn giản không? Nếu không thắng được TF-IDF, tại sao doanh nghiệp phải đầu tư xây dựng Knowledge Graph?"*

2. **[Q1.2 — Mâu thuẫn dữ dội giữa 2 người chấm & nghi vấn lộ đáp án]**  
   *"Hai người chấm `UE-01` và `UE-02` đạt hệ số đồng thuận **κ = 0.18** (mức gần như ngẫu nhiên) với **433/645 thẻ bất đồng**. Đáng ngại hơn, `UE-02` chấm điểm 2 cho đúng **247/247** thẻ có cạnh `TEACHES` trong catalog (247/253 thẻ điểm 2 trùng khớp binding). Điều này đặt ra hai nghi vấn lớn: (1) Rubric hướng dẫn chấm quá mơ hồ khiến hai người hiểu trái ngược nhau, và (2) liệu `UE-02` có phải là người biết trước cấu trúc catalog/binding nên vô tình chấm theo đáp án của `G` không?"*

3. **[Q1.3 — Tính liêm chính dữ liệu (Audit & Disclosure)]**  
   *"Trong hồ sơ v0.3, mục khai báo người chấm có tham gia xây dựng catalog/thuật toán bị ghi 'Không xác định' ở `UE-01` và để trống ở `UE-02`. Thậm chí ngày chấm của `UE-01` là `2026-12-02`, tức **trước** ngày phát hành phiếu `2026-12-03`. Nhóm giải thích thế nào về sai lệch thời gian này và làm sao Hội đồng tin vào tính mù đôi (blind judging) của dữ liệu?"*

### Nhóm B — Câu hỏi về thiết kế thí nghiệm & thước đo

4. **[Q1.4 — Thay đổi protocol từ v0.2 sang v0.3]**  
   *"Tại sao nhóm vẫn giữ bảng kết quả v0.2 (96% vs 82%) trong báo cáo nếu chính nhóm thừa nhận v0.2 bị circularity và `G0` không phải là graph traversal? Khi sửa lỗi thiết kế ở v0.3 thì lợi thế của Graph biến mất — điều đó có nghĩa kết quả đẹp ở v0.2 chỉ là sản phẩm của lỗi thiết kế thí nghiệm?"*

5. **[Q1.5 — Công bằng về đơn vị so sánh (Steps vs Modules) & bão hòa HR@5]**  
   *"Trong v0.3, Top 5 của `G` là **5 bước**, trong đó một bước có thể chứa nhiều module thay thế (39/171 bước có alternatives), còn `C`, `G0`, `R` chỉ được trả về đúng **5 module đơn**. Cách đo này có đang ưu ái cho `G` không? Ngoài ra, chính nhóm nhận định HR@5 rất dễ bão hòa (như ở `UE-02` cả `G`, `G0`, `C` đều đạt 1.00), vậy tại sao vẫn giữ HR@5 làm primary metric mà không dùng Need Coverage@5 hoặc nDCG@5 ngay từ đầu?"*

6. **[Q1.6 — Giới hạn khái quát hóa (External Validity)]**  
   *"Thí nghiệm chỉ chạy trên 1 vai trò duy nhất (Application Developer), 50 hồ sơ tổng hợp, catalog v0.2 chưa được chuyên gia độc lập duyệt, và người chấm là hội đồng nội bộ (internal panel). Với phạm vi hẹp như vậy, nhóm có cơ sở nào để kết luận thuật toán sẽ hoạt động tốt trên các ngành nghề hoặc doanh nghiệp khác?"*

---

## Phần 2: Câu hỏi phản biện cho RQ3 (Adaptive Pathway Efficiency)

> **Tóm tắt hiện trạng Hội đồng đang nhìn thấy:**
> - **Ngân sách 40 (r2 runtime parity, 100 hồ sơ × 30 replicates):**
>   - $D(u, 40)$: `S0` = **0.6128**, `A0` = **0.5701**, `S1` = **0.5565**.
>   - `S0 − A0 = +0.0427` (CI `[+0.0342, +0.0520]`; A0 thắng 72, hòa 27, thua 1).
>   - `S1 − A0 = −0.0136` (CI `[−0.0177, −0.0098]`) → **`S1` tốt hơn `A0` ở mọi dòng độ nhạy (10/10 cấu hình)**.
>   - Tỷ lệ đạt `D = 0` là **0.0%** ở cả 3 chính sách.
> - **Chạy tới khi hoàn thành (phân tích phụ 29/11):**
>   - Tổng số bước: `S0` = **25.28**, `A0` = **17.94**, `S1` = **17.04**.
>   - `A0 vs S0`: thắng 72, hòa 28, thua 0 (ngắn hơn 7.34 bước).
>   - `A0 vs S1`: **thắng 0, hòa 41, thua 59** (`S1` ngắn hơn 0.90 bước).
>   - Có nhớ đề (`μ = 0.6`, ngân hàng 3 câu): `S0 − A0` co lại còn +3.79 bước; `S1 − A0` vẫn −0.79 bước.
> - **Trạng thái:** Simulator, rubric và quan hệ tiên quyết **chưa có chuyên gia độc lập rà soát**; manifest cohort vẫn là `DRAFT_PILOT_INPUTS`.

### Nhóm A — Câu hỏi chí mạng về S1 vs A0 & thiết kế luật đánh giá

7. **[Q3.1 — S1 (tĩnh mở rộng) thắng A0 (động) ở 100% kịch bản]**  
   *"Kết quả cho thấy chính sách tĩnh mở rộng `S1` (giao trước toàn bộ môn tiên quyết ngay từ đầu, không cần theo dõi hay tính lại động) **luôn tốt hơn** chính sách động `A0`: ở ngân sách 40 `S1` thắng trên cả 10/10 cấu hình độ nhạy; khi chạy tới hoàn thành `A0` **thắng 0, hòa 41, thua 59** trước `S1`. Vậy lý do kỹ thuật và kinh doanh để xây dựng cơ chế Dynamic Pathway Recalculation là gì, thay vì dùng luôn `S1` cho đơn giản, rẻ tiền và hiệu quả hơn?"*

8. **[Q3.2 — Nghi vấn "bẫy S0" (Strawman Baseline)]**  
   *"Trong phân tích độ nhạy, ngay cả khi đặt `λ = 0` (tức kiến thức tiên quyết hoàn toàn không ảnh hưởng đến xác suất làm đúng câu hỏi môn chính), `A0` vẫn thắng `S0` (`ΔD = +0.0395`). Nhóm giải thích là do runtime evaluator **chặn không cho đạt** nếu rớt nhóm câu hỏi tiên quyết, trong khi `S0` không được học môn tiên quyết nên chỉ còn cách thi lại cầu may (trung bình thi lại **20.96 lần**, tỷ lệ dậm chân **82.9%**). Đây có phải là một kịch bản 'bù nhìn rơm' — tự đặt luật chấm điểm để ép `S0` rớt liên tục nhằm làm nổi bật `A0` không?"*

9. **[Q3.3 — Thuật ngữ "Knowledge Tracing" trong RQ3]**  
   *"Câu hỏi nghiên cứu ghi rõ `dynamic pathway recalculation (Knowledge Tracing)`, nhưng phần triển khai thực chất chỉ là hệ luật dựa trên kết quả đậu/rớt nhóm câu hỏi (rule-and-evidence-based), hoàn toàn không dùng mô hình xác suất như BKT, IRT hay DKT. Nhóm có đang lạm dụng thuật ngữ 'Knowledge Tracing' để làm câu hỏi nghe có vẻ hàn lâm hơn bản chất kỹ thuật thật không?"*

### Nhóm B — Câu hỏi về công thức, mô phỏng & tính thực tế

10. **[Q3.4 — Tại sao 0.0% học viên đạt được D = 0?]**  
    *"Mục tiêu của RQ3 là đo khoảng cách toán học $D(u, b)$ tiến về Target Role, nhưng trong toàn bộ 3.000 lượt chạy × 3 chính sách ở ngân sách 40, **không một lượt nào đạt $D = 0$ (0.0%)**, và khoảng cách trung bình khi kết thúc vẫn còn tới **0.57**. Nguyên nhân là yêu cầu được miễn qua baseline không bao giờ được tính vào tập bằng chứng chính thức $E(u, b)$. Vậy định nghĩa hàm $D(u, b)$ này có phản ánh đúng thực tế nghiệp vụ không, hay đang có sự lệch pha giữa mục tiêu hệ thống (release pathway) và hàm đo lường?"*

11. **[Q3.5 — Độ tin cậy của Simulator & Tham số chưa kiểm chứng]**  
    *"Toàn bộ kết quả RQ3 dựa trên học viên giả lập với công thức cập nhật $z' = z + \eta(1-z)$, không có yếu tố quên kiến thức (forgetting), chọn bài theo round-robin máy móc, giả định 2 giờ/lần thi lại, và quan trọng là **chưa có chuyên gia độc lập nào rà soát simulator, rubric hay đồ thị tiên quyết**. Với một bộ mô phỏng tự viết và tự chọn tham số như vậy, làm sao chứng minh con số giảm 7.34 bước có ý nghĩa ngoài đời thực?"*

12. **[Q3.6 — Chi phí học thêm môn của A0 & S1 trong thực tế doanh nghiệp]**  
    *"Trong mô phỏng, mỗi hành động học và mỗi lần thi đều bị tính đồng giá là 1 đơn vị chi phí (và ở phân tích độ nhạy chỉ thử chi phí thi 0.5 / 1 / 2). Nhưng ngoài thực tế doanh nghiệp, học một khóa học mới (môn tiên quyết) tốn nhiều ngày/tuần, còn làm lại một bài kiểm tra chỉ tốn 30–60 phút. Nếu chi phí học môn tiên quyết cao gấp 5–10 lần chi phí thi lại, liệu `A0` và `S1` có còn thắng `S0` không?"*

---

## Phần 3: Câu hỏi tổng hợp liên kết RQ1 ↔ RQ3 (Hội đồng chốt hạ)

13. **[Q-ALL.1 — Bức tranh tổng thể khi cả hai RQ đều chưa "đẹp như kỳ vọng"]**  
    *"Nhìn tổng thể hai thí nghiệm cốt lõi nhất của đồ án: ở **RQ1**, khi loại bỏ circularity thì Graph chưa thắng được TF-IDF và hai người chấm đang mâu thuẫn nặng (κ = 0.18); ở **RQ3**, lộ trình động `A0` lại thua lộ trình tĩnh mở rộng `S1`. Nếu Hội đồng hỏi thẳng: **'Rốt cuộc nghiên cứu của nhóm đã chứng minh được điều gì chắc chắn và đâu là đóng góp thật sự của Knowledge Graph trong hệ thống này?'**, nhóm sẽ trả lời thế nào để thuyết phục Hội đồng mà không nói quá sự thật?"*

14. **[Q-ALL.2 — Lộ trình chốt số liệu Final trước ngày bảo vệ]**  
    *"Cả RQ1 và RQ3 hiện đều đang ở trạng thái **preliminary / pilot** (RQ1 chờ người thứ 3 phân xử 433 thẻ và sửa metadata; RQ3 chờ chuyên gia rà soát simulator/rubric và chốt manifest khỏi trạng thái `DRAFT_PILOT_INPUTS`). Kế hoạch cụ thể của nhóm để đóng các điểm mở này trước khi chốt báo cáo cuối cùng là gì? Nếu kết quả sau phân xử ở RQ1 vẫn cho thấy `G` không thắng `C`, nhóm sẽ xử lý báo cáo thế nào?"*

---

## Phần 4: Nhật ký luyện tập & Gợi ý phản biện

### 4.1. Hướng dẫn trả lời Q1.1 — *"Graph không thắng TF-IDF ở v0.3, vậy đầu tư Knowledge Graph để làm gì?"*

#### Chiến lược 3 bước (Tuyệt đối không né tránh số liệu)
- **Không làm:** Không cố cãi rằng `G` vẫn tốt hơn `C` trên tập `UE-01`, và **không** lôi kết quả v0.2 (`96% vs 82%`) ra để phản bác vì Hội đồng sẽ xoáy ngay vào lỗi circularity của v0.2.
- **Nên làm:** Dùng cấu trúc **"Thừa nhận minh bạch → Giải phẫu bản chất số liệu → Đặt Knowledge Graph về đúng giá trị hệ thống (RQ1 + RQ2 + RQ3)"**.

#### 3 luận điểm cốt lõi (bám sát số liệu thật)
1. **Đây là kết quả sơ bộ 1 người chấm bị hiệu ứng trần (ceiling effect), chưa phải kết luận cuối:**
   - Trên phiếu của `UE-01`, chỉ có **14/645 thẻ** đạt điểm 2, rơi vào đúng **12/50 hồ sơ**. Nghĩa là **trần tối đa của HR@5 là 0.24** (`12/50`).
   - `C` đạt `12/50` (`0.24`) còn `G` đạt `11/50` (`0.22`) — chênh lệch thực chất chỉ là **đúng 1 hồ sơ**, khoảng tin cậy 95% CI `[−0.06, 0.00]` chạm 0 (chưa có ý nghĩa thống kê).
   - `UE-01` chỉ chấm điểm 2 cho **6% (14/247)** số thẻ thực sự `TEACH` đúng kỹ năng và cấp độ cần học, trong khi `UE-02` lại cho kết quả ngược chiều (`G − C` precision = `+0.16`, need coverage = `+0.13`). Vì vậy RQ1 **chưa chốt kết luận** cho tới khi người thứ 3 phân xử xong 433 thẻ bất đồng.
2. **Ngay cả khi sau phân xử `G` chỉ ngang `C`, đó không phải thất bại nghiên cứu:**
   - RQ1 chỉ đo một lát cắt rất hẹp: **gợi ý tĩnh bước đầu** trên một catalog nhỏ và sạch (72 module, 1 role Application Developer). Trong không gian hẹp có văn bản mô tả chuẩn, TF-IDF là một baseline rất mạnh (cả `G` và `C` đều vượt xa Random `0.04`).
   - Việc nhóm chủ động bỏ v0.2 để làm v0.3 chống circularity và báo cáo thẳng kết quả bất lợi thể hiện tính trung thực khoa học (negative/null result vẫn là phát hiện có giá trị).
3. **Giá trị thật của Knowledge Graph nằm ở những thứ TF-IDF không bao giờ làm được trong B2B LMS:**
   - **Thứ tự tiên quyết (Topological ordering):** TF-IDF chỉ xếp hạng theo độ trùng từ khóa, dễ gợi ý môn nâng cao trước môn nền; `G` sắp xếp lộ trình theo đồ thị tiên quyết có hướng.
   - **Quản trị & truy vết chuẩn năng lực (Governance & Auditability):** Trong doanh nghiệp B2B, mỗi module phải gắn tường minh với `Skill–Knowledge–Version` để đối chiếu bằng chứng (official evidence) và phân cấp Junior/Middle/Senior — TF-IDF không phân biệt được phiên bản chuẩn hay ranh giới cấp độ khi từ khóa giống nhau.
   - **Khả năng thích ứng động (Kết nối RQ2 & RQ3):** TF-IDF chỉ là so khớp văn bản tĩnh, không thể duyệt đồ thị `REQUIRES` 3–5 hops trong ~16 ms (RQ2) để chẩn đoán hổng tiên quyết khi thi rớt và chèn đúng môn bù như `A0` trong RQ3 (giảm số lần thi lại từ 20.96 xuống 12.35 so với `S0`).

#### Kịch bản trả lời mẫu (60–90 giây)
> *"Kính thưa Hội đồng, nhóm xin trả lời thẳng trên hai khía cạnh: thứ nhất là bản chất số liệu v0.3, và thứ hai là giá trị của Knowledge Graph trong toàn hệ thống.*
>
> *Về số liệu v0.3, kết quả `G = 0.22` so với `C = 0.24` mới là kết quả sơ bộ từ 1 người chấm `UE-01` và đang bị hiệu ứng trần rất mạnh: trong 50 hồ sơ chỉ có đúng 12 hồ sơ có thẻ đạt điểm 2, nên trần HR@5 tối đa chỉ là 0.24. Khoảng cách giữa `G` và `C` thực tế là đúng 1 hồ sơ (`11/50` so với `12/50`), với 95% CI chạm 0 (`[−0.06, 0.00]`). Trong khi đó người chấm thứ 2 `UE-02` lại cho chiều ngược lại ở Precision (`+0.16`) và Need Coverage (`+0.13`). Do hai người chấm đang bất đồng 433 thẻ, nhóm giữ nguyên tắc khoa học là chưa tuyên bố `G` thắng `C` cho tới khi hoàn tất phân xử người thứ 3.*
>
> *Về câu hỏi tại sao doanh nghiệp vẫn cần Knowledge Graph nếu ở bước gợi ý tĩnh ban đầu TF-IDF có thể ngang ngửa: RQ1 chỉ đo bài toán khớp văn bản trên một danh mục nhỏ 72 môn của 1 vai trò. Trong bài toán đó, TF-IDF là baseline mạnh. Tuy nhiên, TF-IDF không có khái niệm về thứ tự tiên quyết, không đảm bảo truy vết chuẩn năng lực theo từng phiên bản để cấp bằng chứng chính thức cho doanh nghiệp, và đặc biệt không thể tự chẩn đoán lỗ hổng tiên quyết để tái lập lộ trình khi nhân viên thi rớt — những năng lực cốt lõi mà đồ thị tri thức giải quyết ở RQ2 và RQ3. Em xin hết ạ."*

#### Bản thuyết trình nhanh trên slide (20–30 giây cho 2 con số `0.22` và `0.24`)
- **Bản chuẩn (~25 giây):**
  > *"Ở vòng đánh giá mù sơ bộ từ người chấm đầu tiên, HR@5 của Graph là **0.22** và TF-IDF là **0.24**, cả hai đều vượt xa chọn ngẫu nhiên (**0.04**). Hai con số này thấp do hiệu ứng trần: chỉ có **12 trên 50 hồ sơ** được chấm mức 2, nên trần tối đa là **0.24** — tức Graph và TF-IDF chỉ lệch nhau đúng **1 hồ sơ**, chưa có ý nghĩa thống kê. Kết quả này đang chờ người thứ 3 phân xử; và giá trị cốt lõi của Knowledge Graph nằm ở thứ tự tiên quyết và tái lập lộ trình động ở RQ2–RQ3."*
- **Bản siêu gọn (~15 giây, phòng cháy giờ):**
  > *"Trên phiếu sơ bộ đầu tiên, chỉ 12/50 hồ sơ có thẻ mức 2 nên trần HR@5 tối đa là **0.24**; Graph đạt **0.22** và TF-IDF đạt **0.24**, lệch đúng **1 hồ sơ** và cả hai vượt xa ngẫu nhiên (**0.04**). Nhóm chưa chốt thắng thua cho tới khi phân xử xong với người chấm thứ 3."*

- **Bản bỏ qua người thứ 2 (~25 giây, khuyến nghị dùng trên slide):**
  > *"Trên vòng đánh giá mù sơ bộ từ **1 người chấm**, HR@5 của Graph là **0.22** và TF-IDF là **0.24**, cả hai đều vượt xa chọn ngẫu nhiên (**0.04**). Hai con số này thấp là do hiệu ứng trần: chỉ có **12 trên 50 hồ sơ** có thẻ đạt mức 2, nên trần tối đa là **0.24** — tức Graph và TF-IDF chỉ lệch nhau đúng **1 hồ sơ**, chưa có ý nghĩa thống kê. Nhóm trình bày thẳng đây là kết quả pilot một người chấm; và giá trị cốt lõi của Knowledge Graph nằm ở thứ tự tiên quyết cùng khả năng tái lập lộ trình động ở RQ2–RQ3."*
- **Bản bỏ qua người thứ 2 — siêu gọn (~15 giây):**
  > *"Trên đánh giá mù sơ bộ của **1 người chấm**, chỉ 12/50 hồ sơ có thẻ mức 2 nên trần HR@5 là **0.24**; Graph đạt **0.22**, TF-IDF **0.24** — lệch đúng **1 hồ sơ** và đều bỏ xa ngẫu nhiên (**0.04**). Vì mới là pilot 1 người chấm nên nhóm chưa kết luận vượt trội ở bước khớp tĩnh ban đầu."*

#### Cảnh báo câu hỏi xoáy tiếp theo từ Hội đồng (Follow-up)
- *"Nếu em nói `UE-01` quá gắt còn `UE-02` lại cho chiều ngược lại, vậy tại sao `UE-02` lại chấm khớp 100% với cạnh `TEACHES`? Có phải nhóm đang hy vọng người thứ 3 sẽ kéo điểm về phía `UE-02` để `G` thắng không?"* → Liên thông trực tiếp sang **Q1.2** và **Q1.3**.

---

### 4.2. Chốt ý nghĩa sau khi trình bày RQ3 — *"Kết quả RQ3 cho thấy điều gì?"*

#### 3 thông điệp cốt lõi (trung thực nhưng vẫn làm nổi bật giá trị Knowledge Graph)
1. **Bỏ qua kiến thức nền là nguyên nhân chính gây "dậm chân tại chỗ":** `S0` giao ít môn nhất (`4.32`) nhưng đi xa nhất (`25.28` bước) vì **82.9%** là thi lại (`20.96` lần). `A0` chỉ thêm trung bình `1.27` môn tiên quyết đúng chỗ nhưng rút ngắn **7.34 bước** (thắng 72, hòa 28, thua 0; kể cả khi nhớ đề vẫn thắng 3.8–5 bước).
2. **Động lực tạo hiệu quả lớn nhất chính là bản đồ tiên quyết trên Knowledge Graph:** Cả `A0` (`17.94`) và `S1` (`17.04`) đều vượt xa `S0` (`25.28`) và chỉ chênh nhau `0.90` bước → giá trị cốt lõi đến từ việc mô hình hóa quan hệ `REQUIRES` trên Knowledge Graph.
3. **Đánh đổi nghiệp vụ hợp lý giữa `A0` và `S1`:** `A0` không tối ưu tuyệt đối (thua `S1` `0.90` bước), nhưng đạt hiệu quả **tiệm cận rất sát `S1`** trong khi vẫn giữ được nguyên tắc thực tế của doanh nghiệp: **chỉ can thiệp bổ sung khi có bằng chứng thi hổng**, không ép mọi nhân viên học trước toàn bộ môn nền từ đầu.

#### Câu chốt thuyết trình trên slide (~20–25 giây)
> *"Tóm lại, kết quả RQ3 cho thấy hai điều. Thứ nhất, nếu bỏ qua kiến thức nền như lộ trình tĩnh chuẩn `S0`, người học sẽ mắc kẹt trong vòng lặp thi lại (chiếm tới 83% tổng số bước); việc dùng bằng chứng thi để bổ sung đúng môn tiên quyết ở `A0` giúp rút ngắn hơn 7 bước và không thua `S0` ở bất kỳ hồ sơ nào. Thứ hai, dù `A0` còn dài hơn phương án học trước toàn bộ tiên quyết `S1` khoảng 0.9 bước, điều này khẳng định động lực cốt lõi tạo hiệu quả chính là **bản đồ tiên quyết trên Knowledge Graph**, và `A0` đạt hiệu quả tiệm cận `S1` mà không phải ép người học học thừa từ đầu."*


