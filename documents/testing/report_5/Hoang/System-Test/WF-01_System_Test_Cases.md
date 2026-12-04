# WF-01 — System Test Cases (16)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Mỗi feature có 2 use-case test trên giao diện: **main path** và **alternative flow**.
Test chạy bằng Playwright trên frontend + backend thật. NFR `NFR-P01` (TC-WF01-NFR01) nằm ở [NFRs](../NFRs/WF-01_NFR_Test_Cases.md).

**Tổng:** 16 TC — ✅ Passed 16 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF01-ST01](#tc-wf01-st01--main-flow-a-guest-registers-an-organization-verifies-email-and-enrolls-mfa) | Main flow: a Guest registers an organization, verifies email and enrolls MFA | `FR-WF01-01` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST02](#tc-wf01-st02--alternative-flow-the-guest-resumes-the-same-registration-after-an-api-restart) | Alternative flow: the Guest resumes the same registration after an API restart | `FR-WF01-01` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST03](#tc-wf01-st03--main-flow-the-guest-compares-plans-and-selects-one) | Main flow: the Guest compares plans and selects one | `FR-WF01-02` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST04](#tc-wf01-st04--alternative-flow-the-guest-changes-the-selected-plan-before-paying) | Alternative flow: the Guest changes the selected plan before paying | `FR-WF01-02` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST05](#tc-wf01-st05--main-flow-the-guest-creates-a-payment-order-and-is-sent-to-checkout) | Main flow: the Guest creates a payment order and is sent to checkout | `FR-WF01-03` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST06](#tc-wf01-st06--exception-flow-a-forged-success-redirect-does-not-activate-an-unpaid-order-can-be-replaced-once) | Exception flow: a forged success redirect does not activate; an unpaid order can be replaced once | `FR-WF01-03` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST07](#tc-wf01-st07--main-flow-after-payment-the-administrator-enters-the-workspace-at-its-slug) | Main flow: after payment the administrator enters the workspace at its slug | `FR-WF01-04` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST08](#tc-wf01-st08--exception-flow-an-expired-email-proof-or-expired-session-does-not-grant-workspace-access) | Exception flow: an expired email proof or expired session does not grant workspace access | `FR-WF01-04` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST09](#tc-wf01-st09--main-flow-the-guest-imports-an-organization-structure-and-a-verified-payment-provisions-one-workspace-with-it) | Main flow: the Guest imports an organization structure and a verified payment provisions one workspace with it | `FR-WF01-05` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST10](#tc-wf01-st10--alternative-flow-provisioning-recovers-after-an-api-restart-without-duplicate-grants) | Alternative flow: provisioning recovers after an API restart without duplicate grants | `FR-WF01-05` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST11](#tc-wf01-st11--main-flow-the-platform-administrator-schedules-a-subscription-plan-change) | Main flow: the Platform Administrator schedules a subscription plan change | `FR-WF01-06` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST12](#tc-wf01-st12--alternative-flow-the-platform-administrator-suspends-a-workspace) | Alternative flow: the Platform Administrator suspends a workspace | `FR-WF01-06` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST13](#tc-wf01-st13--main-flow-the-organization-administrator-buys-additional-employee-seats) | Main flow: the Organization Administrator buys additional Employee seats | `FR-WF01-07` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST14](#tc-wf01-st14--alternative-flow-the-organization-administrator-renews-the-subscription) | Alternative flow: the Organization Administrator renews the subscription | `FR-WF01-07` | Feature: alternative flow | Auto | ✅ Passed |
| [TC-WF01-ST15](#tc-wf01-st15--main-flow-the-ld-manager-filters-employees-and-opens-a-development-profile) | Main flow: the L&D Manager filters employees and opens a development profile | `FR-WF01-08` | Feature: main path | Auto | ✅ Passed |
| [TC-WF01-ST16](#tc-wf01-st16--exception-flow-an-employee-cannot-open-the-ld-development-report) | Exception flow: an Employee cannot open the L&D development report | `FR-WF01-08` | Feature: alternative flow | Auto | ✅ Passed |

## 2. Cách chạy

```powershell
cd frontend
$env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'; $env:REGISTRATION_TEST_INBOX_URL='http://127.0.0.1:8029'
npx playwright test --config=playwright.evidence-wf01.config.ts system-tests/EVIDENCE-WF01-system-tests.spec.ts
```

## 3. Chi tiết test case

### TC-WF01-ST01 — Main flow: a Guest registers an organization, verifies email and enrolls MFA

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-01` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

No registration exists for the email

**Procedure**

1. Open /guest/register and enter the organization name.
2. Continue to account, enter the administrator details and accept the terms.
3. Click "Create account".
4. Enter the 6-digit code received by email and click "Verify email".
5. Set up the authenticator and confirm the current TOTP code.
6. Click "I have saved my recovery codes".

**Test data**

New unique email; password of 12+ characters

**Expected result**

"Verify your email" after Create account; 10 recovery codes shown once; "Registration complete" without workspace access (no "Enter workspace")

---

### TC-WF01-ST02 — Alternative flow: the Guest resumes the same registration after an API restart

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-01` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Registration of ST01 complete and signed in

**Procedure**

1. Read the saved registration (GET /api/v1/registration/current).
2. Restart the API container and wait until it is healthy.
3. Reload the page.

**Test data**

Completed registration of ST01

**Expected result**

"Registration complete" is shown again; registration id, stage and fields are identical; no duplicate account

---

### TC-WF01-ST03 — Main flow: the Guest compares plans and selects one

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-02` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Registration complete; plans configured

**Procedure**

1. Click "Continue to subscription plans".
2. Compare the plan cards.
3. Click "Select Starter" and review the purchase terms.

**Test data**

Configured plans (Starter, Growth, Enterprise)

**Expected result**

One card per configured plan with price, months and seats; "Confirm purchase terms" shows the Starter terms

---

### TC-WF01-ST04 — Alternative flow: the Guest changes the selected plan before paying

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-02` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Registration complete without a payment order

**Procedure**

1. Click "Select Starter", then close the dialog.
2. Click "Select Growth".
3. Click "Create payment order".

**Test data**

Starter, then Growth

**Expected result**

The dialog shows only the Growth terms; the created order uses the Growth plan

---

### TC-WF01-ST05 — Main flow: the Guest creates a payment order and is sent to checkout

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-03` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Completed registration without an order (fixture registrant)

**Procedure**

1. Open /guest/plans and click "Select Starter".
2. Click "Create payment order".
3. Review the checkout page.

**Test data**

Starter plan

**Expected result**

Redirect to /guest/checkout?order=<orderId> with Payment details for Starter; "Open payOS checkout" link shown; the order belongs to the owner

---

### TC-WF01-ST06 — Exception flow: a forged success redirect does not activate; an unpaid order can be replaced once

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-03` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Pending order of ST05

**Procedure**

1. Open the checkout page with a forged success redirect (?status=PAID&success=true).
2. Send a forged payOS webhook with an invalid signature.
3. The provider reports the order expired; click "Check payment status".
4. Create one replacement order for Starter; try a second replacement.

**Test data**

Forged URL; webhook signature 64 x "0"; provider status EXPIRED

**Expected result**

"Not activated" and no "Enter workspace"; forged webhook HTTP 400; order "Unpaid — retry eligible"; exactly one replacement order; a second replacement HTTP 409

---

### TC-WF01-ST07 — Main flow: after payment the administrator enters the workspace at its slug

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-04` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Replacement order pending

**Procedure**

1. payOS confirms the payment (signed webhook).
2. Click "Enter workspace".
3. Check the navigation links.

**Test data**

Replacement order of ST06

**Expected result**

"Enter workspace" shown after the verified payment; workspace opens under /workspace/<slug>/ and every in-app link stays inside it

---

### TC-WF01-ST08 — Exception flow: an expired email proof or expired session does not grant workspace access

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-04` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

A new registration waiting for email verification

**Procedure**

1. Register a new organization and reach "Verify your email".
2. The emailed code expires; enter it and click "Verify email".
3. The session expires (idle > 10 minutes); click "Verify email" again.

**Test data**

Expired email code; idle session

**Expected result**

Actionable "expired" error and the stage stays VERIFY_EMAIL; "Resume your registration" asks to sign in again; no workspace access

---

### TC-WF01-ST09 — Main flow: the Guest imports an organization structure and a verified payment provisions one workspace with it

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-05` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

No registration exists for the email

**Procedure**

1. Open /guest/register, enter the organization and click "Import structure".
2. Download the template and upload it as the organization structure.
3. Click "Apply structure", enter the account details and create the account.
4. Verify the email, enroll the authenticator and save the recovery codes.
5. Select Starter, create the payment order; payOS confirms the payment.
6. Wait for READY and click "Enter workspace".

**Test data**

Organization structure workbook from the downloadable template (2 departments)

**Expected result**

Structure preview shown; the registration request carries 2 departments; workspace READY and opened under its own slug

---

### TC-WF01-ST10 — Alternative flow: provisioning recovers after an API restart without duplicate grants

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-05` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Completed registration with a pending Starter order

**Procedure**

1. Select Starter and create the payment order.
2. payOS confirms the payment (signed webhook).
3. Restart the API container and wait until it is healthy.
4. Reload the checkout page and replay the same signed webhook.
5. Enter the workspace and read the payment history.

**Test data**

Confirmed payment; replayed signed webhook

**Expected result**

"Enter workspace" after the restart; replayed webhook HTTP 200; exactly one paid period (payment history = 1)

---

### TC-WF01-ST11 — Main flow: the Platform Administrator schedules a subscription plan change

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-06` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Platform Administrator signed in

**Procedure**

1. Sign in as Platform Administrator and open Platform › Subscription plans.
2. Click "Edit Starter", change the description and click "Schedule change".
3. Click "Cancel scheduled change".

**Test data**

New description for Starter

**Expected result**

The current version stays unchanged and a "Scheduled change" (revision + 1) shows its effective date; cancelling removes it and the current plan terms are unchanged

---

### TC-WF01-ST12 — Alternative flow: the Platform Administrator suspends a workspace

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-06` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Workspace of ST09 active

**Procedure**

1. Open Workspace administration and suspend the workspace of ST09.
2. Sign in as its Organization Administrator and open Subscription.
3. The Platform Administrator restores the workspace.

**Test data**

suspended = true, then false

**Expected result**

"Suspended" shown and "Renew subscription" disabled; protected APIs HTTP 403; billing summary HTTP 200; renewal enabled again after restore

---

### TC-WF01-ST13 — Main flow: the Organization Administrator buys additional Employee seats

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-07` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Workspace of ST07 with an active subscription

**Procedure**

1. Sign in as the Organization Administrator and open Subscription.
2. Click "Buy extra seats", enter 2 and click "Calculate price".
3. Click "Create payment order"; payOS confirms the payment.

**Test data**

2 additional seats

**Expected result**

Quote for 2 seats with the days charged; after payment "Additional seats 2" in Current period seats

---

### TC-WF01-ST14 — Alternative flow: the Organization Administrator renews the subscription

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-07` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Workspace of ST10 with an active subscription

**Procedure**

1. Sign in as the Organization Administrator and open Subscription.
2. Click "Renew subscription", select Starter and create the payment order.
3. payOS confirms the payment; reload the subscription page.

**Test data**

Renewal plan Starter

**Expected result**

"Scheduled subscription period" shown; "Renew subscription" disabled; payment history = 2; current period end unchanged

---

### TC-WF01-ST15 — Main flow: the L&D Manager filters employees and opens a development profile

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-08` |
| Loại | Feature: main path |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

L&D Manager account; employee has chosen a target role

**Procedure**

1. Sign in as L&D Manager and open Employees.
2. Search for an unknown name, then reset the filters.
3. Open the employee development profile and its tabs.

**Test data**

Search "no-such-employee-zz"; development employee

**Expected result**

Only organization employees listed; "No employees match these filters" for an unmatched search; profile with skill gap, pathway, assessment and achievement tabs

---

### TC-WF01-ST16 — Exception flow: an Employee cannot open the L&D development report

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-08` |
| Loại | Feature: alternative flow |
| Level | System |
| Kỹ thuật | Use case testing |
| Auto / Manual | Auto |
| Test source | [EVIDENCE-WF01-system-tests.spec.ts](../../../../../frontend/system-tests/EVIDENCE-WF01-system-tests.spec.ts) |
| Round 1 | ✅ Passed (2026-12-04, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Employee account

**Procedure**

1. Sign in as Employee.
2. Request the L&D development report and open the L&D employee page.

**Test data**

Role = Employee

**Expected result**

GET /api/v1/ld/development/employees HTTP 403; no report rows shown

---

## 4. Evidence

- Video (16 ST liên tiếp): [TC-WF01-system-tests.webm](../../evidence/TC-WF01/videos/TC-WF01-system-tests.webm)
- Screenshots: [evidence/TC-WF01/screenshots](../../evidence/TC-WF01/screenshots) (`TC-WF01-STxx-*.png`)
- Kết quả Playwright: [run-log-2026-12-04.md](../../evidence/TC-WF01/run-log-2026-12-04.md)
