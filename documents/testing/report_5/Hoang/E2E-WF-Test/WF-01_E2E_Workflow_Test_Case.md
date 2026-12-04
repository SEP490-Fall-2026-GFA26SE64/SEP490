# WF-01 — E2E Workflow Test Case (1)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Kiểm tra toàn bộ quy trình WF-01: Guest đăng ký → chọn gói → thanh toán → provisioning → vào đúng một workspace.
Kịch bản demo tương ứng: `DS-01a` (sheet *Demo Scenarios*).

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF01-E2E01](#tc-wf01-e2e01--wf-01-main-scenario-a-guest-registers-pays-once-and-enters-exactly-one-provisioned-workspace) | WF-01 main scenario: a Guest registers, pays once and enters exactly one provisioned workspace | `WF-01` | E2E workflow | Auto | ✅ Passed |

## 2. Cách chạy

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'; $env:REGISTRATION_TEST_INBOX_URL='http://127.0.0.1:8029'
npx playwright test --config=playwright.evidence-wf01.config.ts system-tests/EVIDENCE-WF01-e2e.spec.ts
```

## 3. Chi tiết test case

### TC-WF01-E2E01 — WF-01 main scenario: a Guest registers, pays once and enters exactly one provisioned workspace

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `WF-01` |
| Loại | E2E workflow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-e2e.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-e2e.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Clean database; plans seeded; payment provider sandbox / test double

**Procedure**

1. Open the public registration page and submit organization and administrator details.
2. Verify the email with the received code.
3. Set up and confirm TOTP MFA.
4. Select the Starter plan and create the payment order.
5. Complete payment at the provider checkout; also open a forged success redirect.
6. Wait for setup to finish and enter the workspace.

**Test data**

New organization, Starter plan 4,900,000 VND

**Expected result**

Registration EMAIL_PENDING → MFA_PENDING → REGISTERED; order PENDING → PAID; one workspace READY at its slug with administrator and paid period

---

## 4. Evidence

- Video: [TC-WF01-E2E01.webm](../../evidence/TC-WF01/videos/TC-WF01-E2E01.webm)
- Screenshots: [evidence/TC-WF01/screenshots](../../evidence/TC-WF01/screenshots) (`TC-WF01-E2E01-*.png`)
- Kết quả Playwright: [run-log-2026-12-04.md](../../evidence/TC-WF01/run-log-2026-12-04.md)
