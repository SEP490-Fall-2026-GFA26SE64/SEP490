# Adapt-Learn-Graph (SEP490 – FA26SE267)

**Knowledge Graph-Based Adaptive Learning and Competency Intelligence Platform**
Nền tảng học tập thích ứng và phát triển năng lực cá nhân dựa trên biểu đồ tri thức.

Gói này gồm toàn bộ mã nguồn Back end, Front end, script cơ sở dữ liệu, dữ liệu demo và cấu hình Docker cần thiết để chạy hệ thống demo trên máy cục bộ. Tài liệu chia làm hai phần: **Phần I – Tổng quan dự án** và **Phần II – Hướng dẫn cài đặt và sử dụng**.

---

# Phần I. Tổng quan dự án

## 1. Bối cảnh và mục tiêu

Các hệ thống LMS truyền thống trong đào tạo doanh nghiệp (L&D) thường áp dụng một lộ trình học cố định cho mọi nhân viên, bất kể năng lực hiện có. Hệ quả là nhân viên học lại kiến thức đã biết, đánh giá năng lực và nội dung học bị tách rời, và tổ chức khó gắn kết quả đào tạo với yêu cầu thực tế của vị trí công việc.

Adapt-Learn-Graph giải quyết vấn đề này bằng cách mô hình hóa quan hệ giữa **Role – Level – Skill – Knowledge – Module học** trên một **Knowledge Graph (Neo4j)**. Hệ thống:

- Đánh giá năng lực hiện tại của nhân viên so với yêu cầu của vị trí mục tiêu (bài **Baseline**).
- Xác định chính xác các Skill/mức kiến thức còn thiếu.
- Sinh **lộ trình học cá nhân hóa (Pathway)** dựa trên quan hệ tiên quyết trong đồ thị, chỉ gồm những gì nhân viên thực sự cần học.
- Tự động **tính lại lộ trình** sau mỗi bài **Skill Assessment** hoặc chứng chỉ được duyệt.
- Gợi ý vị trí công việc phù hợp với sở thích nghề nghiệp qua bài trắc nghiệm **RIASEC** và mô hình AI chạy cục bộ.

Hệ thống là nền tảng web đa tổ chức (multi-tenant), có gói đăng ký trả phí qua payOS.

## 2. Đối tượng sử dụng và chức năng chính

| Actor | Chức năng chính |
|---|---|
| Guest | Xem giới thiệu, đăng ký tổ chức, chọn gói và thanh toán, xác minh email/MFA |
| Platform Administrator | Quản lý danh sách tổ chức, gói đăng ký, trạng thái hoạt động của nền tảng |
| Organization Administrator | Quản lý thành viên, lời mời, phòng ban, vị trí công việc, gói đăng ký của tổ chức |
| L&D Manager | Cấu hình Role/Level và bài Baseline, theo dõi mục tiêu, lộ trình và tiến độ học của nhân viên, dashboard phát triển năng lực |
| Domain Expert | Biên soạn Module học (bài đọc, nhập từ Word/ZIP), ngân hàng câu hỏi, cấu hình Skill Assessment, duyệt lộ trình và chứng chỉ |
| Employee | Chọn Role/Level mục tiêu, làm Baseline, học theo Pathway, làm Skill Assessment, nộp chứng chỉ, làm trắc nghiệm RIASEC |
| System (tự động) | Chạy worker sinh/tính lại lộ trình, gửi email, đồng bộ thanh toán, xử lý AI RIASEC |

## 3. Kiến trúc hệ thống

```text
 Trình duyệt ──► Front end (React + Vite)  ──/api──►  Back end (Spring Boot REST API)
                                                        │
              ┌──────────────────┬──────────────────────┼──────────────────┬───────────────┐
              ▼                  ▼                      ▼                  ▼               ▼
        PostgreSQL 17       Neo4j 5.26              MinIO (S3)        Ollama (Qwen3)   payOS / SMTP
   tài khoản, tổ chức,   Knowledge Graph: Role,   file học liệu,     gợi ý RIASEC     (dịch vụ ngoài)
   bài kiểm tra, lộ      Level, Skill, Knowledge,  chứng chỉ
   trình, tiến độ        quan hệ tiên quyết
```

- **Back end** theo kiến trúc phân lớp `apis` (controller) → `services` (nghiệp vụ, thuật toán lộ trình, worker) → `repository`/`entities` (truy cập dữ liệu JPA và Spring Data Neo4j), kiểm tra bằng ArchUnit. Xác thực bằng session (Spring Session JDBC), phân quyền theo tổ chức và Role.
- **Front end** tổ chức theo `src/app` (routing, layout), `src/features/<actor>` (màn hình theo từng vai trò) và `src/shared` (design system, component dùng chung).
- **PostgreSQL** là nguồn dữ liệu giao dịch; **Neo4j** là nguồn dữ liệu đồ thị năng lực. Schema PostgreSQL được quản lý bằng Flyway migration.
- Toàn bộ hệ thống được đóng gói bằng **Docker Compose**, gồm cả các service nạp dữ liệu demo.

## 4. Công nghệ sử dụng

| Lớp | Công nghệ |
|---|---|
| Front end | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Radix UI, Tiptap, vis-network |
| Back end | Java 21, Spring Boot 3.5 (Web, Security, Data JPA, Data Neo4j, Session JDBC, Mail), Flyway |
| Cơ sở dữ liệu | PostgreSQL 17, Neo4j 5.26 Community |
| Lưu trữ file | MinIO (tương thích S3) |
| AI | Ollama + Qwen3 4B (chạy cục bộ) |
| Tích hợp | payOS (thanh toán), SMTP (email), TOTP (MFA) |
| Kiểm thử | JUnit 5, Testcontainers, ArchUnit, Vitest, Playwright |
| Triển khai | Docker, Docker Compose |

Chi tiết phiên bản thư viện: xem mục 15.

---

# Phần II. Hướng dẫn cài đặt và sử dụng

## 5. Cấu trúc gói nộp

| Thư mục / file | Nội dung |
|---|---|
| `backend/` | Mã nguồn Back end (Java 21, Spring Boot 3.5) và `Dockerfile` |
| `frontend/` | Mã nguồn Front end (React 19, TypeScript, Vite) và `Dockerfile` |
| `database/postgresql/` | Script tạo bảng PostgreSQL (Flyway migration `V*.sql`, chạy tự động khi khởi động) |
| `database/neo4j/` | Script tạo constraint/index Neo4j (`*.cypher`) |
| `database/seed/` | Dữ liệu demo (JSON) do các service seed nạp vào hệ thống |
| `documents/dataset/` | Dữ liệu ontology, ngân hàng câu hỏi và module dùng khi build/seed |
| `docker/dev/` | Script khởi tạo Neo4j catalog và khóa bảo mật workspace |
| `compose.yaml`, `compose.dev.yml` | Docker Compose chạy toàn bộ hệ thống |
| `.env.example` | Mẫu cấu hình môi trường |
| `docs/lotus-digital-accounts.md` | Danh sách đầy đủ tài khoản demo tổ chức Lotus Digital |

> Bản gốc của các script trong `database/` nằm ở `backend/src/main/resources/db/`. Thư mục `database/` chỉ là bản sao để tiện tra cứu; hệ thống chạy từ bản trong `backend/`.

## 6. Yêu cầu phần mềm

- Docker Desktop (Docker Engine 24+, Docker Compose v2), cấp tối thiểu **8 GB RAM** cho Docker (khuyến nghị 12 GB nếu bật AI RIASEC).
- Khoảng 10 GB dung lượng trống.
- Không cần cài Java/Node nếu chạy bằng Docker. Khi chạy thủ công cần: JDK 21, Maven 3.9, Node.js 22.

## 7. Cài đặt và chạy bằng Docker (khuyến nghị)

```bash
cd SEP490_Source
cp .env.example .env
docker compose up -d --build
```

Lần chạy đầu mất khoảng 10–20 phút (build image, chạy migration và nạp dữ liệu demo). Thứ tự khởi động do Compose tự điều phối:

`postgres`, `neo4j`, `minio` → `migrate` (tạo bảng) → `seed` (catalog, ngân hàng câu hỏi) → `workspace-seed`, `se-seed` → `api` → `knowledge-seed`, `module-knowledge-seed` → `web`

Kiểm tra trạng thái:

```bash
docker compose ps
docker compose logs -f api
```

Khi `api` ở trạng thái `healthy` và `web` đang chạy, mở trình duyệt: **http://127.0.0.1:8088/login**

### Tùy chọn: bật AI gợi ý RIASEC (Ollama)

Tải model một lần (khoảng 2.5 GB, cần Internet):

```bash
docker compose --profile riasec-setup run --rm riasec-model-pull
```

### Dừng hệ thống

```bash
docker compose down
```

Lệnh `docker compose down -v` sẽ **xóa toàn bộ dữ liệu** (volume), chỉ dùng khi muốn cài lại từ đầu.

## 8. Cổng dịch vụ và chuỗi kết nối

Tất cả cổng chỉ mở trên `127.0.0.1`. Có thể đổi cổng phía host trong `.env`.

| Thành phần | Địa chỉ từ máy host | Địa chỉ nội bộ Docker | Tài khoản mặc định (dev) |
|---|---|---|---|
| Front end (Vite) | http://127.0.0.1:8088 (`WEB_PORT`) | `web:5173` | — |
| Back end API | http://127.0.0.1:18080 (`API_PORT`) | `api:8080` | — |
| Health check | http://127.0.0.1:18080/actuator/health | | — |
| PostgreSQL 17 | `jdbc:postgresql://127.0.0.1:15432/adapt_learn_graph` (`POSTGRES_PORT`) | `jdbc:postgresql://postgres:5432/adapt_learn_graph` | `adapt_learn_graph` / `local-only-postgres` (`DB_PASSWORD`) |
| Neo4j 5.26 Browser | http://127.0.0.1:7474 (`NEO4J_HTTP_PORT`) | | `neo4j` / `local-only-neo4j` (`NEO4J_PASSWORD`) |
| Neo4j Bolt | `bolt://127.0.0.1:7687` (`NEO4J_BOLT_PORT`) | `bolt://neo4j:7687` | như trên |
| MinIO (lưu file học liệu) | không mở ra host | `http://minio:9000` | `learning-dev` / `local-only-minio-password` |
| Ollama (RIASEC) | không mở ra host | `http://riasec-ollama:11434` | — |

Front end gọi API qua proxy `/api` của Vite, đích proxy cấu hình bằng `API_PROXY_TARGET` (mặc định `http://api:8080` trong Docker, `http://127.0.0.1:18080` khi chạy thủ công).

## 9. Cấu hình token, khóa bảo mật

| Biến | Ý nghĩa |
|---|---|
| `REGISTRATION_ENCRYPTION_KEY` | Khóa AES-GCM (32 byte, Base64) mã hóa TOTP secret và mã xác minh email. Compose dev có giá trị mặc định chỉ dùng cho demo. |
| `REGISTRATION_HMAC_KEY` | Khóa HMAC (32 byte, Base64) cho mã xác minh và rate-limit. |
| `REGISTRATION_COOKIE_SECURE` | `false` khi chạy HTTP cục bộ; `true` khi chạy HTTPS. |
| Khóa phiên workspace | Service `workspace-keys` tự sinh một lần và lưu trong volume `workspace_security`. |
| `DEMO_LOTUS_HANH_RESET_TOKEN` | (Tùy chọn) Token cho API reset kịch bản demo `POST /api/v1/demo/reset?scope=lotus-hanh`, gửi qua header `X-Lotus-Demo-Reset-Token`. |

Sinh khóa mới (khuyến nghị nếu triển khai thật):

```bash
openssl rand -base64 32
```

## 10. Cấu hình dịch vụ bên thứ 3 (3rd party API)

Mặc định hệ thống demo chạy được **không cần** dịch vụ bên ngoài: xác minh email và MFA tắt, thanh toán payOS bật nhưng không có khóa merchant.

| Dịch vụ | Biến cấu hình | Ghi chú |
|---|---|---|
| payOS (thanh toán gói đăng ký) | `PAYOS_ENABLED`, `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `SUBSCRIPTION_PUBLIC_URL` | Lấy khóa tại trang quản trị payOS (https://my.payos.vn). Đặt `PAYOS_ENABLED=false` để cấp gói đăng ký demo không thu phí. |
| SMTP (gửi email xác minh, lời mời) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_AUTH`, `SMTP_STARTTLS`, `EMAIL_VERIFICATION_ENABLED` | Gmail: `smtp.gmail.com:587`, STARTTLS, dùng App Password. |
| MFA (TOTP) | `MFA_ENABLED`, `REGISTRATION_MFA_ENABLED` | Dùng ứng dụng Google Authenticator hoặc tương đương. |
| Ollama + Qwen3 4B (AI RIASEC) | `RIASEC_OLLAMA_MEMORY`, `RIASEC_OLLAMA_CPUS` | Chạy cục bộ trong Docker, không gửi dữ liệu ra ngoài. |
| MinIO (S3-compatible) | `LEARNING_ASSETS_ACCESS_KEY`, `LEARNING_ASSETS_SECRET_KEY`, `LEARNING_ASSETS_BUCKET` | Lưu file học liệu, chứng chỉ. |

Sau khi sửa `.env`, khởi động lại API: `docker compose up -d api`.

## 11. Roles và tài khoản demo

### Các Role trong hệ thống

| Role | Mô tả |
|---|---|
| Platform Administrator | Quản trị nền tảng, quản lý tổ chức và gói đăng ký |
| Organization Administrator | Quản trị tổ chức: thành viên, lời mời, phòng ban, vị trí công việc, gói đăng ký |
| L&D Manager | Quản lý đào tạo: mục tiêu, baseline, lộ trình, theo dõi tiến độ |
| Domain Expert | Chuyên gia: biên soạn module, câu hỏi, duyệt lộ trình và chứng chỉ |
| Employee | Người học: chọn mục tiêu, làm baseline/assessment, học theo lộ trình |

### Tài khoản đăng nhập

Trang đăng nhập: http://127.0.0.1:8088/login

| Role | Email | Mật khẩu |
|---|---|---|
| Platform Administrator | `platform.admin@adaptlearngraph.com` | `Platform-Admin-490!` |
| **Tổ chức Lotus Digital Solutions** (bộ demo chính) | | |
| Organization Administrator | `admin@lotus-digital.example.com` | `Password123!` |
| L&D Manager | `ld.manager@lotus-digital.example.com` | `Password123!` |
| Domain Expert | `trung.ly@lotus-digital.example.com` | `Password123!` |
| Domain Expert | `loc.dang@lotus-digital.example.com` | `Password123!` |
| Employee (chưa chọn mục tiêu, dùng cho kịch bản demo) | `hanh.do@lotus-digital.example.com` | `Password123!` |
| Employee (đang học) | `hieu.ho@lotus-digital.example.com` | `Password123!` |
| Employee (đã hoàn thành lộ trình) | `nhan.vu@lotus-digital.example.com` | `Password123!` |
| **Tổ chức TechNova** | | |
| Organization Administrator | `admin@technova.com` | `Password123!` |
| L&D Manager | `manager@technova.com` | `Password123!` |
| Domain Expert | `expert@technova.com` | `Password123!` |
| Employee | `employee@technova.com` | `Password123!` |
| **Workspace development fixture** | | |
| L&D Manager | `ld@workspace.dev.invalid` | `Workspace-Development-490!` |
| Domain Expert | `expert@workspace.dev.invalid` | `Workspace-Development-490!` |
| Employee | `employee@workspace.dev.invalid` | `Workspace-Development-490!` |

Danh sách đầy đủ 46 nhân viên Lotus, trạng thái từng người và kịch bản demo: xem [docs/lotus-digital-accounts.md](docs/lotus-digital-accounts.md).

Đây là dữ liệu demo, không phải tài khoản thật. Đổi mật khẩu dev qua `WORKSPACE_DEVELOPMENT_PASSWORD`, `PLATFORM_ADMIN_SEED_PASSWORD` trong `.env` **trước** lần khởi động đầu tiên.

## 12. Hướng dẫn sử dụng theo vai trò

Đăng nhập tại http://127.0.0.1:8088/login bằng tài khoản ở mục 11. Sau khi đăng nhập, hệ thống tự chuyển tới dashboard theo vai trò.

**Luồng demo chính (tổ chức Lotus Digital)**

1. **Employee** (`hanh.do@lotus-digital.example.com`): (tùy chọn) làm trắc nghiệm RIASEC tại tab *RIASEC* để nhận gợi ý vị trí. Vào *Upskilling → Roles*, chọn Role mục tiêu (ví dụ *React Frontend Engineer*) và Level (*Senior*).
2. **Employee**: làm bài **Baseline**. Có thể bấm *Auto fill answer* (chỉ có ở tài khoản demo này), nộp bài, xem các Skill còn thiếu rồi gửi yêu cầu tạo lộ trình.
3. **Domain Expert** (`loc.dang@lotus-digital.example.com`): mở yêu cầu lộ trình của nhân viên, kiểm tra module/chứng chỉ được đề xuất và duyệt.
4. **Employee**: học các bài đọc trong Module theo thứ tự trên Pathway, rồi làm **Skill Assessment**. Hệ thống tự tính lại lộ trình theo kết quả.
5. **Employee**: với Skill yêu cầu chứng chỉ, nộp file chứng chỉ. **Domain Expert** duyệt tại *Certificates → Evidence review*.
6. **Employee**: hoàn thành các Module còn lại cho tới khi Pathway kết thúc.

**Các chức năng khác**

- **L&D Manager** (`ld.manager@lotus-digital.example.com`): xem dashboard phát triển năng lực, trạng thái mục tiêu/Baseline/lộ trình của nhân viên, cấu hình Baseline theo Role.
- **Domain Expert**: biên soạn Module (soạn trực tiếp hoặc nhập Word/ZIP), quản lý ngân hàng câu hỏi, cấu hình Skill Assessment.
- **Organization Administrator** (`admin@lotus-digital.example.com`): quản lý thành viên, gửi lời mời, phòng ban, vị trí công việc, gói đăng ký.
- **Platform Administrator**: quản lý các tổ chức trên nền tảng.
- **Guest**: đăng ký tổ chức mới tại http://127.0.0.1:8088/guest/register.

Kịch bản chi tiết và cách reset dữ liệu demo: xem [docs/lotus-digital-accounts.md](docs/lotus-digital-accounts.md).

## 13. Cơ sở dữ liệu

- **PostgreSQL**: lưu tài khoản, tổ chức, đăng ký, bài kiểm tra, lộ trình, tiến độ. Bảng được tạo tự động bởi Flyway (service `migrate`) từ `backend/src/main/resources/db/workspace-migration/V*.sql` (bản sao tại `database/postgresql/`).
- **Neo4j**: lưu Knowledge Graph (Role, Level, Skill, Knowledge, quan hệ tiên quyết). Constraint ở `database/neo4j/`, dữ liệu ontology nạp từ `documents/dataset/import/ontology_seed-skill-level.json`.
- **Dữ liệu demo**: các service `seed`, `workspace-seed`, `se-seed`, `knowledge-seed`, `module-knowledge-seed` và bootstrap khi API khởi động tự nạp từ `database/seed/*.json` (bản gốc `backend/src/main/resources/db/seed/`) và `documents/dataset/`. Seed là idempotent: chạy lại không tạo trùng dữ liệu.

## 14. Chạy thủ công không dùng Docker cho Back end / Front end (tùy chọn)

Vẫn cần PostgreSQL, Neo4j và MinIO (có thể chỉ chạy chúng bằng `docker compose up -d postgres neo4j minio`).

Back end:

```bash
cd backend
mvn -DskipTests package
java -jar target/adapt-learn-graph.jar
```

Truyền cấu hình qua biến môi trường như mục 8–10 (`DB_URL`, `DB_USER`, `DB_PASSWORD`, `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`, `SPRING_PROFILES_ACTIVE=local,workspace-baseline,workspace-development`, …).

Front end:

```bash
cd frontend
npm ci
API_PROXY_TARGET=http://127.0.0.1:18080 npm run dev
```

## 15. Thư viện, framework và công cụ bên thứ 3

**Back end** (khai báo trong `backend/pom.xml`, Maven tự tải)

- Java 21, Spring Boot 3.5.16: Web, Validation, Security, Data JPA, Data Neo4j, Actuator, Mail, Spring Session JDBC
- Flyway (migration PostgreSQL), PostgreSQL JDBC Driver
- payOS Java SDK 2.0.1, java-otp 1.0.0 (TOTP/MFA)
- MinIO Java SDK 8.5.17, Apache POI 5.4.1 (Excel), jsoup 1.22.1, CommonMark 0.24.0, ModelMapper
- Kiểm thử: JUnit 5, Spring Boot Test, Spring Security Test, ArchUnit, Testcontainers

**Front end** (khai báo trong `frontend/package.json`, npm tự tải)

- React 19, React Router 7, TypeScript 6, Vite 8
- TanStack Query 5, Tailwind CSS 4, Radix UI, lucide-react, motion
- Tiptap 3 (soạn thảo nội dung), vis-network (hiển thị đồ thị), ExcelJS / SheetJS, qrcode.react, highlight.js
- Kiểm thử: Vitest, Testing Library, Playwright, oxlint

**Hạ tầng (Docker image)**

- `postgres:17.6-alpine`, `neo4j:5.26-community`, `minio/minio`, `ollama/ollama` (model `qwen3:4b-instruct-2507-q4_K_M`)
- `maven:3.9.11-eclipse-temurin-21`, `eclipse-temurin:21-jre-alpine`, `node:22-alpine`, `caddy:2-alpine`, `alpine:3.22`

## 16. Kiểm thử

```bash
cd backend && mvn test           # unit, integration (cần Docker cho Testcontainers)
cd frontend && npm test          # unit/component (Vitest)
cd frontend && npx playwright test -c playwright.system.config.ts   # system/E2E, cần stack đang chạy
```

## 17. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `api` không lên `healthy` | `docker compose logs api`; kiểm tra Docker đủ RAM; chờ các service seed hoàn tất (`docker compose ps -a`). |
| Cổng bị chiếm | Đổi `WEB_PORT`, `API_PORT`, `POSTGRES_PORT`, `NEO4J_HTTP_PORT`, `NEO4J_BOLT_PORT` trong `.env`. |
| Đăng nhập báo lỗi cookie | Đảm bảo `REGISTRATION_COOKIE_SECURE=false` khi chạy HTTP và truy cập bằng `127.0.0.1`. |
| Muốn cài lại dữ liệu từ đầu | `docker compose down -v` rồi `docker compose up -d --build`. |
