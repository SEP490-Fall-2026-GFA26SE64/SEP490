# Lotus Digital Solutions — tài khoản đăng nhập

Dữ liệu demo (seed `SEED-LOTUS`), không phải tài khoản thật.

- Mật khẩu cho **tất cả** tài khoản: `Password123!`
- Đăng nhập: http://127.0.0.1:8088/login (stack dev local) hoặc trang đăng nhập của môi trường đang chạy seed.
- `/reset` không xóa tổ chức này.

## Lotus Digital Solutions

Workspace `lotus-digital` · Growth plan (active) · 6 departments · 46 employees (43 active, 3 deactivated) · 4 domain experts · 8 invitations (5 pending — sent, failed delivery, not yet sent, Domain Expert invite — and 3 expired, including an L&D Manager invite).

| Role | Name | Email |
|---|---|---|
| Organization Administrator | Pham Thi Long | `admin@lotus-digital.example.com` |
| L&D Manager | Bui Thanh Quan | `ld.manager@lotus-digital.example.com` |
| Domain Expert | Ly Hoang Trung | `trung.ly@lotus-digital.example.com` |
| Domain Expert | Le Van Dat | `dat.le@lotus-digital.example.com` |
| Domain Expert | Dang Quoc Loc | `loc.dang@lotus-digital.example.com` |
| Domain Expert | Duong Duc Hanh | `hanh.duong@lotus-digital.example.com` |

Use **Organization Administrator** for the admin dashboard (members, invitations, departments/job positions, subscription) and **L&D Manager** for the development dashboard (target, baseline, review, pathway and timing states).

### Seed Lotus v1

Bộ seed chuẩn bị 8 Role, mỗi Role có 3 Level và 5 Skill. 43 Employee active gồm 5 chưa chọn mục tiêu, 22 đang học, 9 đã hoàn thành, 4 đã chọn mục tiêu và sẵn sàng làm baseline, 3 chờ Expert duyệt. Cùng phiên bản seed giữ nguyên cách chia nhóm. Current Role/Level thuộc phân công công việc, độc lập với mục tiêu học tập.

- Stack demo tạo org Lotus mới sẽ tự nạp v1. `/reset` thông thường giữ Lotus và cả tiến trình phát sinh.
- Với DB có Lotus cũ, deploy mặc định giữ dữ liệu hiện tại. Người vận hành server demo có thể chuyển bộ seed một lần bằng `WORKSPACE_LOTUS_SEED_REPLACE_LEGACY=true` trong cấu hình deploy rồi khởi động lại API trong thời gian bảo trì. Sao lưu PostgreSQL, Neo4j và file demo trước khi chuyển. Quá trình chỉ nhận cấu trúc Lotus và dữ liệu học của bộ seed cũ. Nếu gặp dữ liệu đã chỉnh hoặc phụ thuộc ngoài phạm vi, giữ dữ liệu và xem lỗi để xử lý riêng.
- Kiểm tra `platform.lotus_seed_release` có `version=1` và `completed=true` trước khi tắt cờ. Tài khoản, mật khẩu và membership hiện có của Lotus được giữ. Lịch sử và bản nháp RIASEC của Employee Lotus được dọn trong lượt chuyển bộ cũ.
- Certificate `Technical Handoff — Demo Portfolio Review` là mục demo. Hồ sơ mẫu có thể là PDF do người demo soạn với quy trình bàn giao, người phụ trách, cách xác nhận kết quả và cách phục hồi khi lỗi. Đường dẫn trong catalog là tài liệu học [Technical Writing của Google](https://developers.google.com/tech-writing).

### Employee và trạng thái khi nạp v1

| # | Name | Email | Department | Job position | Scenario |
|---|---|---|---|---|---|
| 1 | Vu Thi Nhan | `nhan.vu@lotus-digital.example.com` | Software Engineering | Backend Developer | Pathway completed |
| 2 | Ho Thanh Hieu | `hieu.ho@lotus-digital.example.com` | Software Engineering | Frontend Developer | Learning in progress |
| 3 | Truong Hoang Minh | `minh.truong@lotus-digital.example.com` | Quality Assurance | QA Engineer | Pathway completed |
| 4 | Hoang Van Son | `son.hoang@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Target selected, baseline ready |
| 5 | Do Quoc Uyen | `uyen.do@lotus-digital.example.com` | Product and Delivery | Project Manager | Learning in progress |
| 6 | Phan Duc Tien | `tien.phan@lotus-digital.example.com` | Experience Design | UX Designer | No target selected |
| 7 | Pham Bao An | `an.pham@lotus-digital.example.com` | IT Operations | DevOps Engineer | Learning in progress |
| 8 | Bui Minh Huy | `huy.bui@lotus-digital.example.com` | Software Engineering | Backend Developer | Learning in progress |
| 9 | Ly Ngoc Nam | `nam.ly@lotus-digital.example.com` | Software Engineering | Frontend Developer | Pathway completed |
| 10 | Le Gia Tam | `tam.le@lotus-digital.example.com` | Quality Assurance | QA Engineer | Learning in progress |
| 11 | Dang Thi Vy | `vy.dang@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Learning in progress |
| 12 | Duong Thanh Kiet | `kiet.duong@lotus-digital.example.com` | Product and Delivery | Project Manager | Learning in progress |
| 13 | Tran Hoang Binh | `binh.tran@lotus-digital.example.com` | Experience Design | UX Designer | No target selected |
| 14 | Vo Van Khanh | `khanh.vo@lotus-digital.example.com` | IT Operations | DevOps Engineer | No target selected |
| 15 | Ngo Quoc Ngoc | `ngoc.ngo@lotus-digital.example.com` | Software Engineering | Backend Developer | Learning in progress |
| 16 | Nguyen Duc Thao | `thao.nguyen@lotus-digital.example.com` | Software Engineering | Frontend Developer | Pathway completed |
| 17 | Vu Bao Yen | `yen.vu@lotus-digital.example.com` | Quality Assurance | QA Engineer | Learning in progress |
| 18 | Ho Minh Bao | `bao.ho@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Awaiting Expert review |
| 19 | Truong Ngoc Chi | `chi.truong@lotus-digital.example.com` | Product and Delivery | Project Manager | Learning in progress |
| 20 | Hoang Gia Lan | `lan.hoang@lotus-digital.example.com` | Experience Design | UX Designer | Learning in progress |
| 21 | Do Thi Phong | `phong.do@lotus-digital.example.com` | IT Operations | DevOps Engineer | Pathway completed |
| 22 | Phan Thanh Thanh | `thanh.phan@lotus-digital.example.com` | Software Engineering | Backend Developer | Pathway completed |
| 23 | Pham Hoang Khoa | `khoa.pham@lotus-digital.example.com` | Software Engineering | Frontend Developer | Pathway completed |
| 24 | Bui Van Ha | `ha.bui@lotus-digital.example.com` | Quality Assurance | QA Engineer | Pathway completed |
| 25 | Ly Quoc Dung | `dung.ly@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Target selected, baseline ready |
| 26 | Le Duc Linh | `linh.le@lotus-digital.example.com` | Product and Delivery | Project Manager | Learning in progress |
| 27 | Dang Bao Phuong | `phuong.dang@lotus-digital.example.com` | Experience Design | UX Designer | Learning in progress |
| 28 | Duong Minh Trang | `trang.duong@lotus-digital.example.com` | IT Operations | DevOps Engineer | Target selected, baseline ready |
| 29 | Tran Ngoc Nhi | `nhi.tran@lotus-digital.example.com` | Software Engineering | Backend Developer | Target selected, baseline ready |
| 30 | Vo Gia Duy | `duy.vo@lotus-digital.example.com` | Software Engineering | Frontend Developer | Learning in progress |
| 31 | Ngo Thi Giang | `giang.ngo@lotus-digital.example.com` | Quality Assurance | QA Engineer | Learning in progress |
| 32 | Nguyen Thanh Long | `long.nguyen@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Learning in progress |
| 33 | Vu Hoang Quan | `quan.vu@lotus-digital.example.com` | Product and Delivery | Project Manager | Learning in progress |
| 34 | Ho Van Trung | `trung.ho@lotus-digital.example.com` | Experience Design | UX Designer | Learning in progress |
| 35 | Truong Quoc Dat | `dat.truong@lotus-digital.example.com` | IT Operations | DevOps Engineer | No target selected |
| 36 | Hoang Duc Loc | `loc.hoang@lotus-digital.example.com` | Software Engineering | Backend Developer | Learning in progress |
| 37 | Do Bao Hanh | `hanh.do@lotus-digital.example.com` | Software Engineering | Frontend Developer | No target selected |
| 38 | Phan Minh Mai | `mai.phan@lotus-digital.example.com` | Quality Assurance | QA Engineer | Pathway completed |
| 39 | Pham Ngoc Quynh | `quynh.pham@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Learning in progress |
| 40 | Bui Gia Tuan | `tuan.bui@lotus-digital.example.com` | Product and Delivery | Project Manager | Awaiting Expert review |
| 41 | Ly Thi Hai | `hai.ly@lotus-digital.example.com` | Experience Design | UX Designer | Learning in progress |
| 42 | Le Thanh Nhan | `nhan.le@lotus-digital.example.com` | IT Operations | DevOps Engineer | Awaiting Expert review |
| 43 | Dang Hoang Hieu | `hieu.dang@lotus-digital.example.com` | Software Engineering | Backend Developer | Learning in progress |
| 44 | Duong Van Minh | `minh.duong@lotus-digital.example.com` | Software Engineering | Frontend Developer | Deactivated |
| 45 | Tran Quoc Son | `son.tran@lotus-digital.example.com` | Quality Assurance | QA Engineer | Deactivated |
| 46 | Vo Duc Uyen | `uyen.vo@lotus-digital.example.com` | AI and Data Science | Machine Learning Engineer | Deactivated |
