# WF-01 — API Integration Test Cases (16)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx) (sheet *Test Cases*) — file này phải khớp với workbook
- **Quy tắc kết quả:** Round 1 chỉ ghi kết quả của lần chạy thật; TC chưa chạy là *Pending*, không đánh Passed khi chưa có bằng chứng.

Mỗi feature có 2 API test: **input bị từ chối** (validation/rule) và **thiếu quyền** (CSRF, role, tổ chức khác).
Test gọi HTTP endpoint thật trên Spring Boot với PostgreSQL/Neo4j chạy bằng Testcontainers (cần Docker).
State transition `TR-WF01-01` (TC-WF01-STT01) được tách sang [State-Transitions](../State-Transitions/WF-01_State_Transition_Test_Cases.md).

**Tổng:** 16 TC — ✅ Passed 16 · ❌ Failed 0 · ⏳ Pending 0

## 1. Danh sách test case

| TC ID | Mô tả | Covers | Loại | Auto/Manual | Round 1 |
| :--- | :--- | :--- | :--- | :---: | :---: |
| [TC-WF01-IT01](#tc-wf01-it01--rejected-input-blank-organization-name-or-duplicate-email-cannot-create-or-overwrite-a-registration) | Rejected input: blank organization name or duplicate email cannot create or overwrite a registration | `FR-WF01-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT02](#tc-wf01-it02--missing-permission-a-registration-created-while-verification-was-bypassed-cannot-skip-real-email-and-mfa-proof) | Missing permission: a registration created while verification was bypassed cannot skip real email and MFA proof | `FR-WF01-01` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT03](#tc-wf01-it03--rejected-input-stale-plan-terms-or-a-reused-command-with-a-different-payload-is-refused) | Rejected input: stale plan terms or a reused command with a different payload is refused | `FR-WF01-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT04](#tc-wf01-it04--missing-permission-only-a-completed-registrant-may-read-the-plan-list-an-employee-cannot) | Missing permission: only a completed registrant may read the plan list; an employee cannot | `FR-WF01-02` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT05](#tc-wf01-it05--rejected-input-a-payment-with-mismatched-currency-cannot-activate-the-subscription) | Rejected input: a payment with mismatched currency cannot activate the subscription | `FR-WF01-03` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT06](#tc-wf01-it06--missing-permission-a-second-order-is-refused-while-one-is-pending-replacement-only-after-terminal-unpaid) | Missing permission: a second order is refused while one is pending; replacement only after terminal unpaid | `FR-WF01-03` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT07](#tc-wf01-it07--rejected-input-an-idle-restricted-session--10-minutes-cannot-read-the-onboarding-status) | Rejected input: an idle restricted session (> 10 minutes) cannot read the onboarding status | `FR-WF01-04` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT08](#tc-wf01-it08--missing-permission-another-browser-cannot-read-the-owners-onboarding-status) | Missing permission: another browser cannot read the owner's onboarding status | `FR-WF01-04` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT09](#tc-wf01-it09--rejected-input-an-invalid-organization-structure-file-is-rejected-with-its-sheet-row-and-column-no-account-is-created) | Rejected input: an invalid organization structure file is rejected with its sheet, row and column; no account is created | `FR-WF01-05` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT10](#tc-wf01-it10--exception-the-new-workspace-stays-provisioning-until-the-organization-structure-import-succeeds-a-failed-import-never-becomes-ready) | Exception: the new workspace stays PROVISIONING until the organization structure import succeeds; a failed import never becomes READY | `FR-WF01-05` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT11](#tc-wf01-it11--rejected-input-plan-edit-without-real-platform-passwordcsrf-is-refused-versions-are-preserved) | Rejected input: plan edit without real platform password/CSRF is refused; versions are preserved | `FR-WF01-06` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT12](#tc-wf01-it12--missing-permission-an-organization-administrator-cannot-use-platform-plan-routes) | Missing permission: an Organization Administrator cannot use platform plan routes | `FR-WF01-06` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT13](#tc-wf01-it13--rejected-input-seat-add-on-quoteorder-with-invalid-quantity-or-without-csrf-is-refused) | Rejected input: seat add-on quote/order with invalid quantity or without CSRF is refused | `FR-WF01-07` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT14](#tc-wf01-it14--missing-permission-an-administrator-cannot-change-members-of-another-organization) | Missing permission: an administrator cannot change members of another organization | `FR-WF01-07` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT15](#tc-wf01-it15--rejected-input-a-malformed-employee-id-is-refused) | Rejected input: a malformed employee id is refused | `FR-WF01-08` | Feature: exception or permission | Auto | ✅ Passed |
| [TC-WF01-IT16](#tc-wf01-it16--missing-permission-an-employee-cannot-read-the-ld-development-report) | Missing permission: an Employee cannot read the L&D development report | `FR-WF01-08` | Feature: exception or permission | Auto | ✅ Passed |

## 2. Cách chạy

```powershell
cd backend
.\mvnw.cmd -Dtest=RegistrationApiIntegrationTest,RegistrationPostgresIntegrationTest,PaymentOrderPostgresIntegrationTest,SubscriptionCatalogServiceTest,SubscriptionPlanApiIntegrationTest,EmployeeDevelopmentApiIntegrationTest test
```

## 3. Chi tiết test case

### TC-WF01-IT01 — Rejected input: blank organization name or duplicate email cannot create or overwrite a registration

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [RegistrationApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/RegistrationApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

No registration exists for the email

**Procedure**

RegistrationApiIntegrationTest.invalidInputAndDuplicateSignupNeverOverwriteStoredCredentials: POST /api/v1/registration as Guest

**Test data**

Organization name ''; then same email with another password

**Expected result**

HTTP 400 for blank name; HTTP 409 for duplicate; stored credentials unchanged (old password still signs in)

---

### TC-WF01-IT02 — Missing permission: a registration created while verification was bypassed cannot skip real email and MFA proof

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-01` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [RegistrationPostgresIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/repository/RegistrationPostgresIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Development registration with bypass exists

**Procedure**

RegistrationPostgresIntegrationTest.reenablingRequiresRealEmailAndMfaEvenForAnExistingFullBypassSession: POST /api/v1/registration/email/verify, /totp/setup, /totp/confirm after verification is re-enabled (service + PostgreSQL)

**Test data**

Registration created with email and MFA bypass; verification re-enabled

**Expected result**

Stage falls back to VERIFY_EMAIL; COMPLETE only after a real email code and TOTP; 10 recovery codes; bypass flags stored as false

---

### TC-WF01-IT03 — Rejected input: stale plan terms or a reused command with a different payload is refused

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Decision table |
| Auto / Manual | Auto |
| Test source | [PaymentOrderPostgresIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/repository/PaymentOrderPostgresIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Registered owner; plan version edited after page load

**Procedure**

PaymentOrderPostgresIntegrationTest.staleTermsWrongOwnerAndReusedCommandWithDifferentPayloadNeverCreateAnotherOrder: POST /api/v1/registration/subscription/orders (service + PostgreSQL)

**Test data**

Plan version superseded; same command id with different plan

**Expected result**

Rejected; no additional order is created

---

### TC-WF01-IT04 — Missing permission: only a completed registrant may read the plan list; an employee cannot

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-02` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [SubscriptionCatalogServiceTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/SubscriptionCatalogServiceTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Plans configured

**Procedure**

SubscriptionCatalogServiceTest.completedRegistrantCanReadWithoutWorkspaceButEmployeeCannot: GET /api/v1/registration/subscription/plans

**Test data**

Actor = Employee vs completed registrant

**Expected result**

Registrant reads plans; Employee is refused (FORBIDDEN)

---

### TC-WF01-IT05 — Rejected input: a payment with mismatched currency cannot activate the subscription

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [PaymentOrderPostgresIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/repository/PaymentOrderPostgresIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Pending payment order exists

**Procedure**

PaymentOrderPostgresIntegrationTest.mismatchedCurrencyCannotActivateAndLateReplacedPaymentIsAnException: POST /api/v1/payments/payos/webhook (service + PostgreSQL)

**Test data**

Currency ≠ VND; late payment for a replaced order

**Expected result**

Order not activated; late payment recorded as an exception

---

### TC-WF01-IT06 — Missing permission: a second order is refused while one is pending; replacement only after terminal unpaid

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-03` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [PaymentOrderPostgresIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/repository/PaymentOrderPostgresIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Owner has a pending order

**Procedure**

PaymentOrderPostgresIntegrationTest.differentCommandCannotDuplicatePendingOrderAndOnlyTerminalUnpaidAllowsReplacement: POST /api/v1/registration/subscription/orders twice

**Test data**

Different command id while order is PENDING

**Expected result**

Second order refused; replacement allowed only after CANCELLED/EXPIRED unpaid

---

### TC-WF01-IT07 — Rejected input: an idle restricted session (> 10 minutes) cannot read the onboarding status

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-04` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Boundary value |
| Auto / Manual | Auto |
| Test source | [RegistrationApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/RegistrationApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Registration in progress

**Procedure**

RegistrationApiIntegrationTest.restrictedSessionExpiresAfterTenIdleMinutesWithoutDeletingRegistration: GET /api/v1/registration/current after idle timeout

**Test data**

Session timeout 600 s; last access 601 s ago

**Expected result**

HTTP 401; after a new sign-in the same registration is shown at stage VERIFY_EMAIL (1 registration row kept)

---

### TC-WF01-IT08 — Missing permission: another browser cannot read the owner's onboarding status

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-04` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [RegistrationApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/RegistrationApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Owner registration exists

**Procedure**

RegistrationApiIntegrationTest.requiresCsrfAndDoesNotExposeOwnerDataToAnotherBrowser: GET /api/v1/registration/current, POST /email/resend as another browser

**Test data**

Outsider browser session; forged ?accountId=<owner> query

**Expected result**

HTTP 401 for the outsider without registration; with its own registration the outsider sees only its own data; owner data never exposed

---

### TC-WF01-IT09 — Rejected input: an invalid organization structure file is rejected with its sheet, row and column; no account is created

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-05` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [RegistrationApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/RegistrationApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Guest browser session

**Procedure**

RegistrationApiIntegrationTest.organizationStructureIsValidatedPubliclyWithCsrfAndInvalidFilesCreateNoAccount: POST /api/v1/registration/org-structure/validate; POST /api/v1/registration as Guest

**Test data**

No CSRF token; Levels sheet with two levels of rank 1; then a valid workbook

**Expected result**

HTTP 403 without CSRF; HTTP 400 with field organizationStructure and row error Levels / row 3 / Level rank; no account created; the valid workbook is stored with 5 nodes

---

### TC-WF01-IT10 — Exception: the new workspace stays PROVISIONING until the organization structure import succeeds; a failed import never becomes READY

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-05` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | State transition |
| Auto / Manual | Auto |
| Test source | [PaymentOrderPostgresIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/repository/PaymentOrderPostgresIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Paid registrations with and without a saved structure

**Procedure**

PaymentOrderPostgresIntegrationTest.organizationStructureKeepsWorkspaceProvisioningUntilTheImportSucceedsOrFails: Payment application, then organization structure import job (service + PostgreSQL)

**Test data**

Paid order with a saved structure; import fails twice; a registration without structure

**Expected result**

PROVISIONING until the import succeeds, then READY under its slug; the job is never claimed twice; after the last failed attempt setup is FAILED; without a structure the workspace is READY at once

---

### TC-WF01-IT11 — Rejected input: plan edit without real platform password/CSRF is refused; versions are preserved

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-06` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Decision table |
| Auto / Manual | Auto |
| Test source | [SubscriptionPlanApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/SubscriptionPlanApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Platform Administrator signed in

**Procedure**

SubscriptionPlanApiIntegrationTest.requiresRealPlatformPasswordAndCsrfThenPreservesVersionsAndPrivateMetadata: PUT /api/v1/platform/subscription-plans/{planId} as Platform Administrator

**Test data**

No CSRF; stale expectedVersionId; price 4900000.5 or "4900001"

**Expected result**

HTTP 403 without CSRF; a valid edit returns HTTP 200 as a scheduled change (current revision/terms unchanged, scheduled revision +1 with 21 seats and effectiveFrom set); HTTP 409 for a stale version; HTTP 400 for a non-integer price; the old version keeps its price

---

### TC-WF01-IT12 — Missing permission: an Organization Administrator cannot use platform plan routes

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-06` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [SubscriptionPlanApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/SubscriptionPlanApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Organization Administrator signed in

**Procedure**

SubscriptionPlanApiIntegrationTest.organizationAdministratorCannotEditPlatformPlansOrReadOtherOrganizationRoutes: GET /api/v1/platform/subscription-plans as Organization Administrator

**Test data**

Role = Organization Administrator; forged header X-User-Role: PLATFORM_ADMINISTRATOR

**Expected result**

HTTP 403 in both cases; other organization's plan route also HTTP 403

---

### TC-WF01-IT13 — Rejected input: seat add-on quote/order with invalid quantity or without CSRF is refused

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-07` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Boundary value |
| Auto / Manual | Auto |
| Test source | [SubscriptionPlanApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/SubscriptionPlanApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Organization Administrator, active subscription

**Procedure**

SubscriptionPlanApiIntegrationTest.seatAddonRoutesRequireTheOrganizationAdministratorCsrfAndValidInput: GET /api/v1/organizations/{orgId}/subscription/seat-addons/quote; POST .../seat-addons/orders

**Test data**

seats = 0 / 51; target = LATER; seats = 1.5; order without CSRF

**Expected result**

HTTP 400 for invalid quantity/target; HTTP 403 without CSRF; no order created

---

### TC-WF01-IT14 — Missing permission: an administrator cannot change members of another organization

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-07` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [SubscriptionPlanApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/SubscriptionPlanApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Two organizations exist

**Procedure**

SubscriptionPlanApiIntegrationTest.administratorCanUpdateOwnProfileButCannotChangeEmailOrAnotherOrganization: PUT /api/v1/organizations/{otherOrgId}/subscription/members/{id}/profile

**Test data**

Foreign organization member; signed-out browser; email change in body

**Expected result**

HTTP 403 for the other organization; HTTP 401 when signed out; email stays unchanged

---

### TC-WF01-IT15 — Rejected input: a malformed employee id is refused

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-08` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [EmployeeDevelopmentApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/EmployeeDevelopmentApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

L&D Manager signed in

**Procedure**

EmployeeDevelopmentApiIntegrationTest.employeeDetailRejectsANonUuidIdentifierWithASafeNoStore400BeforeAnyOrganizationRead: GET /api/v1/ld/development/employees/not-a-uuid as L&D Manager

**Test data**

accountId = 'not-a-uuid'

**Expected result**

HTTP 400 with Cache-Control no-store and a safe error body; no organization data is read

---

### TC-WF01-IT16 — Missing permission: an Employee cannot read the L&D development report

| Thuộc tính | Giá trị |
| :--- | :--- |
| Covers | `FR-WF01-08` |
| Loại | Feature: exception or permission |
| Level | Integration |
| Kỹ thuật | Equivalence partitioning |
| Auto / Manual | Auto |
| Test source | [EmployeeDevelopmentApiIntegrationTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/apis/EmployeeDevelopmentApiIntegrationTest.java) |
| Round 1 | ✅ Passed (2026-12-05, Đặng Minh Hoàng (local run)) |

**Pre-conditions**

Employee and L&D Manager signed in

**Procedure**

EmployeeDevelopmentApiIntegrationTest.employeeRoleIsForbiddenFromTheListAndDetailWhileTheLdManagerCanReadTheList: GET /api/v1/ld/development/employees and /employees/{id} as Employee, then as L&D Manager

**Test data**

Role = Employee vs L&D Manager

**Expected result**

HTTP 403 for the Employee on list and detail; HTTP 200 for the L&D Manager list

---
