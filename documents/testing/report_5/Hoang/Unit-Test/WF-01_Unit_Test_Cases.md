# WF-01 — Unit Test Cases (24)

- **Thành viên:** Đặng Minh Hoàng
- **Workflow:** `WF-01` — Organization Onboarding
- **Nguồn dữ liệu:** sheet *FR-WF01-01..FR-WF01-08* (mỗi chức năng một sheet, đặt tên theo Function ID) của [SEP490_Report5_Unit_Test_WF01_Hoang.xlsx](../SEP490_Report5_Unit_Test_WF01_Hoang.xlsx); TC ID liên kết sang [SEP490_Report5_Test_Cases_WF01_Hoang.xlsx](../SEP490_Report5_Test_Cases_WF01_Hoang.xlsx)
- **Cách đọc ma trận:** mỗi cột `UTCIDxx` là một unit test; ô **O** nghĩa là điều kiện/đầu vào/kết quả ở dòng đó áp dụng cho test đó. Type: **N** Normal, **B** Boundary, **A** Abnormal.
- **Quy tắc kết quả:** P/F chỉ ghi theo lần chạy thật (surefire); chưa chạy thì để trống.

## Tổng hợp

| Function | Function Name | Covers | Passed | Failed | Untested | N / A / B | Total |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| [FR-WF01-01](#fr-wf01-01--new-registrationfields--registrationfieldsvalidatepasswordpassword) | `new RegistrationFields(...) / RegistrationFields.validatePassword(password)` | `FR-WF01-01` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-02](#fr-wf01-02--new-planterms--billingcalendarendofperiodstart-months-anniversaryday) | `new PlanTerms(...) / BillingCalendar.endOfPeriod(start, months, anniversaryDay)` | `FR-WF01-02` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-03](#fr-wf01-03--payospaymentgatewaycreaterequest--verifywebhookpayload--paymentprocessorprocessnext) | `PayOsPaymentGateway.create(request) / verifyWebhook(payload) / PaymentProcessor.processNext()` | `FR-WF01-03` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-04](#fr-wf01-04--subscriptionaccesspolicypermitsactor-action-organizationid-workspaceready-suspended-paid) | `SubscriptionAccessPolicy.permits(actor, action, organizationId, workspaceReady, suspended, paid)` | `FR-WF01-04` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-05](#fr-wf01-05--organizationstructureimportervalidaterequest) | `OrganizationStructureImporter.validate(request)` | `FR-WF01-05` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-06](#fr-wf01-06--subscriptioncatalogserviceupdateplanid-expectedversionid-terms) | `SubscriptionCatalogService.update(planId, expectedVersionId, terms)` | `FR-WF01-06` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-07](#fr-wf01-07--seataddonpricingrateofplansamountseats-days--seataddonpricingvalidquantityseats) | `SeatAddonPricing.Rate.of(plans).amount(seats, days) / SeatAddonPricing.validQuantity(seats)` | `FR-WF01-07` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| [FR-WF01-08](#fr-wf01-08--employeedevelopmentreportserviceemployees--employeeaccountid) | `EmployeeDevelopmentReportService.employees() / employee(accountId)` | `FR-WF01-08` | 3 | 0 | 0 | 1 / 1 / 1 | 3 |
| **Tổng** | | | **24** | **0** | **0** | 8 / 8 / 8 | **24** |

## Cách chạy

```powershell
cd backend
.\mvnw.cmd -Dtest=RegistrationFieldsTest,SubscriptionPlanTest,PayOsPaymentGatewayTest,SubscriptionAccessPolicyTest,OrganizationStructureImporterTest,SubscriptionCatalogServiceTest,SeatAddonPricingTest,EmployeeDevelopmentReportServiceTest test
```

---

## FR-WF01-01 — new RegistrationFields(...) / RegistrationFields.validatePassword(password)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-01 | **Function Name** | `new RegistrationFields(...) / RegistrationFields.validatePassword(password)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-01; Register an organization | **Test file** | [RegistrationFieldsTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/entities/domain/RegistrationFieldsTest.java) |
| **Test requirement** | Organization and administrator details are trimmed and normalized; the slug and email are canonical; the password length is 12-128 characters and is not trimmed; required fields and a malformed email are rejected. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Guest is on the registration form; no account exists for the email | **O** | **O** | **O** |
|  | **organizationName** | | | | |
| | | '  Acme Learning  ' | **O** |  |  |
| | | 'Acme' |  |  | **O** |
| | | ' ' (blank) |  |  | **O** |
|  | **subdomain** | | | | |
| | | '  Acme-Team ' | **O** |  |  |
| | | null |  |  | **O** |
|  | **industry / headcount** | | | | |
| | | null / '' (not chosen) | **O** |  | **O** |
|  | **adminEmail** | | | | |
| | | ' Owner@Example.Test ' | **O** |  |  |
| | | '' |  |  | **O** |
| | | 'x' |  |  | **O** |
| | | 'x@@example.test' |  |  | **O** |
| | | '.x@example.test' |  |  | **O** |
| | | 'x..y@example.test' |  |  | **O** |
|  | **password** | | | | |
| | | '' (empty) |  | **O** |  |
| | | 11 characters |  | **O** |  |
| | | 12 characters |  | **O** |  |
| | | 128 characters |  | **O** |  |
| | | 129 characters |  | **O** |  |
| | | '  password  ' (12 characters incl. spaces) |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | RegistrationFields {organizationName = 'Acme Learning', subdomain = 'acme-team', industry = null, headcount = null, adminEmail = 'owner@example.test'} | **O** |  |  |
| | | void (validatePassword accepts 12, 128 and '  password  ' without trimming) |  | **O** |  |
|  | **Exception** | | | | |
| | | RegistrationFailure (field = password) |  | **O** |  |
| | | RegistrationFailure (field = adminEmail / organizationName) |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Use a password with 12-128 characters." |  | **O** |  |
| | | "Enter a valid email address (maximum 254 characters)." |  |  | **O** |
| | | "This field is required (maximum 200 characters)." |  |  | **O** |
|  | **State change** | | | | |
| | | None (value object; nothing is saved) | **O** | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT01 | TC-WF01-UT02 | TC-WF01-UT03 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT01`: `RegistrationFieldsTest.preservesOptionalNullsAndNormalizesIdentity`
- `UTCID02` / `TC-WF01-UT02`: `RegistrationFieldsTest.validatesPasswordAtBothBoundariesWithoutTrimming`
- `UTCID03` / `TC-WF01-UT03`: `RegistrationFieldsTest.rejectsInvalidEmailAndRequiredFields`

---

## FR-WF01-02 — new PlanTerms(...) / BillingCalendar.endOfPeriod(start, months, anniversaryDay)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-02 | **Function Name** | `new PlanTerms(...) / BillingCalendar.endOfPeriod(start, months, anniversaryDay)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-02; Select a subscription | **Test file** | [SubscriptionPlanTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/entities/domain/SubscriptionPlanTest.java) |
| **Test requirement** | A plan version keeps every approved commercial field (name, VND price, calendar-month duration, Employee seats); invalid terms are rejected; the paid period ends on the calendar anniversary (end-of-month clamped). | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Plan terms come from approved values (no client-controlled terms) | **O** |  | **O** |
| | | Billing calendar zone Asia/Ho_Chi_Minh |  | **O** |  |
|  | **name** | | | | |
| | | ' Starter ' | **O** |  |  |
| | | null |  |  | **O** |
|  | **description** | | | | |
| | | ' Organization workspace subscription for up to 20 Employee seats. ' | **O** |  |  |
| | | ' ' (blank) |  |  | **O** |
|  | **priceVnd** | | | | |
| | | 4,900,000 | **O** |  |  |
| | | 0 |  |  | **O** |
| | | Long.MAX_VALUE |  |  | **O** |
|  | **currency** | | | | |
| | | VND | **O** |  |  |
| | | USD |  |  | **O** |
|  | **durationMonths** | | | | |
| | | 1 | **O** | **O** |  |
| | | 0 |  |  | **O** |
|  | **employeeSeats** | | | | |
| | | 20 | **O** |  |  |
| | | 0 |  |  | **O** |
|  | **start (UTC)** | | | | |
| | | 2024-01-31T02:00:00Z (leap year) |  | **O** |  |
| | | 2025-01-31T02:00:00Z |  | **O** |  |
|  | **anniversaryDay** | | | | |
| | | 31 |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | PlanTerms {name = 'Starter', description = 'Organization workspace subscription for up to 20 Employee seats.', priceVnd = 4900000, currency = 'VND', durationMonths = 1, employeeSeats = 20} | **O** |  |  |
| | | 2024-02-29T02:00:00Z |  | **O** |  |
| | | 2025-02-28T02:00:00Z |  | **O** |  |
| | | 2024-03-31T02:00:00Z / 2025-03-31T02:00:00Z (next period) |  | **O** |  |
|  | **Exception** | | | | |
| | | SubscriptionFailure (INVALID_INPUT) |  |  | **O** |
|  | **Log / message** | | | | |
| | | "Only VND subscription prices are supported." |  |  | **O** |
| | | "Enter a positive, exactly representable whole VND amount." |  |  | **O** |
| | | "Duration must be a positive number of calendar months." |  |  | **O** |
| | | "Employee-seat allocation must be a positive whole number." |  |  | **O** |
| | | "This field is required." |  |  | **O** |
|  | **State change** | | | | |
| | | None (value object / pure calculation) | **O** | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT04 | TC-WF01-UT05 | TC-WF01-UT06 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT04`: `SubscriptionPlanTest.retainsEveryApprovedCommercialField`
- `UTCID02` / `TC-WF01-UT05`: `SubscriptionPlanTest.preservesJanuaryAnniversaryAcrossLeapAndNonLeapFebruary`
- `UTCID03` / `TC-WF01-UT06`: `SubscriptionPlanTest.rejectsUnsupportedCurrencyMissingTextAndInvalidNumbers`

---

## FR-WF01-03 — PayOsPaymentGateway.create(request) / verifyWebhook(payload) / PaymentProcessor.processNext()

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-03 | **Function Name** | `PayOsPaymentGateway.create(request) / verifyWebhook(payload) / PaymentProcessor.processNext()` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-03; Pay for a subscription | **Test file** | [PayOsPaymentGatewayTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/helper/PayOsPaymentGatewayTest.java) |
| **Test requirement** | Checkout is accepted only from a matching signed provider response; an unknown link is created only while unexpired; a webhook with a tampered signature is rejected. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Owner-bound payment order 123 with trusted Starter terms (4,900,000 VND) | **O** | **O** | **O** |
| | | Provider query answers code 101 "Payment link does not exist"; clock 2026-10-26T11:00:00Z |  | **O** |  |
|  | **CreateRequest** | | | | |
| | | orderCode 123, amount 4,900,000, item 'Starter', expiry now + 1800 s | **O** |  |  |
|  | **signed provider response** | | | | |
| | | amount 4,900,000, status PENDING | **O** |  |  |
| | | amount changed to 1 | **O** |  |  |
|  | **secondsToExpiry / link** | | | | |
| | | 1800 / unknown link |  | **O** |  |
| | | 0 / unknown link |  | **O** |  |
| | | -1 / unknown link |  | **O** |  |
| | | 1800 / known link 'link-123' |  | **O** |  |
|  | **webhook payload** | | | | |
| | | signed: order 123, 4,900,000 VND, PAID, reference 'transfer-123' |  |  | **O** |
| | | same signature, amount changed to 1 |  |  | **O** |
| **Confirm** | **Return** | | | | |
| | | Observation {status = 'PENDING', currency = 'VND', paidAmount = null} | **O** |  |  |
| | | true (processNext handled one work item) |  | **O** |  |
| | | Observation {orderCode = 123, paymentLinkId = 'link-123', amount = 4900000, currency = 'VND', status = 'PAID', reference = 'transfer-123', providerPaidAt = 2026-10-22T12:00:00Z} |  |  | **O** |
|  | **Exception** | | | | |
| | | SubscriptionFailure (PAYMENT_EXCEPTION) | **O** |  |  |
| | | SubscriptionFailure (INVALID_INPUT) |  |  | **O** |
|  | **Log / message** | | | | |
|  | **State change** | | | | |
| | | Request sent: description 'STA000123', item Starter x 1, price 4,900,000 | **O** |  |  |
| | | 1800 s + unknown link: GET then POST /v2/payment-requests; observation recorded; work finished |  | **O** |  |
| | | 0 s, -1 s or known link: only GET; nothing recorded; work retried as PROVIDER_UNAVAILABLE |  | **O** |  |
| | | Tampered webhook: no provider call (calls = 0) |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT07 | TC-WF01-UT08 | TC-WF01-UT09 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT07`: `PayOsPaymentGatewayTest.createsOnlyFromMatchingSignedProviderResponse`
- `UTCID02` / `TC-WF01-UT08`: `PayOsPaymentGatewayTest.processorCreatesFromRealSdkMissingResponseOnlyForUnexpiredUnknownLink`
- `UTCID03` / `TC-WF01-UT09`: `PayOsPaymentGatewayTest.verifiesRealSdkWebhookSignatureAndRejectsTampering`

---

## FR-WF01-04 — SubscriptionAccessPolicy.permits(actor, action, organizationId, workspaceReady, suspended, paid)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-04 | **Function Name** | `SubscriptionAccessPolicy.permits(actor, action, organizationId, workspaceReady, suspended, paid)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-04; Track onboarding and access the workspace | **Test file** | [SubscriptionAccessPolicyTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/entities/domain/SubscriptionAccessPolicyTest.java) |
| **Test requirement** | Workspace entry is permitted only to an active READY member with a paid, unsuspended period; administrators additionally need MFA assurance. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Organization workspace exists (organizationId = own organization) | **O** | **O** | **O** |
|  | **actor** | | | | |
| | | Employee, active account and membership, no MFA | **O** | **O** |  |
| | | null |  | **O** |  |
| | | Employee, inactive account |  | **O** |  |
| | | Employee, inactive membership |  | **O** |  |
| | | Employee + Organization Administrator, no MFA |  |  | **O** |
| | | Platform Administrator (no organization) |  |  | **O** |
|  | **action** | | | | |
| | | WORKSPACE | **O** | **O** | **O** |
| | | BILLING_READ | **O** |  |  |
| | | RENEW | **O** |  |  |
| | | every Action value |  |  | **O** |
| | | PLAN_CONFIGURATION |  |  | **O** |
| | | SUSPENSION |  |  | **O** |
|  | **organizationId** | | | | |
| | | own organization | **O** | **O** | **O** |
| | | another organization | **O** |  |  |
| | | null |  |  | **O** |
|  | **workspaceReady / suspended / paid** | | | | |
| | | true / false / true | **O** | **O** | **O** |
| | | true / false / false (unpaid) | **O** |  |  |
| | | true / true / true (suspended) | **O** |  |  |
| | | false / false / true (not READY) |  | **O** |  |
| | | false / false / false |  |  | **O** |
| | | false / true / false |  |  | **O** |
| **Confirm** | **Return** | | | | |
| | | true | **O** |  | **O** |
| | | false | **O** | **O** | **O** |
|  | **Exception** | | | | |
|  | **Log / message** | | | | |
|  | **State change** | | | | |
| | | None (pure policy check) | **O** | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT10 | TC-WF01-UT11 | TC-WF01-UT12 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT10`: `SubscriptionAccessPolicyTest.employeeNeedsPaidUnsuspendedMembershipButNotMfa`
- `UTCID02` / `TC-WF01-UT11`: `SubscriptionAccessPolicyTest.missingInactiveAndNotReadyActorsAreDenied`
- `UTCID03` / `TC-WF01-UT12`: `SubscriptionAccessPolicyTest.administratorRoleCannotInheritPasswordOnlyEmployeeAuthority`

---

## FR-WF01-05 — OrganizationStructureImporter.validate(request)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-05 | **Function Name** | `OrganizationStructureImporter.validate(request)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-05; Provision organization workspaces | **Test file** | [OrganizationStructureImporterTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/OrganizationStructureImporterTest.java) |
| **Test requirement** | The organization structure workbook imported into the new workspace (Departments, Job positions, Roles, Levels) is linked by case-insensitive codes and levels are ordered by rank; the workbook must not be empty and each sheet has at most 500 rows; duplicate codes, unknown references and duplicate levels are reported per sheet/row/column. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Guest uploads an organization structure workbook during registration; it is applied when the workspace is provisioned | **O** | **O** | **O** |
|  | **Departments sheet** | | | | |
| | | ENG | **O** | **O** |  |
| | | ENG; eng (duplicate) |  |  | **O** |
| | | null (empty workbook) |  | **O** |  |
|  | **Job positions sheet** | | | | |
| | | eng > DEV | **O** |  |  |
| | | ENG > DEV |  | **O** |  |
| | | ENG > DEV; HR > REC (unknown department); ENG > dev (duplicate) |  |  | **O** |
| | | [] (empty workbook) |  | **O** |  |
|  | **Roles sheet** | | | | |
| | | dev > BE | **O** |  |  |
| | | DEV > BE |  | **O** |  |
| | | DEV > BE; OPS > SRE (unknown job); DEV > be (duplicate) |  |  | **O** |
|  | **Levels sheet** | | | | |
| | | be Senior rank 2.0; BE Junior rank 1 | **O** |  |  |
| | | 501 rows (MAX_ROWS + 1) |  | **O** |  |
| | | 99 rows, ranks 1..99 |  | **O** |  |
| | | BE Junior 1; BE junior 2; BE Senior 1; X Lead 3 |  |  | **O** |
| **Confirm** | **Return** | | | | |
| | | OrganizationStructure: ENG > DEV > BE, levels {L1:Junior:1, L2:Senior:2} | **O** |  |  |
| | | OrganizationStructure with levelCount = 99 |  | **O** |  |
|  | **Exception** | | | | |
| | | OrganizationStructureInvalid |  | **O** | **O** |
|  | **Log / message** | | | | |
| | | Empty workbook: 1 error with sheet = null |  | **O** |  |
| | | Levels: "... at most 500 ..." |  | **O** |  |
| | | 8 errors at Departments:3, Job positions:3, Job positions:4, Roles:3, Roles:4, Levels:3, Levels:4, Levels:5 |  |  | **O** |
| | | "Department code HR is not defined in the Departments sheet." |  |  | **O** |
| | | "... already used by level "Junior" in row 2" |  |  | **O** |
|  | **State change** | | | | |
| | | None (validation only; nothing is stored) | **O** | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT13 | TC-WF01-UT14 | TC-WF01-UT15 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT13`: `OrganizationStructureImporterTest.linksSheetsByCaseInsensitiveCodeAndOrdersLevelsByRank`
- `UTCID02` / `TC-WF01-UT14`: `OrganizationStructureImporterTest.wholeWorkbookAndPerSheetLimitsAreEnforced`
- `UTCID03` / `TC-WF01-UT15`: `OrganizationStructureImporterTest.rejectsDuplicateCodesUnknownReferencesAndDuplicateLevels`

---

## FR-WF01-06 — SubscriptionCatalogService.update(planId, expectedVersionId, terms)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-06 | **Function Name** | `SubscriptionCatalogService.update(planId, expectedVersionId, terms)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-06; Manage Platform Organizations, Subscriptions & Monitoring | **Test file** | [SubscriptionCatalogServiceTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/SubscriptionCatalogServiceTest.java) |
| **Test requirement** | Only a Platform Administrator may edit a plan; an edit takes effect from the first day of the next calendar month (Asia/Ho_Chi_Minh), also across year end. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Plan and its current version exist (plan store mocked) | **O** | **O** | **O** |
| | | terms = Starter, 4,900,000 VND, 1 month, 20 seats | **O** | **O** | **O** |
|  | **actor** | | | | |
| | | Platform Administrator, password only (no MFA) | **O** |  |  |
| | | Platform Administrator with MFA |  | **O** |  |
| | | each organization role (Organization Administrator, Employee, ...) |  |  | **O** |
|  | **clock (UTC = local Asia/Ho_Chi_Minh)** | | | | |
| | | 2026-10-22T12:00Z = 22 Oct 19:00 | **O** |  | **O** |
| | | 2026-12-31T16:30Z = 31 Dec 23:30 |  | **O** |  |
| | | 2026-12-31T17:30Z = 1 Jan 2027 00:30 |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | SubscriptionPlan returned by the plan store (current version unchanged; change scheduled) | **O** | **O** |  |
|  | **Exception** | | | | |
| | | SubscriptionFailure (FORBIDDEN) |  |  | **O** |
|  | **Log / message** | | | | |
|  | **State change** | | | | |
| | | store.update(..., effectiveFrom = 2026-10-31T17:00Z = 1 Nov 2026 00:00 local) | **O** |  |  |
| | | store.update(..., effectiveFrom = 2026-12-31T17:00Z = 1 Jan 2027 00:00 local) |  | **O** |  |
| | | store.update(..., effectiveFrom = 2027-01-31T17:00Z = 1 Feb 2027 00:00 local) |  | **O** |  |
| | | No plan store interaction |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT16 | TC-WF01-UT17 | TC-WF01-UT18 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT16`: `SubscriptionCatalogServiceTest.passwordAuthenticatedPlatformAdministratorSchedulesEditForFirstDayOfNextMonth`
- `UTCID02` / `TC-WF01-UT17`: `SubscriptionCatalogServiceTest.editOnLastLocalDayOfMonthAndYearTakesEffectNextCalendarMonth`
- `UTCID03` / `TC-WF01-UT18`: `SubscriptionCatalogServiceTest.organizationRolesCannotEditPlatformPlans`

---

## FR-WF01-07 — SeatAddonPricing.Rate.of(plans).amount(seats, days) / SeatAddonPricing.validQuantity(seats)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-07 | **Function Name** | `SeatAddonPricing.Rate.of(plans).amount(seats, days) / SeatAddonPricing.validQuantity(seats)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-07; Manage Organization Users, Departments & Subscriptions | **Test file** | [SeatAddonPricingTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/entities/domain/SeatAddonPricingTest.java) |
| **Test requirement** | Additional Employee seats cost the average plan price / average seats / average days per seat-day, rounded up once with a minimum of 1 VND; quantity is 1-50 seats. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Organization has an active paid period | **O** | **O** | **O** |
|  | **plans (price VND / months / seats)** | | | | |
| | | 4,900 / 1 / 20; 12,250 / 1 / 50; 24,500 / 1 / 200 | **O** |  |  |
| | | 3,000 / 1 / 10; 9,000 / 2 / 30 |  |  | **O** |
| | | 1 / 1 / 1,000 |  |  | **O** |
| | | [] (empty) |  |  | **O** |
|  | **seats** | | | | |
| | | 0 |  | **O** | **O** |
| | | 1 | **O** | **O** | **O** |
| | | 3 | **O** |  |  |
| | | 50 |  | **O** |  |
| | | 51 |  | **O** |  |
|  | **days** | | | | |
| | | 1 | **O** |  | **O** |
| | | 3 |  |  | **O** |
| | | 10 | **O** |  |  |
| | | 30 | **O** |  |  |
| **Confirm** | **Return** | | | | |
| | | dailyVnd = 5.14 | **O** |  |  |
| | | 155 (3 seats x 10 days) | **O** |  |  |
| | | 463 (3 seats x 30 days) | **O** |  |  |
| | | 6 (1 seat x 1 day) | **O** |  |  |
| | | true (seats = 1, 50) |  | **O** |  |
| | | false (seats = 0, 51) |  | **O** |  |
| | | dailyVnd = 6.67 |  |  | **O** |
| | | 20 (1 seat x 3 days) |  |  | **O** |
| | | 7 (1 seat x 1 day) |  |  | **O** |
| | | 1 (minimum 1 VND) |  |  | **O** |
|  | **Exception** | | | | |
| | | IllegalArgumentException |  |  | **O** |
|  | **Log / message** | | | | |
| | | "No subscription plans to price seats." |  |  | **O** |
| | | "Invalid seat quantity or days." |  |  | **O** |
|  | **State change** | | | | |
| | | None (pure pricing; no order is created) | **O** | **O** | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT19 | TC-WF01-UT20 | TC-WF01-UT21 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT19`: `SeatAddonPricingTest.dailyRateIsAveragePriceOverAverageSeatsOverAverageDays`
- `UTCID02` / `TC-WF01-UT20`: `SeatAddonPricingTest.quantityIsLimitedToOneThroughFiftySeats`
- `UTCID03` / `TC-WF01-UT21`: `SeatAddonPricingTest.averagesPlanLengthsAndRoundsTheTotalUpOnceWithAMinimumOfOneVnd`

---

## FR-WF01-08 — EmployeeDevelopmentReportService.employees() / employee(accountId)

| | | | |
| :--- | :--- | :--- | :--- |
| **Function Code** | FR-WF01-08 | **Function Name** | `EmployeeDevelopmentReportService.employees() / employee(accountId)` |
| **Created By** | Đặng Minh Hoàng | **Executed By** | Đặng Minh Hoàng |
| **Covers** | FR-WF01-08; Monitor employee development | **Test file** | [EmployeeDevelopmentReportServiceTest.java](../../../../../backend/src/test/java/com/adaptlearngraph/services/EmployeeDevelopmentReportServiceTest.java) |
| **Test requirement** | An L&D Manager sees only employees of the own organization with aggregated progress; unreadable sections are reported explicitly, never fabricated; an unknown or non-employee account is not found. | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| :---: | :---: | :---: | :---: | :---: |
| 3 | 0 | 0 | 1 / 1 / 1 | 3 |

| | | | UTCID01 | UTCID02 | UTCID03 |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Condition** | **Precondition** | | | | |
| | | Actor is an L&D Manager of the organization | **O** | **O** | **O** |
| | | Members: Ana (EMPLOYEE), Ben (EMPLOYEE), Chen (DOMAIN_EXPERT) | **O** | **O** | **O** |
|  | **accountId** | | | | |
| | | none (employees() list) | **O** |  |  |
| | | Ana |  | **O** |  |
| | | random unknown UUID |  |  | **O** |
| | | Chen (Domain Expert) |  |  | **O** |
|  | **report data** | | | | |
| | | Ana: 4 required / 3 fulfilled steps, 2 finalized attempts, 5 of 6 groups, 3 modules | **O** |  |  |
| | | Ben: no report data | **O** |  |  |
| | | Ana: no target selected |  | **O** |  |
| | | Ana: pathway read fails PATHWAY_REVISION_INTEGRITY_FAILURE (503) |  | **O** |  |
| | | Ana: no assessment attempts |  | **O** |  |
| **Confirm** | **Return** | | | | |
| | | employees = {Ana, Ben} (Chen excluded) | **O** |  |  |
| | | Ana: Engineering / Developer, fulfilledSteps = 3, passedGroups = 5, completedModules = 3, lastActivityAt = 2026-11-02 | **O** |  |  |
| | | Ben: pathway = null, attempts = 0, target = null | **O** |  |  |
| | | competency = {data = null, unavailableCode = TARGET_NOT_SELECTED} |  | **O** |  |
| | | pathway = {data = null, unavailableCode = PATHWAY_REVISION_INTEGRITY_FAILURE} |  | **O** |  |
| | | assessments = {} (empty) |  | **O** |  |
|  | **Exception** | | | | |
| | | InitialPathwayFailure |  |  | **O** |
|  | **Log / message** | | | | |
| | | "EMPLOYEE_NOT_FOUND" |  |  | **O** |
|  | **State change** | | | | |
| | | Read only: no role selection transaction | **O** |  |  |
| | | Admission service and groups are not read |  | **O** |  |
| | | Pathways, admission and attempts are not read |  |  | **O** |
| **Result** | **Type (N / A / B)** | | N | B | A |
| | **Passed / Failed** | | P | P | P |
| | **Executed Date** | | 2026-12-05 | 2026-12-05 | 2026-12-05 |
| | **Defect ID** | |  |  |  |
| | **TC ID** | | TC-WF01-UT22 | TC-WF01-UT23 | TC-WF01-UT24 |

**Test method trong repo**

- `UTCID01` / `TC-WF01-UT22`: `EmployeeDevelopmentReportServiceTest.listsOnlyEmployeesOfTheManagersOrganizationWithAggregatedProgress`
- `UTCID02` / `TC-WF01-UT23`: `EmployeeDevelopmentReportServiceTest.unreadableSectionsAreReportedExplicitlyInsteadOfFabricated`
- `UTCID03` / `TC-WF01-UT24`: `EmployeeDevelopmentReportServiceTest.unknownOrNonEmployeeAccountIsNotFoundWithoutReadingLearnerOwners`
