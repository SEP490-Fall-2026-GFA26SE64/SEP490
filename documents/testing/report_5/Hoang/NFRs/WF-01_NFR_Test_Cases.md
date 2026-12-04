# WF-01 — NFR Test Case (1)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

`NFR-P01` — Performance của các request thông thường: đo và báo cáo thời gian phản hồi, Commitment không đặt ngưỡng cố định.
Được tính trong nhóm system test (8 × 2 + **1** = 17).

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF01-NFR01](#tc-wf01-nfr01--nfr-p01-response-time-of-representative-ordinary-wf-01-requests-is-measured-and-reported) | NFR-P01: response time of representative ordinary WF-01 requests is measured and reported | `NFR-P01` | NFR | Auto | ✅ Passed |

## 2. Cách chạy

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'
npx playwright test --config=playwright.evidence-wf01.config.ts system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts
```

## 3. Chi tiết test case

### TC-WF01-NFR01 — NFR-P01: response time of representative ordinary WF-01 requests is measured and reported

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `NFR-P01` |
| Loại | NFR |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-nfr-response-time.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Local Docker Compose stack; seeded plans; warm-up of 5 requests; environment recorded

**Procedure**

1. Send 30 requests each to GET /api/v1/registration/subscription/plans, GET /api/v1/registration/current, POST /api/v1/registration/org-structure/validate (template workbook).
2. Record min / median / p95 / max.
3. Report results with environment (CPU, RAM, versions). Payment, email and AI are measured separately.

**Test data**

30 requests per endpoint, 1 user

**Expected result**

Median and p95 recorded per endpoint; no errors; result reported (no fixed latency threshold per Commitment)

---

## 4. Bảng ghi kết quả đo

| Endpoint | Số request | Min (ms) | Median (ms) | p95 (ms) | Max (ms) | Lỗi |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/v1/registration/subscription/plans` | 30 | 422.2 | 542.9 | 764.6 | 816.5 | 0 |
| `GET /api/v1/registration/current` | 30 | 449.7 | 602.4 | 870.0 | 878.6 | 0 |
| `POST /api/v1/registration/org-structure/validate` | 30 | 424.8 | 588.4 | 1098.5 | 1146.3 | 0 |

**Môi trường đo:** CPU: Intel Core i7-1355U × 12 · RAM: 31.7 GB · OS: Windows 11 (NT 10.0.26300) · Node.js v22.15.0 · Docker 28.1.1 · Ngày đo: 2026-12-04

Chi tiết: [TC-WF01-NFR01-response-time.md](./TC-WF01-NFR01-response-time.md) · [TC-WF01-NFR01-results.json](./TC-WF01-NFR01-results.json)
