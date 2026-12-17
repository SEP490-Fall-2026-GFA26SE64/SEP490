# Kịch bản Lời thoại Thuyết trình Demo: Luồng Quản lý và Khởi tạo Vị trí Công việc

---

## 📑 MỤC LỤC & CHỈ MỤC THEO DÕI

- [PHẦN 1. L&D Manager phân quyền Expert, quy định thời gian học & Bàn giao (Send to Expert)](#phần-1-ld-manager-phân-quyền-expert-quy-định-thời-gian-học--bàn-giao-send-to-expert)
- [PHẦN 2. Domain Expert khởi tạo & Nạp tri thức Ontology (Competency & Micro-skills)](#phần-2-domain-expert-khởi-tạo--nạp-tri-thức-ontology-competency--micro-skills)
- [PHẦN 3. Domain Expert thao tác trực tiếp trên Explore Graph (7 thao tác xây dựng quan hệ cho `COMP-JAVA-CORE`)](#phần-3-domain-expert-thao-tác-trực-tiếp-trên-explore-graph-7-thao-tác-xây-dựng-quan-hệ-cho-comp-java-core)
- [PHẦN 4. Domain Expert cấu hình Cây Năng Lực cho role Java Backend Developer & Kiểm tra Validation](#phần-4-domain-expert-cấu-hình-cây-năng-lực-cho-role-java-backend-developer--kiểm-tra-validation)
- [PHẦN 5. L&D Manager xem Role Graph (filter theo Level), thẩm định Validation và Phê duyệt Java Backend Developer](#phần-5-ld-manager-xem-role-graph-filter-theo-level-thẩm-định-validation-và-phê-duyệt-java-backend-developer)

---

## PHẦN 1. L&D Manager phân quyền Expert, quy định thời gian học & Bàn giao (Send to Expert)

### 🎙️ Lời thoại thuyết trình:

> *"Tiếp theo sẽ là luồng quản lý và khởi tạo vị trí công việc cho tổ chức.*
>
> *Đầu tiên, em sẽ login vào tài khoản L&D Manager và assign Expert vào role để Expert có thể gán các nội dung học và các kỹ năng cần thiết để đạt được role đó. Bên cạnh đó, L&D Manager còn có thể quy định thời gian học của từng level trong role đó. Sau khi assign xong, họ có thể send cho Expert."*

---

## PHẦN 2. Domain Expert khởi tạo & Nạp tri thức Ontology (Competency & Micro-skills)

### 🎙️ Lời thoại thuyết trình:

> *"Tiếp theo, em sẽ login vào tài khoản Expert. Vì tổ chức chưa có competency và micro-skill nên em sẽ bắt đầu import nó vào.*
>
> *Trước tiên là competency: khi create sẽ cần code, name, description. Giờ em sẽ import competency vào.*
>
> *Tiếp theo là create micro-skill: cần code, name, description, phương thức kiểm định của từng knowledge level và relationship giữa competency và micro-skill.*
>
> *Cái hay của nền tảng nằm ở chức năng xác định skill tiên quyết. Thay vì để các skill rời rạc, ở đây Expert và L&D Manager có thể thiết lập chính xác skill nào là điều kiện tiên quyết của skill nào. Nhờ có mối quan hệ tiên quyết này, hệ thống có thể truy vấn lại và tìm được ngay employee đang yếu ở micro-skill nào để bù đắp micro-skill nền tảng cho họ.*
>
> *Sau đây, em sẽ import các micro-skill và relationships của chúng vào."*

---

## PHẦN 3. Domain Expert thao tác trực tiếp trên Explore Graph (7 thao tác xây dựng quan hệ cho `COMP-JAVA-CORE`)

### 🎙️ Lời thoại thuyết trình:

> *"Ở bước import vừa rồi, 4 micro-skill thuộc nhóm Core Java đã được đưa vào hệ thống nhưng **chưa có mối quan hệ nào** với Competency `COMP-JAVA-CORE` cũng như quan hệ tiên quyết với nhau. Bây giờ Domain Expert sẽ dùng **Explore Graph** để dựng trực tiếp toàn bộ cấu trúc cho `COMP-JAVA-CORE` qua **7 thao tác** trước khi gán vào role **Java Backend Developer** ở Phần 4:*
>
> **Nhóm 1 — Gán 4 Micro-skills vào Competency `COMP-JAVA-CORE`:**
> - **Thao tác 1:** Nối `COMP-JAVA-CORE` → **`MS-JAVA-OOP`** (*Java OOP & SOLID Principles*).
> - **Thao tác 2:** Nối `COMP-JAVA-CORE` → **`MS-JAVA-COLL`** (*Java Collections & Generics*).
> - **Thao tác 3:** Nối `COMP-JAVA-CORE` → **`MS-JAVA-STREAM`** (*Java Streams & Lambdas*).
> - **Thao tác 4:** Nối `COMP-JAVA-CORE` → **`MS-JAVA-CONC`** (*Java Concurrency & CompletableFuture*).
>
> **Nhóm 2 — Tạo 3 quan hệ Prerequisite giữa các Micro-skills trong `COMP-JAVA-CORE`:**
> - **Thao tác 5:** Nối **`MS-JAVA-COLL`** → **`MS-JAVA-OOP`** (*Muốn học Collections & Generics cần nắm OOP & SOLID trước*).
> - **Thao tác 6:** Nối **`MS-JAVA-STREAM`** → **`MS-JAVA-COLL`** (*Muốn học Streams & Lambdas cần nắm Collections & Generics trước*).
> - **Thao tác 7:** Nối **`MS-JAVA-CONC`** → **`MS-JAVA-OOP`** (*Muốn học Concurrency cần nắm OOP & SOLID trước*).
>
> *Sau khi hoàn tất 7 liên kết trên canvas, em mở panel **Changes** để rà soát và bấm **Save Changes** để lưu trực tiếp toàn bộ cây `COMP-JAVA-CORE` vào cơ sở dữ liệu Neo4j, sẵn sàng gán cho role **Java Backend Developer** ở phần tiếp theo."*

---

## PHẦN 4. Domain Expert cấu hình Cây Năng Lực cho role Java Backend Developer & Kiểm tra Validation

### 🎙️ Lời thoại thuyết trình:

> *"Sau khi Ontology đã hoàn chỉnh, Domain Expert bước vào nhiệm vụ quan trọng nhất: Xây dựng bộ competency và micro-skill cần thiết cho từng level của role **Java Backend Developer**.*
>
> *Em sẽ tiến hành gán trực tiếp bộ competency và micro-skill (bao gồm cả `COMP-JAVA-CORE` vừa hoàn thiện ở bước trước) vào từng level của role **Java Backend Developer**. Sau khi điều chỉnh xong, Expert có thể kiểm tra lại validation trước khi gửi cho L&D kiểm duyệt. Có thể thấy mọi level đã có đầy đủ competency và micro-skill, còn các skill chưa có module và question bank có thể bổ sung ở bước sau nên em sẽ submit cho L&D duyệt."*

---

## PHẦN 5. L&D Manager xem Role Graph (filter theo Level), thẩm định Validation và Phê duyệt Java Backend Developer

### 🎙️ Lời thoại thuyết trình:

> *"Bây giờ em sẽ login vào tài khoản L&D Manager. Trước khi duyệt, L&D có thể mở **View Graph** của role **Java Backend Developer** và **filter theo từng Level** để trực quan hóa bộ competency, micro-skill và các quan hệ tiên quyết theo đúng cấp bậc. Sau đó em kiểm tra lại validation và bấm duyệt (Approve & Publish) cho role **Java Backend Developer**."*
