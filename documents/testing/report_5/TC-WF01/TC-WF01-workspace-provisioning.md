# Workspace Provisioning – Test Cases

| Item | Value |
| --- | --- |
| Feature | Workspace Provisioning |
| Test requirement | Verify that a paid registration receives a ready workspace with its System Administrator, subscription plan and organization structure |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F13` – `TC-WF01-F15` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F13-01` – `UT-WF01-F13-06` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F13 | Verify that the system creates the workspace and the System Administrator account after the plan is paid. | 1. On the subscription plans page, click **Select Starter**.<br>2. In **Confirm purchase terms**, click **Create payment order**.<br>3. Pay 4.900 VND on the payOS checkout.<br>4. Wait until **Workspace readiness** shows **Workspace ready**.<br>5. Open the sign-in page (`/login`).<br>6. Fill **Email**: `owner.acme@example.test`.<br>7. Fill **Password**: `Str0ngPassphrase!`.<br>8. Click **Sign in**.<br>9. Fill **Authenticator code** with the current six-digit code from the authenticator app.<br>10. Click **Verify**. | - **Workspace readiness** shows **Workspace ready** after the payment.<br>- The System Administrator is signed in and redirected to `/workspace/acme-learning/admin/dashboard`. | - Application, mail server and payOS checkout are running; the payOS webhook is registered.<br>- The Starter plan (20 seats, 1 month, 4.900 VND) is available.<br>- A registration exists for Business name `Acme Learning` (Workspace address `acme-learning`) with System Administrator `owner.acme@example.test`, password `Str0ngPassphrase!`; its email is verified, an authenticator is enrolled and the recovery codes are saved.<br>- No plan has been purchased for this registration and the browser is signed in to it on the subscription plans page (`/guest/plans`).<br>- The authenticator app is on a device with a synchronized clock. |
| TC-WF01-F14 | Verify that the system applies the paid subscription plan to the new workspace. | 1. On the subscription plans page, click **Select Starter**.<br>2. In **Confirm purchase terms**, click **Create payment order**.<br>3. Pay 4.900 VND on the payOS checkout and note the payment date.<br>4. Wait until **Workspace readiness** shows **Workspace ready**.<br>5. Open `/login`, fill **Email**: `owner.beta@example.test`, **Password**: `Str0ngPassphrase!` and click **Sign in**.<br>6. Fill **Authenticator code** with the current code from the authenticator app and click **Verify**.<br>7. In the sidebar, click **Subscription**.<br>8. Review **Current plan**, **Current subscription period** and **Used / allocated seats**. | - **Current plan** shows **Starter**, 1 calendar month.<br>- **Current subscription period** starts on the payment date and ends on the same day of the next month (Asia/Ho_Chi_Minh).<br>- **Used / allocated seats** shows `0 / 20`. | - Application, mail server and payOS checkout are running; the payOS webhook is registered.<br>- The Starter plan (20 seats, 1 month, 4.900 VND) is available.<br>- A registration exists for Business name `Beta Academy` (Workspace address `beta-academy`) with System Administrator `owner.beta@example.test`, password `Str0ngPassphrase!`; its email is verified, an authenticator is enrolled and the recovery codes are saved.<br>- No plan has been purchased for this registration and the browser is signed in to it on the subscription plans page (`/guest/plans`).<br>- The authenticator app is on a device with a synchronized clock. |
| TC-WF01-F15 | Verify that the system imports the organization structure from registration into the new workspace. | 1. Open the **Register** page (`/guest/register`).<br>2. In **Business details**, fill **Business name**: `Gamma Labs`, select **Country**: `Vietnam` and **Industry**: `Financial technology`.<br>3. Click **Import structure**, click **Upload workbook (.xlsx)**, select `gamma-structure.xlsx` and click **Apply structure**.<br>4. Click **Continue to account**.<br>5. Fill **Full name**: `QA Admin`, **Login email**: `hoangsusp@gmail.com`, **Phone number**: `+84 901 234 567`, **Password** and **Confirm Password**: `Str0ngPassphrase!`, tick **I agree to the Terms of Use and Privacy Policy** and click **Create account**.<br>6. Fill **Email verification code** from the received email and click **Verify email**.<br>7. Click **Set up authenticator**, scan the QR code, fill **Authenticator code**, click **Confirm authenticator**, then click **I have saved my recovery codes**.<br>8. Click **Continue to subscription plans**, click **Select Starter**, then **Create payment order**.<br>9. Pay 4.900 VND on the payOS checkout and wait until **Workspace readiness** shows **Workspace ready**.<br>10. Sign in at `/login` with `hoangsusp@gmail.com` / `Str0ngPassphrase!` and the authenticator code.<br>11. In the sidebar, click **Departments** and review the list. | - The department list shows `Engineering` and `Human Resources` from the workbook.<br>- **Workspace ready** appears only after the structure has been imported. | - Application, mail server and payOS checkout are running; the payOS webhook is registered.<br>- The Starter plan (20 seats, 1 month, 4.900 VND) is available.<br>- `hoangsusp@gmail.com` and the workspace address `gamma-labs` are not already used; the browser has no active registration session.<br>- `gamma-structure.xlsx` is the downloaded template filled with: Departments `ENG` Engineering, `HR` Human Resources; Job positions `ENG`/`DEV` Developer, `HR`/`REC` Recruiter; Roles `DEV`/`BE` Backend Engineer, `REC`/`TA` Talent Acquisition; Levels `BE` Junior 1, `TA` Junior 1 (all descriptions and scopes filled).<br>- An authenticator app is installed on a device with a synchronized clock. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F13 – Create workspace and System Administrator | `UT-WF01-F13-01`, `UT-WF01-F13-02` |
| TC-WF01-F14 – Apply subscription | `UT-WF01-F13-03`, `UT-WF01-F13-04` |
| TC-WF01-F15 – Import organization structure | `UT-WF01-F13-05`, `UT-WF01-F13-06` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F13-01](#ut-wf01-f13-01--provision-workspace-and-system-administrator-membership) | Provision workspace and System Administrator membership | Verify that after the first plan payment is confirmed, the organization, its workspace and the System Administrator membership are created once, and that an unfinished or mismatched registration is never turned into a workspace. | The organization has completed registration and its plan payment has been confirmed. | `JpaPaymentProcessingStore` | `provision()` | 10 | 2 | 5 | 3 |
| [UT-WF01-F13-02](#ut-wf01-f13-02--sign-in-system-administrator-to-the-workspace) | Sign in System Administrator to the workspace | Verify that the System Administrator can sign in only with the correct email and password when the workspace is ready, is then asked for the authenticator code, and is temporarily blocked after repeated wrong passwords. | The System Administrator account exists. | `WorkspaceAuthenticationService` | `signIn()` | 13 | 2 | 6 | 5 |
| [UT-WF01-F13-03](#ut-wf01-f13-03--apply-paid-subscription-period) | Apply paid subscription period | Verify that a confirmed payment adds a subscription period with the correct start and end dates to the workspace, continues a running period on renewal, and is held back when the workspace has more users than the plan allows or the payment is not confirmed. | The organization workspace exists and its plan payment has been confirmed. | `JpaPaymentProcessingStore` | `apply()` | 13 | 3 | 5 | 5 |
| [UT-WF01-F13-04](#ut-wf01-f13-04--calculate-subscription-period-end) | Calculate subscription period end | Verify that a subscription period ends on the same day of the month after the paid number of months in Vietnam time, falls back to the last day of shorter months, and rejects invalid durations or dates. | None | `BillingCalendar` | `endOfPeriod()` | 13 | 3 | 4 | 6 |
| [UT-WF01-F13-05](#ut-wf01-f13-05--validate-organization-structure-workbook) | Validate organization structure workbook | Verify that an organization structure file is accepted only when every department, job position, role and level is filled in, correctly linked and within the limits, and that every problem is reported with its sheet and row. | None | `OrganizationStructureImporter` | `validate()` | 13 | 2 | 7 | 4 |
| [UT-WF01-F13-06](#ut-wf01-f13-06--import-organization-structure-into-the-workspace) | Import organization structure into the workspace | Verify that the organization structure imported at registration is written into the new workspace, retried with a growing delay after a temporary failure, and marked as failed after 5 unsuccessful attempts. | A workspace has been created for an organization that imported its structure at registration. | `WorkspaceCatalogImportWorker` | `processNext()` | 10 | 2 | 3 | 5 |
| **Total** | | | | | | **72** | 14 | 30 | 28 |

### 2.3 Unit Test Specifications

#### UT-WF01-F13-01 – Provision workspace and System Administrator membership

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-01 |
| Function Name | Provision workspace and System Administrator membership |
| Class Name | `JpaPaymentProcessingStore` |
| Method Signature | `private UUID provision(PaymentOrder order, Instant now)` – exercised through `public void apply(UUID orderId, Instant now)` |
| Test Class | `JpaPaymentProcessingStoreTest` |
| Test Requirement | Verify that after the first plan payment is confirmed, the organization, its workspace and the System Administrator membership are created once, and that an unfinished or mismatched registration is never turned into a workspace. |
| Created By | |
| Executed By | |
| Lines of Code | 23 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 | 5 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T03:00:00Z | O | O | O | O | O | O | O | O | O | O |
|  |  | payOS payments, email verification and MFA are enabled | O | O | O | O | O | O | O | O | O | O |
|  |  | Order order-1: plan Starter (20 seats, 1 month), payment intent intent-1, registration reg-acme, owner account-owner | O | O | O | O | O | O | O | O | O | O |
|  |  | Order order-1 is paid and not yet linked to an organization | O | O | O | O | O | O |  |  | O | O |
|  |  | Order order-1 is paid and already linked to organization org-existing |  |  |  |  |  |  | O |  |  |  |
|  |  | Order order-1 is not yet linked to an organization and its payment is still pending |  |  |  |  |  |  |  | O |  |  |
|  |  | Payment intent intent-1 is open | O | O | O | O | O | O | O | O |  | O |
|  |  | Payment intent intent-1 has already been applied |  |  |  |  |  |  |  |  | O |  |
|  |  | No workspace exists yet for registration reg-acme | O | O |  | O | O | O |  |  |  | O |
|  |  | Workspace already provisioned for registration reg-acme (organization org-acme) |  |  | O |  |  |  |  |  |  |  |
|  |  | Registration reg-acme completed: "Acme Learning", slug acme-learning, owner account-owner | O | O |  |  |  |  |  |  |  | O |
|  |  | Registration reg-acme of account-owner ("Acme Learning", acme-learning) is still waiting for MFA setup |  |  |  | O |  |  |  |  |  |  |
|  |  | Registration reg-acme completed but belongs to account-other, not the order owner |  |  |  |  | O |  |  |  |  |  |
|  |  | Registration reg-acme cannot be found |  |  |  |  |  | O |  |  |  |  |
|  |  | No organization structure was imported during registration reg-acme | O |  |  |  |  |  |  |  |  |  |
|  |  | An organization structure was imported during registration reg-acme |  | O |  |  |  |  |  |  |  |  |
|  |  | Saving the new organization fails with a data conflict |  |  |  |  |  |  |  |  |  | O |
|  |  | Organization has subscription subscription-1, uses 0 seats and has no previous period | O | O | O |  |  |  | O |  |  |  |
|  | **orderId** | `"order-1"` | O | O | O | O | O | O | O | O | O | O |
|  | **now** | `2026-12-02T03:00:00Z` | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | void | O | O | O |  |  |  | O | O | O |  |
|  | **Exception** | None | O | O | O |  |  |  | O | O | O |  |
|  |  | `IllegalStateException` |  |  |  | O | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `SERVICE_UNAVAILABLE` |  |  |  |  |  | O |  |  |  | O |
|  | **Log Message** | "Invalid paid registration owner." |  |  |  | O | O |  |  |  |  |  |
|  |  | "Payment is recorded but subscription setup could not be committed. Processing will retry." |  |  |  |  |  | O |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | A | B | A | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F13-02 – Sign in System Administrator to the workspace

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-02 |
| Function Name | Sign in System Administrator to the workspace |
| Class Name | `WorkspaceAuthenticationService` |
| Method Signature | `WorkspacePrincipal signIn(String email, String password, String address)` |
| Test Class | `WorkspaceAuthenticationServiceTest` |
| Test Requirement | Verify that the System Administrator can sign in only with the correct email and password when the workspace is ready, is then asked for the authenticator code, and is temporarily blocked after repeated wrong passwords. |
| Created By | |
| Executed By | |
| Lines of Code | 25 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 6 | 5 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T03:00:00Z | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O |  | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification is enabled, MFA is disabled |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Account account-owner exists for owner@example.test | O | O | O | O | O | O |  | O |  |  | O | O | O |
|  |  | No account exists for owner@example.test |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Account account-owner is active with stored password hash "stored-hash" | O | O | O | O | O | O |  | O |  |  | O | O | O |
|  |  | Account has only the Organization Administrator role | O | O | O | O | O | O |  | O |  |  | O | O |  |
|  |  | Account has both the Organization Administrator and Employee roles |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Account email is verified | O | O | O | O | O | O |  |  |  |  | O | O | O |
|  |  | Account email is not verified |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Workspace membership is active | O | O | O | O |  | O |  | O |  |  | O | O | O |
|  |  | Workspace membership is inactive |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Workspace is ready | O | O | O |  | O | O |  | O |  |  | O | O | O |
|  |  | Workspace is not ready yet |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Authenticator app is enrolled | O |  | O | O | O | O |  | O |  |  | O | O | O |
|  |  | No authenticator app is enrolled |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Entered password matches the stored password | O | O | O | O | O |  |  | O |  |  | O |  | O |
|  |  | Entered password does not match the stored password |  |  |  |  |  | O |  |  |  |  |  | O |  |
|  |  | No failed sign-in attempts for the account or the address in the current window | O | O | O | O | O | O | O | O |  |  | O |  | O |
|  |  | 4 failed sign-in attempts for the account in the last 5 minutes; none for the address |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **email** | " Owner@Example.Test " | O | O | O | O | O | O | O | O |  | O | O | O | O |
|  |  | "a" × 242 + "@example.test" (255 characters) |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **password** | "Str0ngPassphrase!" | O | O | O | O | O |  | O | O | O |  |  |  | O |
|  |  | "WrongPassphrase1" |  |  |  |  |  | O |  |  |  |  |  | O |  |
|  |  | "a" × 257 |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "a" × 256 |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `WorkspacePrincipal(account-owner, PASSWORD, mfaVerified=false, issuedAt=2026-12-02T03:00:00Z)` | O |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `WorkspacePrincipal(account-owner, ENROLLMENT, mfaVerified=false, issuedAt=2026-12-02T03:00:00Z)` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `WorkspacePrincipal(account-owner, FULL, mfaVerified=false, issuedAt=2026-12-02T03:00:00Z)` |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  | O |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  | O | O |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  |  | O | O | O | O | O |  |  | O |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 900` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "No active, ready workspace membership is available. Resume onboarding or contact your administrator." |  |  |  | O | O |  |  |  |  |  |  |  |  |
|  |  | "Email or password is incorrect, or the account is unavailable." |  |  |  |  |  | O | O | O | O | O |  |  | O |
|  |  | "Too many attempts. Wait before trying again." |  |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | A | A | A | B | B | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F13-03 – Apply paid subscription period

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-03 |
| Function Name | Apply paid subscription period |
| Class Name | `JpaPaymentProcessingStore` |
| Method Signature | `void apply(UUID orderId, Instant now)` |
| Test Class | `JpaPaymentProcessingStoreTest` |
| Test Requirement | Verify that a confirmed payment adds a subscription period with the correct start and end dates to the workspace, continues a running period on renewal, and is held back when the workspace has more users than the plan allows or the payment is not confirmed. |
| Created By | |
| Executed By | |
| Lines of Code | 50 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 3 | 5 | 5 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-01-31T03:00:00Z (10:00 on 31 Jan 2026, Vietnam time) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | payOS payments are enabled | O | O | O | O | O | O | O | O | O |  | O | O | O |
|  |  | payOS payments are disabled (development mode) |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Order order-1: organization org-acme, payment intent intent-1, plan Starter (20 seats, 1 month) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Order order-1 is a paid purchase | O |  | O | O | O | O | O | O |  |  |  | O | O |
|  |  | Order order-1 is a paid renewal with no add-on seats |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Order order-1 is a purchase that is only partially paid |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Order order-1 is a purchase confirmed through the development payment bypass |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | Payment intent intent-1 is open | O | O | O | O | O | O | O |  | O | O | O | O | O |
|  |  | Payment intent intent-1 has already been applied |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Organization org-acme has subscription subscription-1 | O | O | O | O | O | O | O |  |  | O |  |  | O |
|  |  | Organization org-acme has no subscription |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | Organization org-acme uses 0 seats | O | O | O | O |  |  | O |  |  | O |  |  | O |
|  |  | Organization org-acme uses 21 seats (plan allows 20) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Organization org-acme uses 20 seats (exactly the plan limit) |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Subscription subscription-1 has no previous period | O |  |  |  | O | O |  |  |  | O |  |  | O |
|  |  | Running period 2026-01-15T03:00:00Z → 2026-02-15T03:00:00Z, anniversary day 15 |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Latest period 2025-12-31T03:00:00Z → 2026-01-31T03:00:00Z (ends exactly now), anniversary day 31 |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Latest period 2025-12-15T03:00:00Z → 2026-01-15T03:00:00Z (already ended), anniversary day 15 |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Latest period starts in the future (2026-02-01T03:00:00Z) |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Saving the new subscription period fails with a data conflict |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **orderId** | `"order-1"` | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **now** | `2026-01-31T03:00:00Z` | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | void | O | O | O | O | O | O | O | O | O | O | O |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O |  |  |
|  |  | `SubscriptionFailure` – `SERVICE_UNAVAILABLE` |  |  |  |  |  |  |  |  |  |  |  | O | O |
|  | **Log Message** | "Payment is recorded but subscription setup could not be committed. Processing will retry." |  |  |  |  |  |  |  |  |  |  |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | A | B | A | B | A | N | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F13-04 – Calculate subscription period end

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-04 |
| Function Name | Calculate subscription period end |
| Class Name | `BillingCalendar` |
| Method Signature | `static Instant endOfPeriod(Instant start, int months, int anniversaryDay)` |
| Test Class | `SubscriptionPlanTest` |
| Test Requirement | Verify that a subscription period ends on the same day of the month after the paid number of months in Vietnam time, falls back to the last day of shorter months, and rejects invalid durations or dates. |
| Created By | |
| Executed By | |
| Lines of Code | 19 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 3 | 4 | 6 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **start** | `2026-01-31T03:00:00Z` | O |  |  |  |  | O | O | O | O | O |  |  |  |
|  |  | `2026-02-28T03:00:00Z` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `2028-01-31T03:00:00Z` (leap year) |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `2026-12-02T03:00:00Z` |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `2026-01-30T17:30:00Z` (00:30 on 31 Jan in Vietnam) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `2026-01-01T00:00:00Z` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | `9999-11-15T00:00:00Z` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **months** | 1 | O | O | O |  | O |  |  | O | O | O |  | O |  |
|  |  | 12 |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | -1 |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `Integer.MAX_VALUE` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **anniversaryDay** | 31 | O | O | O |  | O | O | O |  |  |  |  |  |  |
|  |  | 2 |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | 32 |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | 1 |  |  |  |  |  |  |  |  |  | O | O | O |  |
|  |  | 15 |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | `2026-02-28T03:00:00Z` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `2026-03-31T03:00:00Z` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `2028-02-29T03:00:00Z` |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `2027-12-02T03:00:00Z` |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `2026-02-27T17:30:00Z` (00:30 on 28 Feb in Vietnam) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `2026-02-01T03:00:00Z` |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **Exception** | None | O | O | O | O | O |  |  |  |  | O |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `durationMonths` |  |  |  |  |  | O | O | O | O |  | O |  | O |
|  |  | `NullPointerException` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "A positive month duration and valid anniversary day are required." |  |  |  |  |  | O | O | O | O |  |  |  |  |
|  |  | "Duration exceeds the supported billing-date range." |  |  |  |  |  |  |  |  |  |  | O |  | O |
|  |  | "start" |  |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | N | B | A | A | B | B | B | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F13-05 – Validate organization structure workbook

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-05 |
| Function Name | Validate organization structure workbook |
| Class Name | `OrganizationStructureImporter` |
| Method Signature | `static OrganizationStructure validate(OrganizationStructureRequest input)` |
| Test Class | `OrganizationStructureImporterTest` |
| Test Requirement | Verify that an organization structure file is accepted only when every department, job position, role and level is filled in, correctly linked and within the limits, and that every problem is reported with its sheet and row. |
| Created By | |
| Executed By | |
| Lines of Code | 125 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 7 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **input** | null |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **departments** | Row 2: `ENG`, "Engineering", "Builds products" | O | O |  | O | O |  |  |  | O |  | O | O |  |
|  |  | Row 2: `ENG`, "Engineering", "Builds products"; row 3: code " ", name null, description "" |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Row 2: `ENG`, "Engineering", "Builds products"; row 3: `OPS`, "a" × 121, "Operations" |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Row 2: `ENG`, "Engineering", "Builds products"; row 3: `EN G`, "Engineering Two", "Second team" |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Row 2: `ENG`, "Engineering", "Builds products"; row 3: `eng`, "Engineering Ops", "Operations team" |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Row 2: `ENG`, "Engineering", "Builds products"; row 3: `HR`, "Human Resources", "People team" |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **jobPositions** | Row 2: department `ENG`, `DEV`, "Developer" | O |  |  | O | O | O | O | O | O | O |  | O | O |
|  |  | Row 2: department `eng`, `DEV`, "Developer" |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Row 2: department `ENG`, `DEV`, "Developer"; row 3: department `HR`, `REC`, "Recruiter" |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **targetRoles** | Row 2: job position `DEV`, `BE`, "Backend Engineer", "Builds APIs" | O |  |  | O | O | O | O | O | O | O | O | O | O |
|  |  | Row 2: job position `dev`, `BE`, "Backend Engineer", "Builds APIs" |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  | **levels** | Row 2: role `BE`, "Junior", "1" | O |  |  |  |  | O | O | O |  | O | O |  | O |
|  |  | Row 2: role `be`, "Senior", "2.0"; row 3: role `BE`, "Junior", "1" |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | 501 rows (rows 2-502) for role `BE`, names "L0" to "L500", rank "1" |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | 99 rows (rows 2-100) for role `BE`, names "L0" to "L98", ranks "1" to "99" |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Row 2: role `BE`, "Junior", "1"; row 3: role `BE`, "Expert", "100" |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Row 2: role `BE`, "Junior", "1"; row 3: role `BE`, "Senior", "1" |  |  |  |  |  |  |  |  |  |  |  | O |  |
| **Confirm** | **Return** | `OrganizationStructure(1 department ENG → job position DEV → role BE → level L1 "Junior", rank 1)` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `OrganizationStructure(ENG → DEV → BE, 2 levels: L1 "Junior" rank 1, L2 "Senior" rank 2)` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `OrganizationStructure(1 department, 1 job position, 1 role, 99 levels)` |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `OrganizationStructureInvalid` – 1 error for the whole workbook (no sheet, row 0) |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `OrganizationStructureInvalid` – 1 error for the Levels sheet (row 0) |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `OrganizationStructureInvalid` – 3 errors at Departments row 3, columns Department code, name and description |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `OrganizationStructureInvalid` – error at Departments row 3, column Department name |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `OrganizationStructureInvalid` – error at Departments row 3, column Department code |  |  |  |  |  |  |  | O |  | O |  |  | O |
|  |  | `OrganizationStructureInvalid` – error at Levels row 3, column Level rank |  |  |  |  |  |  |  |  | O |  |  | O |  |
|  |  | `OrganizationStructureInvalid` – error at Job positions row 3, column Department code |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **Log Message** | "The organization structure file contains errors." |  |  | O | O |  | O | O | O | O | O | O | O | O |
|  |  | "The workbook has no data rows." |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "The Levels sheet has 501 data rows; at most 500 are allowed." |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "Department code is required." |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "Department name is required." |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "Department description is required." |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "Department name must be at most 120 characters." |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "Department code may contain only letters, digits, '.', '_' and '-'." |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "Level rank must be a whole number from 1 to 99." |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "Department code eng is already used in row 2." |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "Department code HR is not defined in the Departments sheet." |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "Rank 1 of role BE is already used by level "Junior" in row 2." |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "Department HR has no job positions. Add at least one in the Job positions sheet." |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | B | A | B | A | B | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F13-06 – Import organization structure into the workspace

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F13-06 |
| Function Name | Import organization structure into the workspace |
| Class Name | `WorkspaceCatalogImportWorker` |
| Method Signature | `boolean processNext()` (uses private `retryOrFail(Job job, String code)`) |
| Test Class | `WorkspaceCatalogImportWorkerTest` |
| Test Requirement | Verify that the organization structure imported at registration is written into the new workspace, retried with a growing delay after a temporary failure, and marked as failed after 5 unsuccessful attempts. |
| Created By | |
| Executed By | |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 | 3 | 5 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T03:00:00Z | O | O | O | O | O | O | O | O | O | O |
|  |  | Pending import for org-acme, attempt 1, structure with 1 department, 1 job position, 1 role, 1 level | O |  |  |  | O |  |  |  |  |  |
|  |  | No import job is waiting |  | O |  |  |  |  |  |  |  |  |
|  |  | Pending import for org-acme, attempt 1, with no organization structure |  |  | O |  |  |  |  |  |  |  |
|  |  | Pending import for org-acme, attempt 1, structure without departments |  |  |  | O |  |  |  |  |  |  |
|  |  | Pending import for org-acme, attempt 4, structure with 1 department, 1 job position, 1 role, 1 level |  |  |  |  |  | O |  |  |  |  |
|  |  | Pending import for org-acme, attempt 5 (last allowed), structure with 1 department, 1 job position, 1 role, 1 level |  |  |  |  |  |  | O |  |  |  |
|  |  | Pending import for org-acme, attempt 2, structure with 1 department, 1 job position, 1 role, 1 level |  |  |  |  |  |  |  | O |  |  |
|  |  | Import job database is unavailable |  |  |  |  |  |  |  |  | O |  |
|  |  | Pending import for org-acme, attempt 3, structure with 2 departments, 2 job positions, 3 roles, 5 levels |  |  |  |  |  |  |  |  |  | O |
|  |  | Writing the structure into the workspace succeeds | O |  |  |  |  |  |  | O |  | O |
|  |  | Writing the structure into the workspace fails |  |  |  |  | O | O | O |  |  |  |
|  |  | Recording the import as completed fails |  |  |  |  |  |  |  | O |  |  |
| **Confirm** | **Return** | true | O |  | O | O | O | O | O | O |  | O |
|  |  | false |  | O |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O |  | O |
|  |  | `IllegalStateException` (propagated from the store) |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "database unavailable" |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | A | B | B | A | A | N |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |
