# WF-01 — State Transition Test Case (1)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Kiểm tra vòng đời `Registration`: `EMAIL_PENDING → MFA_PENDING → REGISTERED`; bỏ qua bước phải bị từ chối.
Được tính trong nhóm API integration (8 × 2 + **1** = 17).

**Tổng:** 1 TC — ✅ Passed 1 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF01-STT01](#tc-wf01-stt01--email_pending--mfa_pending--registered-in-order-mfa-before-email-proof-is-rejected) | EMAIL_PENDING → MFA_PENDING → REGISTERED in order; MFA before email proof is rejected | `TR-WF01-01` | State transition | Auto | ✅ Passed |

## 2. Cách chạy

```powershell
cd backend
.\mvnw.cmd -Dtest=RegistrationApiIntegrationTest test
```

## 3. Chi tiết test case

### TC-WF01-STT01 — EMAIL_PENDING → MFA_PENDING → REGISTERED in order; MFA before email proof is rejected

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `TR-WF01-01` |
| Loại | State transition |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [RegistrationApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/RegistrationApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

New registration in EMAIL_PENDING

**Procedure**

RegistrationApiIntegrationTest.completesEmailAndMfaWithDurableRotatedSessionsAndRecovery: POST /api/v1/registration/email/verify, /totp/setup, /totp/confirm as owner

**Test data**

Valid email code, valid TOTP; TOTP setup attempted before email verification

**Expected result**

Stage VERIFY_EMAIL → MFA setup → COMPLETE with 10 recovery codes; TOTP setup before email verification returns HTTP 403 (requiresCsrfAndDoesNotExposeOwnerDataToAnotherBrowser) and the stage stays VERIFY_EMAIL

---

## 4. Sơ đồ trạng thái

```mermaid
stateDiagram-v2
    [*] --> EMAIL_PENDING: POST signup
    EMAIL_PENDING --> MFA_PENDING: verify email (OTP)
    MFA_PENDING --> REGISTERED: TOTP setup + verify, 10 recovery codes
    EMAIL_PENDING --> EMAIL_PENDING: TOTP setup trước khi verify email → 403
    REGISTERED --> [*]
```
