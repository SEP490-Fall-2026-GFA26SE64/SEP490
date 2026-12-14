# Luyện phản biện paper v0.3 (SEP490)

Mỗi câu hỏi gồm ba phần:
- **Trả lời:** ý chính cần nói, ngắn gọn.
- **Số liệu:** con số nên nhớ.
- **Chỗ trong paper:** mục hoặc bảng để chỉ cho hội đồng.

Câu có dấu ⚠️ là câu khó, hay bị hỏi xoáy. Với những câu này, nên thừa nhận giới hạn trước rồi mới nói phần đã làm để giảm nhẹ.

Gợi ý chung khi trả lời: thừa nhận giới hạn một cách thẳng thắn. Paper đã tự ghi giới hạn ở mục 7. Chỉ vào đó cho thấy nhóm biết rõ phạm vi bằng chứng của mình, và thường thuyết phục hơn là cố bảo vệ.

---

## A. Tổng quan

**A1. Paper đóng góp gì?**
- Trả lời: paper đánh giá một hệ thống đã được cài đặt thật, qua ba câu hỏi nghiên cứu: độ phù hợp của gợi ý, độ trễ truy vấn đồ thị, và hiệu quả của lộ trình thích ứng. Ở RQ3, bộ mô phỏng gọi đúng code production chứ không viết lại logic.
- Phát hiện chính: lợi ích đến từ việc dùng cấu trúc tiên quyết trong đồ thị, chứ không đến từ việc điều chỉnh lộ trình sau mỗi bài thi.
- Chỗ trong paper: mục 1 (phần Contributions), mục 8.

**A2. Vì sao dùng dữ liệu tổng hợp?**
- Trả lời: nhóm không có dữ liệu nhân viên thật, và dùng dữ liệu tổng hợp thì tránh được vấn đề quyền riêng tư. Đổi lại, kết quả không suy rộng ra người thật được. Paper ghi điều này ở phần External validity.
- Chỗ trong paper: mục 4.1, mục 7, phần Ethics.

**A3. ⚠️ RQ3 đã đăng ký có ghi "Knowledge Tracing", nhưng hệ thống không làm BKT. Vậy có lệch đề không?**
- Trả lời: nhóm giữ nguyên câu hỏi đã đăng ký nhưng nói rõ cơ chế thật là tính lại lộ trình theo luật dựa trên bằng chứng (evidence-driven recalculation), không ước lượng mức thành thạo ẩn. Bảng 1 liệt kê từng thuật ngữ được đo bằng gì và kết quả không chứng minh được điều gì.
- Chỗ trong paper: mục 1 (đoạn sau ba RQ), Bảng 1.

---

## B. RQ1: Độ phù hợp của gợi ý

**B1. Kết quả RQ1 là gì?**
- Số liệu:
  - Hit Rate@5 của G0 là 0.96 (48/50), của C0 là 0.82 (41/50). Chênh lệch ghép cặp +0.14, khoảng tin cậy 95% [+0.06, +0.24].
  - Số module trùng trung bình: 2.30 so với 1.28.
  - G0 trùng nhiều hơn C0 ở 29 hồ sơ, bằng nhau ở 21, chưa lần nào ít hơn.
  - McNemar p = 0.016.
- Chỗ trong paper: Bảng 4, Bảng 9.

**B2. G0 và C0 hoạt động thế nào?**
- Trả lời:
  - G0 cho điểm 1 nếu module dạy đúng một nhu cầu (skill, level, version), ngược lại cho 0. Các module cùng điểm được xếp bằng hash có seed.
  - C0 tính độ tương đồng cosine TF-IDF giữa văn bản nhu cầu và văn bản module.
- Chỗ trong paper: mục 4.2, Thuật toán 1.

**B3. ⚠️ Danh sách tham chiếu do ai làm? Họ có phải chuyên gia không?**
- Trả lời: không phải chuyên gia. Đó là hai sinh viên CNTT năm cuối (EX-9, EX-10), quen nhóm tác giả nhưng không tham gia xây hệ thống hay catalog. Paper gọi đây là "kiểm định nội bộ do nhóm tổ chức" và không coi danh sách của họ là đánh giá chuyên gia.
- Số liệu:
  - Tham chiếu là phần giao của hai danh sách.
  - Hai danh sách trùng hoàn toàn ở 23/50 hồ sơ.
  - Jaccard trung bình 0.76 (trung vị 0.80), overlap@5 là 0.80.
- Chỗ trong paper: mục 4.2 (Reference, Reference reliability), mục 7 (Internal validity).

**B4. ⚠️ Người chấm nhìn thấy nhu cầu học do chính hệ thống tính ra. Vậy G0 thắng có phải là hiển nhiên không?**
- Trả lời: đúng là có tính vòng (circularity), và paper tự nêu ra. Để bù lại, nhóm thêm phép đánh giá theo ràng buộc, không cần người chấm: mỗi ô trong top 5 được phân loại thẳng từ dữ liệu hồ sơ. Kết quả cho thấy cách baseline văn bản sai: 133/145 ô vi phạm của C0 là đúng kỹ năng nhưng sai cấp độ. Nhóm cũng đã chuẩn bị quy trình gán nhãn mù nhưng chưa thực hiện được vì không có chuyên gia.
- Số liệu: need coverage 0.959 so với 0.652; tỷ lệ vi phạm 0.264 so với 0.580.
- Chỗ trong paper: mục 4.2 (Circularity, Constraint-based evaluation, Blind relabeling), Bảng 4b.

**B5. ⚠️ G0 thỏa ràng buộc "theo định nghĩa", vậy đánh giá ràng buộc chứng minh được gì?**
- Trả lời: phép đánh giá này không chứng minh G0 tốt. Nó đo baseline văn bản phá ràng buộc thường xuyên đến đâu và phá theo kiểu nào. Lý do C0 sai: các module F, I, A của cùng một kỹ năng dùng gần như cùng từ vựng, nên tìm kiếm theo văn bản không phân biệt được cấp độ.
- Chỗ trong paper: mục 6.1, mục 7 (Construct validity).

**B6. Tại sao không báo cáo nDCG hay recall trên toàn catalog?**
- Trả lời: các module nằm ngoài danh sách tham chiếu chưa được ai đánh giá. Coi chúng là "không liên quan" sẽ làm lệch kết quả (xem [6]). nDCG cần nhãn phân mức 0/1/2, là phần đã chuẩn bị để làm sau.
- Chỗ trong paper: mục 4.2 (Metrics), mục 2 (Evaluation methodology).

**B7. Hai lần G0 trượt là trường hợp nào?**
- Trả lời: cả hai là hồ sơ Middle có 9 yêu cầu chưa đạt. Cả 5 gợi ý của G0 đều nhắm đúng lỗ hổng thật, nhưng module duy nhất người chấm chọn lại nằm ngoài 5 ô. Như vậy bài toán còn mở là ưu tiên giữa các lỗ hổng, không phải tìm module.
- Chỗ trong paper: mục 5.1, mục 6.1.

**B8. Vì sao Precision@5 của G0 chỉ 0.46?**
- Trả lời: 24 hồ sơ có ít hơn 5 module khớp chính xác. Các ô còn lại được điền bằng module không khớp theo thứ tự hash, và những ô này vẫn bị tính là không trùng.
- Chỗ trong paper: mục 5.1, Thuật toán 1.

**B9. Sao không so với baseline embedding hay LLM?**
- Trả lời: nằm ngoài phạm vi, và Bảng 1 đã ghi rõ. Nhóm có thêm BM25 làm baseline văn bản thứ hai; BM25 không khác C0 (p Holm = 1.0).
- Chỗ trong paper: Bảng 1, Bảng 4b.

**B10. 50 hồ sơ có quá ít không?**
- Trả lời: với 50 hồ sơ, một hồ sơ làm Hit Rate đổi 2 điểm phần trăm. Vì vậy nhóm báo cáo khoảng tin cậy bootstrap ghép cặp, và khoảng [+0.06, +0.24] không chứa 0.
- Chỗ trong paper: mục 7 (Conclusion validity).

---

## C. RQ2: Độ trễ truy vấn

**C1. Kết quả RQ2 là gì?**
- Số liệu (đo ngày 9/12, 1.000 truy vấn 3–5 bước cho mỗi engine ở mỗi quy mô):
  - Neo4j: mean / P50 / P95 là 4.74 / 4.65 / 6.42 ms ở quy mô 1k, và 6.10 / 6.14 / 9.32 ms ở 10k.
  - PostgreSQL: mean 20.18 ms ở 1k và 42.13 ms ở 10k; P95 ở 10k là 71.67 ms.
  - Neo4j nhanh hơn 4.26 lần ở 1k và 6.91 lần ở 10k.
- Chỗ trong paper: Bảng 5, Hình 4.

**C2. ⚠️ Tại sao 10k có tới 511.000 quan hệ, gấp 84 lần trong khi số nút chỉ gấp 10?**
- Trả lời: bộ sinh dữ liệu (`Rq2BenchmarkSeedBootstrap`) giữ mật độ liên kết chéo không đổi ở 1% (`crossBranching` = số nút / 100), nên số cạnh tăng gần theo bình phương số nút.
  - 1k: 100 chuỗi × 61 cạnh = 6.100.
  - 10k: 1.000 chuỗi × 511 cạnh = 511.000.
- Đây là thiết kế cố ý để thử tải nặng. Nhược điểm: không tách riêng được ảnh hưởng của số nút và số cạnh.
- Chỗ trong paper: mục 4.3 (đoạn ngay sau hai quy mô).

**C3. ⚠️ Vì sao RQ2 không có kiểm định thống kê?**
- Trả lời: câu hỏi đăng ký là "độ trễ bao nhiêu", nên báo cáo mô tả là đủ. Đợt chạy 9/12 chỉ lưu số tóm tắt và 30 lần đo đầu, nên không làm được kiểm định ghép cặp. Ngoài ra, P50 của PostgreSQL đã lớn hơn P95 của Neo4j ở cả hai quy mô.
- Chỗ trong paper: mục 4.5, mục 5.4 (đoạn cuối), mục 7.

**C4. ⚠️ So sánh có công bằng với PostgreSQL không? PostgreSQL đã được tối ưu chưa?**
- Trả lời:
  - Cả hai engine chạy cùng bộ cặp nút, cùng kiểm tra độ dài đường đi trước khi đo, cùng 50 lần khởi động.
  - PostgreSQL dùng bảng kề có index và truy vấn `WITH RECURSIVE`.
  - Nhóm không tinh chỉnh sâu (tham số bộ nhớ, extension đồ thị). Đây là giới hạn nên thừa nhận.
  - Chỉ đo độ trễ phía driver, chạy tuần tự, không có tải đồng thời.
  - Mỗi quy mô chỉ chạy một lần trên một máy Windows, nên chưa đo được độ dao động giữa các lần chạy.
- Chỗ trong paper: mục 4.3, mục 7 (Internal validity).

**C5. ⚠️ Paper nói Neo4j nhanh nhờ "index-free adjacency". Nhóm có đo được điều này không?**
- Trả lời: không đo trực tiếp. Đây là cách giải thích theo kiến trúc đã biết của Neo4j, không phải kết quả thí nghiệm. Nếu bị hỏi thì nói rõ như vậy.
- Chỗ trong paper: mục 5.2, mục 6.2.

---

**C6. ⚠️ Repo còn kết quả đo Neo4j tháng 11 (chỉ MicroSkill). Sao paper không dùng?**
- Trả lời: các đợt đó chỉ đo Neo4j trên đồ thị một tầng, không có PostgreSQL, và chạy trên máy khác. Chúng không trả lời câu hỏi so sánh hai engine trên ontology 8 tầng, nên paper chỉ báo cáo đợt 9/12. Dữ liệu cũ vẫn được lưu trong `evidence-rq2/`.
- Chỗ trong paper: mục 4.3. Dữ liệu nằm trong `evidence-rq2/README.md`.

---

## D. RQ3: Lộ trình thích ứng

**D1. S0, A0 và S1 khác nhau thế nào?**
- Trả lời:
  - S0 giữ lộ trình cố định theo bài đánh giá đầu vào.
  - A0 bổ sung bước học tiên quyết khi nhóm câu hỏi tiên quyết bị trượt (Thuật toán 2).
  - S1 đưa toàn bộ tiên quyết chưa đạt lên đầu lộ trình rồi giữ cố định.
  - Cả ba dùng chung transition production và chung luật chọn bước (round-robin).
- Chỗ trong paper: mục 4.4.

**D2. Bộ mô phỏng người học hoạt động thế nào? Tham số lấy từ đâu?**
- Trả lời:
  - Mỗi lần học, kiến thức ẩn tăng: z' = z + η(1 − z).
  - Xác suất trả lời đúng tính theo guess g, slip s và mức phụ thuộc vào tiên quyết λ.
  - Tham số (η = 0.2, g = 0.2, s = 0.1, λ = 0.5) là giả định, không hiệu chỉnh từ dữ liệu thật. Nhóm bù lại bằng 10 thiết lập độ nhạy và một nhóm đối chứng có kiến thức ban đầu bằng nhau.
- Chỗ trong paper: mục 4.4, Bảng 8, mục 7.

**D3. D(u, b) là gì? Vì sao không lần chạy nào đạt D = 0?**
- Trả lời: D(u, b) là tỷ lệ yêu cầu của vai trò mục tiêu chưa có bằng chứng chính thức. Những yêu cầu được miễn ở bài đầu vào không bao giờ có bằng chứng chính thức, nên D luôn lớn hơn hoặc bằng |X|/|T|.
- Chỗ trong paper: mục 3.1 (Target distance).

**D4. Kết quả RQ3 là gì?**
- Số liệu:
  - Ở ngân sách 40: D của S0 / A0 / S1 là 0.613 / 0.570 / 0.557. ΔD (S0 − A0) = +0.043, khoảng tin cậy [0.034, 0.052].
  - Chạy tới khi hoàn thành: chi phí 50.6 / 35.9 / 34.1 đơn vị, tức A0 rẻ hơn S0 29%.
- Chỗ trong paper: Bảng 6a, 6, 7b.

**D5. ⚠️ ΔD = 0.043 rất nhỏ. Có ý nghĩa thực tế không?**
- Trả lời: quy ra là khoảng 1.25 yêu cầu được chứng nhận thêm cho mỗi người (1.67 yêu cầu với nhóm còn thiếu tiên quyết), trên trung bình 34.5 yêu cầu. Khi chạy tới khi hoàn thành, A0 tiết kiệm 29% chi phí, chủ yếu nhờ giảm thi lại (21.0 xuống 12.4 lần).
- Chỗ trong paper: mục 5.3, mục 6.3.

**D6. ⚠️ Góc nhìn "chạy tới khi hoàn thành" được thêm sau khi có kết quả. Đó có phải là p-hacking không?**
- Trả lời:
  - Paper ghi rõ góc nhìn này được thêm sau (ngày 13/12) và lý do: ở ngân sách 40, khoảng một nửa số lần chạy chưa xong, nên chi phí bị cắt cụt.
  - D(u, 40) vẫn là kết quả chính đã khai báo trước, và bản thân nó đã có ý nghĩa thống kê.
  - Hai kiểm định thêm sau được đưa vào hiệu chỉnh Holm cùng với bốn kiểm định chính.
- Chỗ trong paper: mục 4.4 (Outcomes), mục 4.5, dấu † ở Bảng 9.

**D7. ⚠️ S1 thắng A0. Vậy tính năng thích ứng của hệ thống có vô dụng không?**
- Trả lời: không hẳn.
  - Lợi ích chính đến từ cấu trúc tiên quyết mà A0 và S1 cùng dùng, còn S0 thì bỏ qua.
  - A0 vẫn cần cho những lỗ hổng mà bài đầu vào không thấy được, ví dụ tiên quyết đã đạt nhưng sau đó bị quên. Bộ mô phỏng chưa mô hình hóa trường hợp này.
  - Đề xuất là cách lai: đưa các tiên quyết đã biết là thiếu lên đầu, còn A0 xử lý những gì chỉ bài thi mới phát hiện.
- Chỗ trong paper: mục 6.3, mục 8.

**D8. Vì sao S1 vẫn thắng ngay cả khi người học đã biết hết tiên quyết (Bảng 8b)?**
- Trả lời: theo luật chấm của production, nếu nhóm câu hỏi tiên quyết trượt mà tiên quyết chưa có bằng chứng chính thức, thì kỹ năng chính bị chặn. S1 thi lấy bằng chứng tiên quyết sớm, việc này rẻ khi đã biết, và sau đó các lần trượt ngẫu nhiên không chặn được nữa. A0 không bao giờ thi riêng tiên quyết đã biết, nên vẫn phải bổ sung trung bình 0.87 tiên quyết mỗi lần chạy ở ρ = 1.
- Chỗ trong paper: Bảng 8b, mục 6.3.

**D9. ⚠️ p-value nhỏ tới 10⁻¹³ và r = 1.00. Có đáng ngờ không?**
- Trả lời: p nhỏ vì dùng chung chuỗi ngẫu nhiên ghép cặp, nên nhiễu bị loại gần hết. r = 1.00 chỉ cho biết chiều khác biệt gần như luôn giống nhau, không nói về độ lớn. Độ lớn phải đọc ở ΔD và chi phí. Mọi giả định của bộ mô phỏng đều đi kèm các p-value này.
- Chỗ trong paper: mục 5.4.

**D10. "Mô phỏng gọi code production" nghĩa là gì?**
- Trả lời: các chính sách gọi thẳng `RequirementPathwayGenerationService.step`, `RequirementPathwayPlanningService.refreshedStep`, `RuleAssessment.score` và `RequirementPathwayRecalculationService.supplement`. Chỉ phần lưu trữ (database, đồ thị) được thay bằng snapshot riêng biệt.
- Chỗ trong paper: mục 4.4, Bảng 3.

**D11. ⚠️ Code engine đã thay đổi giữa lần chạy 25/11 và 13/12. Kết quả còn tin được không?**
- Trả lời: 7/8 file nguồn có SHA-256 khác. Nhưng khi chạy lại với ρ = 0 bằng code ngày 13/12, D(u, 40) ra đúng hệt kết quả cũ (0.6128 / 0.5701 / 0.5565). Như vậy thay đổi code không làm đổi kết quả mô phỏng.
- Chỗ trong paper: mục 4.4, Bảng 3.

**D12. Vì sao với λ = 0 (không phụ thuộc tiên quyết) A0 vẫn thắng?**
- Trả lời: vì lợi thế chủ yếu đến từ luật chấm: kỹ năng chính không được công nhận khi nhóm tiên quyết trượt. S0 chỉ vượt qua được điều kiện này nhờ may mắn. Vậy lợi thế không phải do giả định trong bộ mô phỏng tạo ra.
- Chỗ trong paper: Bảng 8, mục 5.3.

**D13. 25 hồ sơ cho kết quả giống hệt nhau giữa ba chính sách. Điều đó nói lên gì?**
- Trả lời: đây là nhóm đối chứng có sẵn. Khi không thiếu tiên quyết, ba chính sách giống nhau, chứng tỏ lợi ích chỉ xuất hiện ở người còn thiếu tiên quyết.
- Chỗ trong paper: Bảng 7, Bảng 7b.

**D14. Quy ra giờ học thì sao?**
- Trả lời: chỉ là minh họa. Giả sử 2 giờ học và 1 giờ thi, ba chính sách lần lượt mất 75.8 / 53.8 / 51.1 giờ. Thứ tự giữa ba chính sách không đổi theo cách quy đổi, vì số lần học luôn bằng số lần thi.
- Chỗ trong paper: mục 5.3.

---

## E. Câu hỏi chung

**E1. Điểm yếu lớn nhất của nghiên cứu là gì?**
- Trả lời: chưa có chuyên gia độc lập thẩm định catalog, danh sách tham chiếu và bộ mô phỏng. Toàn bộ dữ liệu là tổng hợp. Bộ mô phỏng chưa được hiệu chỉnh từ dữ liệu thật.
- Chỗ trong paper: Scope note, mục 7 (Review status).

**E2. Nếu được làm lại, nhóm sẽ làm gì khác?**
- Trả lời:
  - Mời chuyên gia gán nhãn mù, dùng quy trình đã chuẩn bị sẵn.
  - Lưu đủ 1.000 lần đo của RQ2 để làm kiểm định ghép cặp.
  - Hiệu chỉnh bộ mô phỏng bằng log bài thi thật.
  - Thử chính sách lai.
  - Thử tải đồng thời nhiều người dùng.
- Chỗ trong paper: mục 8 (Future work).

**E3. Có vấn đề đạo đức nào không?**
- Trả lời: không có người học thật và không có dữ liệu nhân viên. Hai sinh viên chỉ đóng vai người chấm danh sách module, được định danh bằng mã ẩn danh. Thiết kế nghiên cứu đã được giảng viên hướng dẫn duyệt.
- Chỗ trong paper: phần Ethics Statement.

**E4. Người khác có tái lập được kết quả không?**
- Trả lời: có. Repo chứa dữ liệu, manifest kèm SHA-256 và lệnh chạy lại. Lần chạy lại RQ3 ngày 26/11 cho kết quả trùng từng byte, và lần chạy lại RQ1 cho số y hệt.
- Lưu ý: ba file Java của RQ3 hiện chưa được commit. Phải commit trước buổi bảo vệ.
- Chỗ trong paper: phần Data and Code Availability, Phụ lục A.
