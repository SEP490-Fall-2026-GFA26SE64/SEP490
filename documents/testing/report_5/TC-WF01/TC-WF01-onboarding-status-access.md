# Onboarding Status and Access – Test Cases

| Item | Value |
| --- | --- |
| Feature | Onboarding Status and Access |
| Test requirement | Verify that the System Administrator can track onboarding status, enter the ready workspace, and that only permitted users can access it |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F10` – `TC-WF01-F12` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F10-01` – `UT-WF01-F10-08` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F10 | Verify that the System Administrator can track the onboarding status. | 1. On the **Choose a plan for your team** page (`/guest/plans`), select the **Starter** plan.<br>2. Click **Create payment order**.<br>3. On **Your workspace is taking shape**, check **What happens next**: **Subscription activation** and **Workspace readiness**.<br>4. Click **Open payOS checkout**.<br>5. Scan the bank QR code and transfer exactly `4.900 VND` with the transfer content shown by payOS.<br>6. Return to **Your workspace is taking shape** and wait without reloading the page. | - Before payment, the page shows **Complete your payment**, **Subscription activation**: `Not activated`, **Workspace readiness**: `Workspace not ready`, and no **Enter workspace** button.<br>- After payment, the page updates by itself to **Thank you for your payment**, `Subscription activated` and then `Workspace ready`.<br>- **Enter workspace** appears only when the subscription is activated and the workspace is ready. | - Application, mail server and payOS integration are running; the payOS webhook URL is registered.<br>- The **Starter** plan (`4.900 VND`) is available.<br>- A registration for `hoangsusp@gmail.com` (Business name `Acme Learning`) has its email verified and authenticator set up, and has no payment order yet.<br>- The administrator is signed in to that registration and the browser is on `/guest/plans`. |
| TC-WF01-F11 | Verify that the System Administrator can enter the workspace once it is ready. | 1. On **Your workspace is taking shape**, check that **Subscription activation** shows `Subscription activated` and **Workspace readiness** shows `Workspace ready`.<br>2. Click **Enter workspace**.<br>3. Wait for the workspace to load. | - The browser opens `/workspace/<workspace address of Acme Learning>/admin/subscription` without asking to sign in again.<br>- The subscription page of `Acme Learning` is displayed for the System Administrator. | - Application is running.<br>- A registration for `hoangsusp@gmail.com` (Business name `Acme Learning`) has its email verified, authenticator set up and its **Starter** order paid; its workspace has been set up.<br>- The administrator is signed in to that registration and the browser is on **Your workspace is taking shape** for that order. |
| TC-WF01-F12 | Verify that only permitted users can access the workspace. | 1. Open `/login`, fill **Email**: `hoangsusp@gmail.com` and **Password**: `Str0ngPassphrase!`, click **Sign in**.<br>2. Fill **Authenticator code** with the current six-digit code and click **Verify**.<br>3. Open `/workspace/acme-learning/admin/departments`.<br>4. Open `/workspace/globex/admin/departments`.<br>5. Open the user menu, click **Log Out**, then open `/workspace/acme-learning/admin/departments` again. | - Step 3: the departments page of `Acme Learning` opens.<br>- Step 4: **Workspace not found** is displayed with a **Go to your workspace** button.<br>- Step 5: the browser is redirected to `/login?next=...` and the departments page is not shown. | - Application is running.<br>- Organization `Acme Learning` has workspace address `acme-learning`; its workspace is ready, not suspended and covered by a paid subscription today.<br>- `hoangsusp@gmail.com` (password `Str0ngPassphrase!`) is an active System Administrator of `acme-learning` with an authenticator set up.<br>- `hoangsusp@gmail.com` is not a member of the workspace `globex`.<br>- The browser has no active workspace session. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F10 – Track onboarding status | `UT-WF01-F10-01`, `UT-WF01-F10-02`, `UT-WF01-F10-03` |
| TC-WF01-F11 – Enter workspace | `UT-WF01-F10-04`, `UT-WF01-F10-05`, `UT-WF01-F10-06` |
| TC-WF01-F12 – Workspace access | `UT-WF01-F10-06`, `UT-WF01-F10-07`, `UT-WF01-F10-08` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F10-01](#ut-wf01-f10-01--view-payment-order-and-workspace-setup-status) | View payment order and workspace setup status | Verify that the payment and workspace setup progress of an order is shown only to the person who placed it or to an administrator of its organization. | The person is signed in to a completed registration or to a workspace. | `SubscriptionLifecycleService` | `status()` | 11 | 4 | 5 | 2 |
| [UT-WF01-F10-02](#ut-wf01-f10-02--view-current-purchase-status) | View current purchase status | Verify that the latest purchase and its setup progress are shown, or "Not activated" when no payment order has been created yet. | The person is signed in to a completed registration or to a workspace. | `SubscriptionLifecycleService` | `current()` | 7 | 3 | 2 | 2 |
| [UT-WF01-F10-03](#ut-wf01-f10-03--read-workspace-setup-progress) | Read workspace setup progress | Verify that the workspace setup progress of a registration is reported as not started, in progress, ready or failed. | An organization registration exists. | `JpaSubscriptionWorkspaceStore` | `setup()` | 6 | 2 | 2 | 2 |
| [UT-WF01-F10-04](#ut-wf01-f10-04--exchange-registration-session-for-workspace-session) | Exchange registration session for workspace session | Verify that a System Administrator who has finished registration enters the workspace without signing in again, and that the registration sign-in is replaced by a workspace sign-in. | The administrator has completed registration in this browser. | `RegistrationWorkspaceEntryService` | `enter()` | 7 | 2 | 4 | 1 |
| [UT-WF01-F10-05](#ut-wf01-f10-05--validate-completed-registration-for-workspace-entry) | Validate completed registration for workspace entry | Verify that only a fully registered, active administrator whose workspace is ready and whose authenticator is confirmed can move from registration into the workspace. | The administrator has completed registration. | `WorkspaceAuthenticationService` | `fromRegistration()` | 11 | 1 | 6 | 4 |
| [UT-WF01-F10-06](#ut-wf01-f10-06--resolve-signed-in-workspace-identity) | Resolve signed-in workspace identity | Verify that the system recognizes who is signed in to the workspace, reveals workspace details only after sign-in is fully complete, and ends sessions that are expired or revoked. | A user has signed in to the workspace. | `WorkspaceAuthenticationService` | `current()` | 12 | 3 | 5 | 4 |
| [UT-WF01-F10-07](#ut-wf01-f10-07--check-workspace-entitlement-of-the-signed-in-user) | Check workspace entitlement of the signed-in user | Verify that a user can open the workspace only when their account and membership are active, they belong to that organization, and the workspace is ready, not suspended and covered by a paid subscription. | The user is signed in to the workspace. | `JpaSubscriptionWorkspaceStore` | `require()` | 13 | 2 | 7 | 4 |
| [UT-WF01-F10-08](#ut-wf01-f10-08--decide-workspace-access-permission) | Decide workspace access permission | Verify that each kind of workspace request is allowed or refused according to the user's role, organization, workspace readiness, suspension and payment. | None | `SubscriptionAccessPolicy` | `permits()` | 13 | 2 | 8 | 3 |
| **Total** | | | | | | **80** | 19 | 39 | 22 |

### 2.3 Unit Test Specifications

#### UT-WF01-F10-01 – View payment order and workspace setup status

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-01 |
| Function Name | View payment order and workspace setup status |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `Status status(UUID orderId)` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that the payment and workspace setup progress of an order is shown only to the person who placed it or to an administrator of its organization. |
| Created By | |
| Executed By | |
| Lines of Code | 17 (including private helpers `authorized()` and `view()`) |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 4 | 5 | 2 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T08:00:00Z | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Owner acc-owner is signed in to registration reg-acme | O | O | O | O | O |  | O |  |  |  |  |
|  |  | Owner acc-owner is signed in to registration reg-globex |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Owner acc-owner is signed in to workspace org-acme (no registration) |  |  |  |  |  |  |  |  | O | O | O |
|  |  | User is not signed in |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Order order-1 of reg-acme placed by acc-owner exists, no organization yet, payment pending | O |  |  |  |  | O |  |  |  |  |  |
|  |  | Order order-1 of reg-acme placed by acc-owner exists, no organization yet, payment paid |  | O | O | O |  |  |  |  |  | O |  |
|  |  | Order order-1 of reg-acme was placed by another account acc-other |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Renewal order order-1 of org-acme exists (no registration), payment paid |  |  |  |  |  |  |  |  | O |  | O |
|  |  | Order order-404 does not exist |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Order order-1 is not yet applied | O | O |  |  |  |  |  |  |  |  |  |
|  |  | Order order-1 is applied |  |  | O | O |  |  |  |  | O | O |  |
|  |  | Workspace setup for reg-acme has not started | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Workspace org-acme for reg-acme is being provisioned |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Workspace org-acme for reg-acme is ready since 2026-12-02T08:00:00Z |  |  | O |  |  |  |  |  |  | O |  |
|  |  | Workspace setup of org-acme for reg-acme failed with WORKSPACE_SETUP_FAILED |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Signed-in user may read billing of org-acme |  |  |  |  |  |  |  |  | O | O |  |
|  |  | Signed-in user may not read billing of org-acme |  |  |  |  |  |  |  |  |  |  | O |
|  | **orderId** | `"order-1"` | O | O | O | O |  | O | O | O | O | O | O |
|  |  | `"order-404"` |  |  |  |  | O |  |  |  |  |  |  |
| **Confirm** | **Return** | `Status(order-1, NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `Status(order-1, NOT_APPLIED, Setup(org-acme, PROVISIONING, null, null))` |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Status(order-1, APPLIED, Setup(org-acme, READY, 2026-12-02T08:00:00Z, null))` |  |  | O |  |  |  |  |  |  | O |  |
|  |  | `Status(order-1, APPLIED, Setup(org-acme, FAILED, null, WORKSPACE_SETUP_FAILED))` |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `Status(order-1, APPLIED, null)` |  |  |  |  |  |  |  |  | O |  |  |
|  | **Exception** | None | O | O | O | O |  |  |  |  | O | O |  |
|  |  | `SubscriptionFailure` – `NOT_FOUND` |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` (order of another purchase context) |  |  |  |  |  | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` (propagated unchanged) |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` (propagated unchanged) |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Order not found." |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "This order belongs to another purchase context." |  |  |  |  |  | O | O |  |  |  |  |
|  |  | "Complete the required authentication before continuing." |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | B | A | N | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F10-02 – View current purchase status

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-02 |
| Function Name | View current purchase status |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `Status current(UUID organizationId)` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that the latest purchase and its setup progress are shown, or "Not activated" when no payment order has been created yet. |
| Created By | |
| Executed By | |
| Lines of Code | 12 (including private helper `view()`) |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 3 | 2 | 2 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T08:00:00Z | O | O | O | O | O | O | O |
|  |  | Owner acc-owner is signed in to registration reg-acme | O | O |  |  |  |  |  |
|  |  | Owner acc-owner is signed in to workspace org-acme (no registration) |  |  | O | O | O |  | O |
|  |  | User is not signed in |  |  |  |  |  | O |  |
|  |  | Signed-in user may read billing of org-acme |  |  |  | O |  |  | O |
|  |  | Signed-in user may not read billing of org-acme |  |  |  |  | O |  |  |
|  |  | Latest order order-1 of reg-acme is pending payment and not yet applied | O |  |  |  |  |  |  |
|  |  | Latest order is renewal order-2 of org-acme (no registration), paid and applied |  |  |  | O |  |  |  |
|  |  | No payment order has been created yet |  | O | O |  |  |  | O |
|  |  | Workspace setup for reg-acme has not started | O | O |  |  |  |  |  |
|  | **organizationId** | null (registration purchase) | O | O | O |  |  | O |  |
|  |  | `"org-acme"` |  |  |  | O | O |  | O |
| **Confirm** | **Return** | `Status(order-1, NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` | O |  |  |  |  |  |  |
|  |  | `Status(null, NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` |  | O |  |  |  |  |  |
|  |  | `Status(null, NOT_APPLIED, null)` |  |  | O |  |  |  | O |
|  |  | `Status(order-2, APPLIED, null)` |  |  |  | O |  |  |  |
|  | **Exception** | None | O | O | O | O |  |  | O |
|  |  | `SubscriptionFailure` – `FORBIDDEN` (propagated unchanged) |  |  |  |  | O |  |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` (propagated unchanged) |  |  |  |  |  | O |  |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  |  |  |  | O |  |  |
|  |  | "Complete the required authentication before continuing." |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | N | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |

#### UT-WF01-F10-03 – Read workspace setup progress

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-03 |
| Function Name | Read workspace setup progress |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `Setup setup(UUID registrationId)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that the workspace setup progress of a registration is reported as not started, in progress, ready or failed. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 | 2 | 2 | 6 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Workspace org-acme for reg-acme is being provisioned | O |  |  |  |  |  |
|  |  | Workspace org-acme for reg-acme is ready since 2026-12-02T08:00:00Z |  | O |  |  |  |  |
|  |  | Workspace setup of org-acme for reg-acme failed with WORKSPACE_SETUP_FAILED |  |  | O |  |  |  |
|  |  | No workspace setup is recorded for the given registration |  |  |  | O | O |  |
|  |  | Workspace setup data cannot be read (database unavailable) |  |  |  |  |  | O |
|  | **registrationId** | `"reg-acme"` | O | O | O | O |  | O |
|  |  | null |  |  |  |  | O |  |
| **Confirm** | **Return** | `Setup(org-acme, PROVISIONING, null, null)` | O |  |  |  |  |  |
|  |  | `Setup(org-acme, READY, 2026-12-02T08:00:00Z, null)` |  | O |  |  |  |  |
|  |  | `Setup(org-acme, FAILED, null, WORKSPACE_SETUP_FAILED)` |  |  | O |  |  |  |
|  |  | `Setup(null, NOT_STARTED, null, null)` |  |  |  | O | O |  |
|  | **Exception** | None | O | O | O | O | O |  |
|  |  | `DataAccessResourceFailureException` (propagated unchanged) |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |

#### UT-WF01-F10-04 – Exchange registration session for workspace session

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-04 |
| Function Name | Exchange registration session for workspace session |
| Class Name | `RegistrationWorkspaceEntryService` |
| Method Signature | `WorkspaceAuthenticationUseCase.Identity enter(HttpServletRequest request)` |
| Test Class | `RegistrationWorkspaceEntryServiceTest` |
| Test Requirement | Verify that a System Administrator who has finished registration enters the workspace without signing in again, and that the registration sign-in is replaced by a workspace sign-in. |
| Created By | |
| Executed By | |
| Lines of Code | 6 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 | 4 | 1 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Completed registration of acc-owner is accepted for workspace entry with MFA verified | O |  |  |  |  |  |  |
|  |  | Completed registration of acc-owner is accepted for workspace entry without MFA (MFA disabled) |  |  |  |  |  |  | O |
|  |  | Registration sign-in of acc-owner is missing, expired or revoked |  |  |  | O |  |  |  |
|  |  | Registration of acc-owner is not allowed to enter the workspace at its current stage |  |  |  |  | O |  |  |
|  |  | acc-owner has completed workspace sign-in as Organization Administrator of acme-learning-k7p4m2 | O |  |  |  |  |  | O |
|  | **request** | No session |  | O |  |  |  |  |  |
|  | **REGISTRATION_ACTOR** | `RegistrationActor` instance | O |  |  | O | O |  | O |
|  |  | Not set |  |  | O |  |  |  |  |
|  |  | `"actor"` (a `String`, not a `RegistrationActor`) |  |  |  |  |  | O |  |
|  | **accountId** | `"acc-owner"` | O |  |  | O | O |  | O |
|  | **scope** | `FULL` | O |  |  | O | O |  | O |
|  | **authVersion** | 0 | O |  |  | O | O |  | O |
|  | **issuedAt** | `2026-12-02T07:55:00Z` | O |  |  | O | O |  | O |
|  | **mfaVerified** | true | O |  |  | O | O |  | O |
| **Confirm** | **Return** | `Identity(COMPLETE, acme-learning-k7p4m2, {ORGANIZATION_ADMINISTRATOR})` | O |  |  |  |  |  | O |
|  | **Exception** | None | O |  |  |  |  |  | O |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  | O | O |  |  | O |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` (propagated unchanged) |  |  |  | O |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` (propagated unchanged) |  |  |  |  | O |  |  |
|  | **Log Message** | "Sign in to resume registration." |  | O | O |  |  | O |  |
|  |  | "Your session is missing, expired or revoked. Sign in again." |  |  |  | O |  |  |  |
|  |  | "This operation is not permitted for the current authentication stage." |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A | B | N |
| | **Passed / Failed** | |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |

#### UT-WF01-F10-05 – Validate completed registration for workspace entry

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-05 |
| Function Name | Validate completed registration for workspace entry |
| Class Name | `WorkspaceAuthenticationService` |
| Method Signature | `WorkspacePrincipal fromRegistration(RegistrationActor actor)` |
| Test Class | `WorkspaceAuthenticationServiceTest` |
| Test Requirement | Verify that only a fully registered, active administrator whose workspace is ready and whose authenticator is confirmed can move from registration into the workspace. |
| Created By | |
| Executed By | |
| Lines of Code | 10 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 1 | 6 | 4 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T08:00:00Z | O | O | O | O | O | O | O | O | O | O | O |
|  |  | MFA is enabled | O | O | O | O | O | O | O | O | O |  |  |
|  |  | MFA is disabled |  |  |  |  |  |  |  |  |  | O | O |
|  |  | Registration of acc-owner is complete | O |  |  | O | O | O | O | O | O | O | O |
|  |  | Registration of acc-owner is still at the MFA setup step |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Account acc-owner is Organization Administrator of org-acme | O |  |  | O | O | O | O | O | O | O | O |
|  |  | Account acc-owner is active | O |  |  |  | O | O | O | O | O | O | O |
|  |  | Account acc-owner is deactivated |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Membership of acc-owner is active | O |  |  | O |  | O | O | O | O | O | O |
|  |  | Membership of acc-owner is inactive |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Workspace of org-acme is ready | O |  |  | O | O |  | O | O | O | O | O |
|  |  | Workspace of org-acme is not ready |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Account security version is 0 (unchanged since registration sign-in) | O |  |  | O | O | O |  | O | O | O | O |
|  |  | Account security version is 1 (changed since registration sign-in) |  |  |  |  |  |  | O |  |  |  |  |
|  |  | No authenticator recovery is pending | O |  |  | O | O | O | O |  | O | O |  |
|  |  | Authenticator recovery is pending |  |  |  |  |  |  |  | O |  |  | O |
|  | **actor** | null |  | O |  |  |  |  |  |  |  |  |  |
|  | **accountId** | `"acc-owner"` | O |  | O | O | O | O | O | O | O | O | O |
|  | **scope** | `FULL` | O |  | O | O | O | O | O | O | O | O | O |
|  | **authVersion** | 0 | O |  | O | O | O | O | O | O | O | O | O |
|  | **issuedAt** | `2026-12-02T07:55:00Z` | O |  | O | O | O | O | O | O | O | O | O |
|  | **mfaVerified** | true | O |  | O | O | O | O | O | O |  |  |  |
|  |  | false |  |  |  |  |  |  |  |  | O | O | O |
| **Confirm** | **Return** | `WorkspacePrincipal(acc-owner, FULL, true, 0, 2026-12-02T08:00:00Z)` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `WorkspacePrincipal(acc-owner, FULL, false, 0, 2026-12-02T08:00:00Z)` |  |  |  |  |  |  |  |  |  | O | O |
|  | **Exception** | None | O |  |  |  |  |  |  |  |  | O | O |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  | O | O |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  | O | O | O | O | O | O |  |  |
|  | **Log Message** | "Your session is missing, expired or revoked. Sign in again." |  | O | O |  |  |  |  |  |  |  |  |
|  |  | "This operation is not permitted for the current authentication stage." |  |  |  | O | O | O | O | O | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | A | A | A | A | A | B | A | B | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F10-06 – Resolve signed-in workspace identity

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-06 |
| Function Name | Resolve signed-in workspace identity |
| Class Name | `WorkspaceAuthenticationService` |
| Method Signature | `Identity current(WorkspacePrincipal principal)` |
| Test Class | `WorkspaceAuthenticationServiceTest` |
| Test Requirement | Verify that the system recognizes who is signed in to the workspace, reveals workspace details only after sign-in is fully complete, and ends sessions that are expired or revoked. |
| Created By | |
| Executed By | |
| Lines of Code | 17 (plus 11 in private helper `require()`) |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 3 | 5 | 4 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T08:00:00Z | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | MFA is disabled |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Account acc-owner is Organization Administrator of org-acme | O |  | O | O | O |  |  | O | O | O | O | O |
|  |  | Administrator email is owner@example.test, workspace slug acme-learning-k7p4m2 | O |  | O | O | O |  |  | O | O | O | O | O |
|  |  | Administrator email was verified on 2026-12-01, membership is active | O |  | O | O | O |  |  | O | O | O | O | O |
|  |  | Administrator account is active | O |  | O | O | O |  |  | O | O |  | O | O |
|  |  | Administrator account is deactivated |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Workspace of org-acme is ready | O |  | O | O |  |  |  | O | O | O | O | O |
|  |  | Workspace of org-acme is not ready |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Administrator security version is 0 | O |  | O | O | O |  |  | O |  | O | O | O |
|  |  | Administrator security version is 1 (changed after sign-in) |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | No authenticator recovery is pending | O |  | O | O | O |  |  | O | O | O |  | O |
|  |  | Authenticator recovery is pending |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | Account acc-employee is Employee of org-acme |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Employee account is active, email verified on 2026-12-01, security version 0 |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **principal** | null |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **accountId** | `"acc-owner"` | O |  | O | O | O |  | O | O | O | O | O | O |
|  |  | `"acc-employee"` |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **scope** | `FULL` | O | O | O |  | O |  | O | O | O | O | O | O |
|  |  | `PASSWORD` |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **mfaVerified** | true | O |  |  |  | O |  | O | O | O | O | O |  |
|  |  | false |  | O | O | O |  |  |  |  |  |  |  | O |
|  | **authVersion** | 0 | O | O | O | O | O |  | O | O | O | O | O | O |
|  | **issuedAt** | `2026-12-02T07:00:00Z` | O | O | O |  | O |  |  |  | O | O | O | O |
|  |  | `2026-12-02T07:55:00Z` |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `2026-12-01T20:00:00Z` (exactly 12 hours before current time) |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `2026-12-01T20:00:01Z` |  |  |  |  |  |  |  | O |  |  |  |  |
| **Confirm** | **Return** | `Identity(acc-owner, org-acme, COMPLETE, {ORGANIZATION_ADMINISTRATOR}, mfa=true, ready=true, acme-learning-k7p4m2)` | O |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `Identity(acc-employee, org-acme, COMPLETE, {EMPLOYEE}, mfa=false)` |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `Identity(null, null, owner@example.test, SIGN_IN_REQUIRED, {}, mfa=false, ready=false, null)` |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Identity(null, null, owner@example.test, CHALLENGE_MFA, {}, mfa=false, ready=false, null)` |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `Identity(acc-owner, org-acme, COMPLETE, {ORGANIZATION_ADMINISTRATOR}, mfa=true, ready=false, acme-learning-k7p4m2)` |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `Identity(acc-owner, org-acme, COMPLETE, {ORGANIZATION_ADMINISTRATOR}, mfa=false, ready=true, acme-learning-k7p4m2)` |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O | O | O |  |  | O |  |  |  | O |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  |  | O | O |  | O | O |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "Your session is missing, expired or revoked. Sign in again." |  |  |  |  |  | O | O |  | O | O |  |  |
|  |  | "This operation is not permitted for the current authentication stage." |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | N | B | A | B | B | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F10-07 – Check workspace entitlement of the signed-in user

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-07 |
| Function Name | Check workspace entitlement of the signed-in user |
| Class Name | `JpaSubscriptionWorkspaceStore` |
| Method Signature | `void require(Actor actor, UUID organizationId, Action action, Instant now)` |
| Test Class | `JpaSubscriptionWorkspaceStoreTest` |
| Test Requirement | Verify that a user can open the workspace only when their account and membership are active, they belong to that organization, and the workspace is ready, not suspended and covered by a paid subscription. |
| Created By | |
| Executed By | |
| Lines of Code | 26 (15 in `require()` plus 11 in private helper `currentActor()`) |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 7 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Account acc-owner is active with active membership mem-owner in org-acme | O | O |  |  | O | O | O | O | O | O | O | O |  |
|  |  | Account acc-owner has no account or membership record |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Account acc-platform is active and belongs to no organization |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | acc-owner is Organization Administrator | O |  |  |  | O | O | O | O | O | O | O | O |  |
|  |  | acc-owner is Employee |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | acc-owner is not a platform administrator | O | O |  |  | O | O | O | O | O | O | O | O |  |
|  |  | acc-platform is a platform administrator |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | org-acme is active, workspace ready, paid | O | O |  |  |  |  |  |  |  |  |  | O |  |
|  |  | org-acme does not exist |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | org-acme is suspended, workspace ready, paid |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | org-acme is active, workspace ready, no paid period covers the current time |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | org-acme is active, workspace being provisioned, paid |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | org-acme is active, has no workspace, paid |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | org-globex is active, workspace ready, paid |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | org-acme is suspended, workspace ready, unpaid |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **actor** | null |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **accountId** | `"acc-owner"` | O | O |  | O | O | O | O | O | O | O | O | O |  |
|  |  | `"acc-platform"` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **mfaVerified** | true | O |  |  | O | O | O | O | O | O | O | O |  | O |
|  |  | false |  | O |  |  |  |  |  |  |  |  |  | O |  |
|  | **mfaRequired** | true | O | O |  | O | O | O | O | O | O | O | O | O | O |
|  | **organizationId** | `"org-acme"` | O | O | O | O | O | O | O | O | O |  | O | O |  |
|  |  | `"org-globex"` (another organization) |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **action** | `WORKSPACE` | O | O | O | O | O | O | O | O | O | O |  | O |  |
|  |  | `BILLING_READ` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `SUSPENSION` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **now** | `2026-12-02T08:00:00Z` | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O | O |  |  |  |  |  |  |  |  | O |  | O |
|  | **Exception** | None | O | O |  |  |  |  |  |  |  |  | O |  | O |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  | O | O | O | O | O | O | O | O |  | O |  |
|  | **Log Message** | "Workspace access is not permitted for this account and entitlement." |  |  | O | O | O | O | O | O | O | O |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | A | A | B | A | B | A | B | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F10-08 – Decide workspace access permission

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F10-08 |
| Function Name | Decide workspace access permission |
| Class Name | `SubscriptionAccessPolicy` |
| Method Signature | `static boolean permits(Actor actor, Action action, UUID organizationId, boolean workspaceReady, boolean suspended, boolean paid)` |
| Test Class | `SubscriptionAccessPolicyTest` |
| Test Requirement | Verify that each kind of workspace request is allowed or refused according to the user's role, organization, workspace readiness, suspension and payment. |
| Created By | |
| Executed By | |
| Lines of Code | 18 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 8 | 3 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **actor** | null |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **accountId** | `"acc-owner"` | O |  |  | O | O | O | O | O | O | O | O | O | O |
|  |  | `"acc-employee"` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  | **organizationId (actor)** | `"org-acme"` | O | O |  | O | O | O | O | O | O | O | O | O | O |
|  | **accountActive** | true | O | O |  |  | O | O | O | O | O | O | O | O | O |
|  |  | false |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **membershipActive** | true | O | O |  | O | O | O | O |  | O | O | O | O | O |
|  |  | false |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **roles** | `{ORGANIZATION_ADMINISTRATOR}` | O |  |  | O |  | O | O | O | O | O | O | O | O |
|  |  | `{EMPLOYEE}` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `{EMPLOYEE, LD_MANAGER}` |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **mfaVerified** | true | O |  |  | O |  |  | O | O | O | O | O | O | O |
|  |  | false |  | O |  |  | O | O |  |  |  |  |  |  |  |
|  | **mfaRequired** | true | O | O |  | O | O | O | O | O | O | O | O | O | O |
|  | **action** | `WORKSPACE` | O | O | O | O | O | O | O | O | O | O | O |  |  |
|  |  | `BILLING_READ` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | null |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **organizationId** | `"org-acme"` | O | O | O | O | O | O |  | O | O | O | O | O | O |
|  |  | `"org-globex"` |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **workspaceReady** | true | O | O | O | O | O | O | O | O |  | O | O | O | O |
|  |  | false |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **suspended** | false | O | O | O | O | O | O | O | O | O |  | O |  | O |
|  |  | true |  |  |  |  |  |  |  |  |  | O |  | O |  |
|  | **paid** | true | O | O | O | O | O | O | O | O | O | O |  |  | O |
|  |  | false |  |  |  |  |  |  |  |  |  |  | O | O |  |
| **Confirm** | **Return** | true | O | O |  |  |  |  |  |  |  |  |  | O |  |
|  |  | false |  |  | O | O | O | O | O | O | O | O | O |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | `NullPointerException` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "action" |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | B | A | A | A | A | A | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
