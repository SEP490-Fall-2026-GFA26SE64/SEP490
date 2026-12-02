# Subscription Selection – Test Cases

| Item | Value |
| --- | --- |
| Feature | Subscription Selection |
| Test requirement | Verify that the System Administrator can view the subscription plans, select a plan and create a payment order for it |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F04` – `TC-WF01-F06` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F04-01` – `UT-WF01-F04-06` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F04 | Verify that the System Administrator can view the available subscription plans. | 1. On the **Registration complete** page, click **Continue to subscription plans**.<br>2. Wait until the plan list finishes loading.<br>3. Review the **Starter**, **Growth** and **Enterprise** plan cards. | - The page **Choose a plan for your team** is displayed at `/guest/plans`.<br>- Three plan cards are shown: **Starter** `4.900 VND`, **Growth** `12.250 VND` and **Enterprise** `24.500 VND`, each with **Total for 1 month**, its number of employee accounts (`20`, `50`, `200`) and a **Select _plan name_** button. | - Application is running.<br>- A registration for `hoangsusp@gmail.com` (Business name `Acme Learning`) exists; its email is verified, its authenticator is enrolled and its recovery codes are saved.<br>- No payment order exists for this registration.<br>- The administrator is signed in to that registration and the browser is on the **Registration complete** page.<br>- The current plans are Starter (4,900 VND, 1 month, 20 employee accounts), Growth (12,250 VND, 1 month, 50) and Enterprise (24,500 VND, 1 month, 200). |
| TC-WF01-F05 | Verify that the System Administrator can select a subscription plan and review its purchase terms. | 1. Open **Choose a plan for your team** (`/guest/plans`).<br>2. On the **Starter** card, click **Select Starter**.<br>3. In **Confirm purchase terms**, review the plan name, duration, employee accounts and total.<br>4. Click **Close dialog** without clicking **Create payment order**. | - The **Confirm purchase terms** dialog shows **Starter**, `1 month · 20 employee accounts` and `4.900 VND`, the same as the Starter card.<br>- After closing, the dialog disappears and the plan list is still shown (no payment order is created). | - Application is running.<br>- A registration for `hoangsusp@gmail.com` exists with email verified, authenticator enrolled and recovery codes saved; no payment order exists for it.<br>- The administrator is signed in to that registration.<br>- The current Starter plan is 4,900 VND for 1 month with 20 employee accounts. |
| TC-WF01-F06 | Verify that the System Administrator can create a payment order for the selected plan. | 1. Open **Choose a plan for your team** (`/guest/plans`).<br>2. On the **Starter** card, click **Select Starter**.<br>3. In **Confirm purchase terms**, click **Create payment order**.<br>4. Wait until the request finishes. | - The browser is redirected to `/guest/checkout?order=<orderId>`.<br>- The page **Your workspace is taking shape** shows **Payment details** for **Starter** with an **Order total** of 4,900 VND and the **Complete your payment** card.<br>- Reloading `/guest/plans` shows the same order instead of the plan list. | - Application is running and payOS is enabled and configured.<br>- A registration for `hoangsusp@gmail.com` exists with email verified, authenticator enrolled and recovery codes saved; no payment order exists for it.<br>- The administrator is signed in to that registration.<br>- The current Starter plan is 4,900 VND for 1 month with 20 employee accounts. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F04 – View plans | `UT-WF01-F04-01`, `UT-WF01-F04-02` |
| TC-WF01-F05 – Select plan and review terms | `UT-WF01-F04-01`, `UT-WF01-F04-03` |
| TC-WF01-F06 – Create payment order | `UT-WF01-F04-04`, `UT-WF01-F04-05`, `UT-WF01-F04-06` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F04-01](#ut-wf01-f04-01--list-purchasable-subscription-plans) | List purchasable subscription plans | Verify that the plan list is shown to an administrator who has finished registration (or to an organization or platform administrator) and is refused to anyone else. | A user is signed in. | `SubscriptionCatalogService` | `plans()` | 12 | 3 | 6 | 3 |
| [UT-WF01-F04-02](#ut-wf01-f04-02--load-the-current-purchase-order) | Load the current purchase order | Verify that the plans page knows whether a payment order already exists, so that an existing order is shown instead of the plan list. | A user is signed in. | `SubscriptionLifecycleService` | `current()` | 8 | 4 | 3 | 1 |
| [UT-WF01-F04-03](#ut-wf01-f04-03--validate-plan-commercial-terms) | Validate plan commercial terms | Verify that a plan is accepted only with a name, a description, a positive price in VND, a positive duration and a positive number of employee accounts. | None | `PlanTerms` | `PlanTerms()` | 12 | 2 | 3 | 7 |
| [UT-WF01-F04-04](#ut-wf01-f04-04--create-payment-order-for-the-selected-plan) | Create payment order for the selected plan | Verify that creating a payment order first checks that online payment is available, and that when online payment is turned off for local development the order is completed without payment. | A user is signed in. | `SubscriptionLifecycleService` | `create()` | 10 | 3 | 6 | 1 |
| [UT-WF01-F04-05](#ut-wf01-f04-05--save-the-purchase-order-once-for-the-latest-plan-terms) | Save the purchase order once for the latest plan terms | Verify that a payment order is saved only once per confirmation, only for the latest plan terms, and only when no earlier payment of the same registration is still open. | The administrator has finished registration and is signed in. | `JpaPaymentOrderStore` | `create()` | 13 | 2 | 9 | 2 |
| [UT-WF01-F04-06](#ut-wf01-f04-06--calculate-subscription-period-end) | Calculate subscription period end | Verify that the subscription ends on the same day of the month after the plan duration, on the last day for shorter months, using Vietnam time. | None | `BillingCalendar` | `endOfPeriod()` | 11 | 2 | 3 | 6 |
| **Total** | | | | | | **66** | 16 | 30 | 20 |

### 2.3 Unit Test Specifications

#### UT-WF01-F04-01 – List purchasable subscription plans

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-01 |
| Function Name | List purchasable subscription plans |
| Class Name | `SubscriptionCatalogService` |
| Method Signature | `List<SubscriptionPlan> plans()` |
| Test Class | `SubscriptionCatalogServiceTest` |
| Test Requirement | Verify that the plan list is shown to an administrator who has finished registration (or to an organization or platform administrator) and is refused to anyone else. |
| Created By | |
| Executed By | |
| Lines of Code | 8 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 3 | 6 | 3 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Plan catalogue is available | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Registrant of "reg-acme" signed in (no role), account active, MFA required and verified | O |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Organization Administrator of "org-acme" signed in, active member, MFA verified |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Platform Administrator signed in |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Registrant of "reg-acme" signed in, account active, MFA not required |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Signed-in user holds both Organization Administrator and L&D Manager roles |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Registrant of "reg-acme" signed in, account active, MFA required but not verified |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | User is not signed in |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Organization Administrator signed in with a deactivated account |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Employee of "org-acme" signed in, membership active |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Organization Administrator of "org-acme" signed in, membership inactive |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | Sign-in not completed (required authentication step pending) |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Catalogue offers Starter (4,900 VND), Growth (12,250 VND), Enterprise (24,500 VND) | O | O | O | O |  |  |  |  |  |  |  |  |
|  |  | Catalogue has no plans |  |  |  |  | O |  |  |  |  |  |  |  |
| **Confirm** | **Return** | `{Starter, Growth, Enterprise}` | O | O | O | O |  |  |  |  |  |  |  |  |
|  |  | `{}` |  |  |  |  | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  | O | O |  |  | O | O |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` |  |  |  |  |  |  |  | O | O |  |  | O |
|  | **Log Message** | "Your authenticated account is not permitted to perform this subscription operation." |  |  |  |  |  | O | O |  |  | O | O |  |
|  |  | "Sign in to continue." |  |  |  |  |  |  |  | O | O |  |  |  |
|  |  | "Complete the required authentication before continuing." |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | B | B | B | A | A | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F04-02 – Load the current purchase order

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-02 |
| Function Name | Load the current purchase order |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `Status current(UUID organizationId)` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that the plans page knows whether a payment order already exists, so that an existing order is shown instead of the plan list. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 4 | 3 | 1 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T14:54:12Z | O | O | O | O | O | O | O | O |
|  |  | Registrant of "reg-acme" (owner@example.test) signed in | O | O | O |  |  |  |  | O |
|  |  | Organization Administrator of "org-acme" signed in |  |  |  | O | O |  | O |  |
|  |  | Sign-in not completed (required authentication step pending) |  |  |  |  |  | O |  |  |
|  |  | Administrator may view "org-acme" billing |  |  |  | O | O |  |  |  |
|  |  | Administrator may not view "org-acme" billing |  |  |  |  |  |  | O |  |
|  |  | No purchase order exists for the registration | O |  |  |  |  |  |  |  |
|  |  | Order "order-new" for Starter awaits payment and is not yet applied |  | O |  |  |  |  |  |  |
|  |  | Order "order-new" for Starter is paid and applied; workspace "org-acme" is ready |  |  | O |  |  |  |  |  |
|  |  | Renewal order "order-renewal" exists for "org-acme" and is not yet applied |  |  |  | O |  |  |  |  |
|  |  | No renewal order exists for "org-acme" |  |  |  |  | O |  |  |  |
|  |  | Registrant is not eligible to view purchase orders |  |  |  |  |  |  |  | O |
|  |  | Workspace setup for "reg-acme" has not started | O | O |  |  |  |  |  |  |
|  | **organizationId** | null (purchase during registration) | O | O | O |  |  | O |  | O |
|  |  | `"org-acme"` (renewal) |  |  |  | O | O |  | O |  |
| **Confirm** | **Return** | `Status(null, NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` | O |  |  |  |  |  |  |  |
|  |  | `Status(PaymentOrder(order-new, Starter, PENDING), NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` |  | O |  |  |  |  |  |  |
|  |  | `Status(PaymentOrder(order-new, Starter, PAID), APPLIED, Setup(org-acme, READY, 2026-12-02T14:54:12Z, null))` |  |  | O |  |  |  |  |  |
|  |  | `Status(PaymentOrder(order-renewal), NOT_APPLIED, null)` |  |  |  | O |  |  |  |  |
|  |  | `Status(null, NOT_APPLIED, null)` |  |  |  |  | O |  |  |  |
|  | **Exception** | None | O | O | O | O | O |  |  |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` |  |  |  |  |  | O |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  |  | O | O |
|  | **Log Message** | "Complete the required authentication before continuing." |  |  |  |  |  | O |  |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  |  |  | O |  |
|  |  | "The authenticated purchase or renewal context is not eligible." |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | N | B | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |

#### UT-WF01-F04-03 – Validate plan commercial terms

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-03 |
| Function Name | Validate plan commercial terms |
| Class Name | `PlanTerms` |
| Method Signature | `PlanTerms(String name, String description, long priceVnd, String currency, int durationMonths, int employeeSeats)` |
| Test Class | `SubscriptionPlanTest` |
| Test Requirement | Verify that a plan is accepted only with a name, a description, a positive price in VND, a positive duration and a positive number of employee accounts. |
| Created By | |
| Executed By | |
| Lines of Code | 14 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 2 | 3 | 7 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **name** | "Starter" | O |  | O | O | O | O | O |  | O | O | O | O |
|  |  | "  Growth  " |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "   " (blank) |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **description** | "Organization workspace subscription for up to 20 Employee seats." | O |  | O | O | O | O | O | O |  | O | O | O |
|  |  | "  Organization workspace subscription for up to 50 Employee seats. " |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **priceVnd** | 4900 | O |  |  |  |  |  | O | O | O | O | O |  |
|  |  | 12250 |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | 1 |  |  | O |  |  |  |  |  |  |  |  | O |
|  |  | 9007199254740991 |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | 9007199254740992 |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **currency** | "VND" | O | O | O | O | O | O |  | O | O | O | O | O |
|  |  | "USD" |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **durationMonths** | 1 | O | O | O | O | O | O | O | O | O |  | O | O |
|  |  | 0 |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **employeeSeats** | 20 | O |  | O | O | O | O | O | O | O | O |  |  |
|  |  | 50 |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | 1 |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | 0 |  |  |  |  |  |  |  |  |  |  | O |  |
| **Confirm** | **Return** | `PlanTerms("Starter", "…up to 20 Employee seats.", 4900, "VND", 1, 20)` | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `PlanTerms("Growth", "Organization workspace subscription for up to 50 Employee seats.", 12250, "VND", 1, 50)` |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `PlanTerms("Starter", "…up to 20 Employee seats.", 1, "VND", 1, 20)` |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `PlanTerms("Starter", "…up to 20 Employee seats.", 9007199254740991, "VND", 1, 20)` |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `PlanTerms("Starter", "…up to 20 Employee seats.", 1, "VND", 1, 1)` |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O | O |  |  |  |  |  |  |  | O |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `priceVnd` |  |  |  |  | O | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `currency` |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `name` |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `description` |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `durationMonths` |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `employeeSeats` |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "Enter a positive, exactly representable whole VND amount." |  |  |  |  | O | O |  |  |  |  |  |  |
|  |  | "Only VND subscription prices are supported." |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "This field is required." |  |  |  |  |  |  |  | O | O |  |  |  |
|  |  | "Duration must be a positive number of calendar months." |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "Employee-seat allocation must be a positive whole number." |  |  |  |  |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | B | B | A | A | A | B | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F04-04 – Create payment order for the selected plan

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-04 |
| Function Name | Create payment order for the selected plan |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `Status create(PaymentOrderStore.Command command)` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that creating a payment order first checks that online payment is available, and that when online payment is turned off for local development the order is completed without payment. |
| Created By | |
| Executed By | |
| Lines of Code | 10 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 3 | 6 | 1 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T14:54:12Z | O | O | O | O | O | O | O | O | O | O |
|  |  | payOS payment is enabled | O |  | O | O | O | O | O | O | O |  |
|  |  | payOS payment is disabled (local development) |  | O |  |  |  |  |  |  |  | O |
|  |  | Registrant of "reg-acme" (owner@example.test) signed in | O | O |  | O | O | O |  |  | O | O |
|  |  | Organization Administrator of "org-acme" signed in |  |  | O |  |  |  | O |  |  |  |
|  |  | Sign-in not completed (required authentication step pending) |  |  |  |  |  |  |  | O |  |  |
|  |  | Administrator may renew "org-acme" |  |  | O |  |  |  |  |  |  |  |
|  |  | Administrator may not renew "org-acme" |  |  |  |  |  |  | O |  |  |  |
|  |  | payOS is configured | O |  | O |  | O | O |  |  | O |  |
|  |  | payOS is not configured |  |  |  | O |  |  |  |  |  |  |
|  |  | Order "order-new" is saved for Starter (4,900 VND), awaiting a payment link | O | O |  |  |  |  |  |  |  | O |
|  |  | Renewal order "order-renewal" is saved for "org-acme" and not yet applied |  |  | O |  |  |  |  |  |  |  |
|  |  | Starter plan terms changed after the administrator confirmed them |  |  |  |  | O |  |  |  |  |  |
|  |  | An earlier order of this registration is still open |  |  |  |  |  | O |  |  |  |  |
|  |  | Database is unavailable ("storage down") |  |  |  |  |  |  |  |  | O |  |
|  |  | "order-new" completed without payment and applied; workspace "org-acme" is ready |  | O |  |  |  |  |  |  |  |  |
|  |  | Saved order "order-new" can no longer be found |  |  |  |  |  |  |  |  |  | O |
|  |  | "order-new" not yet applied; workspace setup for "reg-acme" not started | O |  |  |  |  |  |  |  |  |  |
|  | **organizationId** | null (purchase during registration) | O | O |  | O | O | O |  | O | O | O |
|  |  | "org-acme" (renewal) |  |  | O |  |  |  | O |  |  |  |
|  | **planId** | "plan-starter" | O | O | O | O | O | O | O | O | O | O |
|  | **expectedVersionId** | "starter-v2" | O | O | O | O | O | O | O | O | O | O |
|  | **idempotencyKey** | "key-1" | O | O | O | O | O | O | O | O | O | O |
|  | **replacesOrderId** | null | O | O | O | O | O | O | O | O | O | O |
|  | **expectedAddonSeats** | null | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Status(PaymentOrder(order-new, Starter, CREATING), NOT_APPLIED, Setup(null, NOT_STARTED, null, null))` | O |  |  |  |  |  |  |  |  |  |
|  |  | `Status(PaymentOrder(order-new, Starter, DEV_BYPASSED), APPLIED, Setup(org-acme, READY, 2026-12-02T14:54:12Z, null))` |  | O |  |  |  |  |  |  |  |  |
|  |  | `Status(PaymentOrder(order-renewal), NOT_APPLIED, null)` |  |  | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` |  |  |  | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CONFLICT` |  |  |  |  | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  |  | O |  |  |  |
|  |  | `SubscriptionFailure` – `UNAUTHENTICATED` |  |  |  |  |  |  |  | O |  |  |
|  |  | `DataAccessResourceFailureException` (propagated unchanged) |  |  |  |  |  |  |  |  | O |  |
|  |  | `NoSuchElementException` |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "payOS is not configured. Contact the platform operator." |  |  |  | O |  |  |  |  |  |  |
|  |  | "Plan terms changed. Review and confirm the latest version." |  |  |  |  | O |  |  |  |  |  |
|  |  | "Reconcile the existing order before starting another payment." |  |  |  |  |  | O |  |  |  |  |
|  |  | "Workspace access is not permitted for this account and entitlement." |  |  |  |  |  |  | O |  |  |  |
|  |  | "Complete the required authentication before continuing." |  |  |  |  |  |  |  | O |  |  |
|  |  | "storage down" |  |  |  |  |  |  |  |  | O |  |
|  |  | "No value present" |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F04-05 – Save the purchase order once for the latest plan terms

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-05 |
| Function Name | Save the purchase order once for the latest plan terms |
| Class Name | `JpaPaymentOrderStore` |
| Method Signature | `PaymentOrder create(SubscriptionIdentity.Context context, Command command, Instant clockNow)` |
| Test Class | `JpaPaymentOrderStoreTest` |
| Test Requirement | Verify that a payment order is saved only once per confirmation, only for the latest plan terms, and only when no earlier payment of the same registration is still open. |
| Created By | |
| Executed By | |
| Lines of Code | 66 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 9 | 2 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-12-02T14:54:12Z | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Registration "reg-acme" owned by owner@example.test is fully registered, owner account active | O | O | O |  | O | O | O | O | O | O | O |  |  |
|  |  | Registration "reg-acme" is still waiting for MFA setup |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Confirmation key "key-1" has not been used before | O |  |  |  | O | O | O | O | O | O | O |  |  |
|  |  | Confirmation key "key-1" already created order "order-replayed" |  | O | O |  |  |  |  |  |  |  |  |  |  |
|  |  | That earlier use had the same order terms |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | That earlier use had different order terms |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | No earlier purchase attempt exists for "reg-acme" | O |  |  |  | O | O |  |  |  | O |  |  |  |
|  |  | Earlier purchase attempt "intent-1" exists for "reg-acme" |  |  |  |  |  |  | O | O | O |  | O |  |  |
|  |  | Attempt "intent-1" is still open; its latest order is "order-previous" |  |  |  |  |  |  | O | O | O |  |  |  |  |
|  |  | Attempt "intent-1" was already applied by "order-previous" |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "order-previous" (attempt 1) is still awaiting payment |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "order-previous" (attempt 1) ended unpaid, 0 VND received |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "order-previous" (attempt 1) ended unpaid, but 1 VND was received |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Starter plan current version "starter-v2": 4,900 VND, 1 month, 20 seats | O |  |  |  | O |  |  | O |  |  |  |  |  |
|  |  | Plan "plan-starter" does not exist |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | New order is saved successfully | O |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **registrationId** | "reg-acme" | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **accountId** | Account ID of "owner@example.test" | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **accountActive** | true | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **mfaRequired** | true | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **mfaVerified** | true | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  |  | false |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **organizationId** | null (purchase during registration) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **planId** | "plan-starter" | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | null |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **expectedVersionId** | "starter-v2" | O | O | O | O |  | O | O | O | O | O | O | O | O |
|  |  | "starter-v1" (stale version) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **idempotencyKey** | "key-1" | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **replacesOrderId** | null | O | O | O | O | O | O | O |  |  |  | O | O | O |
|  |  | "order-previous" |  |  |  |  |  |  |  | O | O | O |  |  |  |
|  | **expectedAddonSeats** | null | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **clockNow** | `2026-12-02T14:54:12.415Z` (truncated to `T0`) | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `PaymentOrder(<new id>, Starter, 4900 VND, 20 seats, attempt 1, 2026-12-02T14:54:12Z, 2026-12-02T15:24:12Z)` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `PaymentOrder(order-replayed)` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `PaymentOrder(<new id>, intent-1, Starter, 4900 VND, attempt 2)` |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `CONFLICT` |  |  | O |  | O |  | O |  | O | O | O |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT` |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `NOT_FOUND` |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  |  |  |  |  |  |  |  | O | O |
|  | **Log Message** | "This command key was already used for different terms." |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "Plan, expected version and idempotency key are required." |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "Plan terms changed. Review and confirm the latest version." |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | "The plan does not exist." |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "Reconcile the existing order before starting another payment." |  |  |  |  |  |  | O |  | O |  |  |  |  |
|  |  | "The replacement order does not match this purchase." |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "This purchase is already applied." |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "The authenticated purchase or renewal context is not eligible." |  |  |  |  |  |  |  |  |  |  |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | A | A | A | A | N | B | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F04-06 – Calculate subscription period end

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F04-06 |
| Function Name | Calculate subscription period end |
| Class Name | `BillingCalendar` |
| Method Signature | `static Instant endOfPeriod(Instant start, int months, int anniversaryDay)` |
| Test Class | `SubscriptionPlanTest` |
| Test Requirement | Verify that the subscription ends on the same day of the month after the plan duration, on the last day for shorter months, using Vietnam time. |
| Created By | |
| Executed By | |
| Lines of Code | 17 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 2 | 3 | 6 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O |
|  | **start** | `2026-12-02T14:54:12Z` (21:54:12 on 2 Dec in Vietnam) | O |  |  | O |  | O | O | O |  | O | O |
|  |  | `2026-01-31T03:00:00Z` |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `2028-01-31T03:00:00Z` (leap year) |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `2026-01-31T18:00:00Z` (01:00 on 1 Feb in Vietnam) |  |  |  |  | O |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  |  |  |  | O |  |  |
|  | **months** | 1 | O | O | O |  | O |  | O | O | O |  |  |
|  |  | 12 |  |  |  | O |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  |  |  | O |  |  |  |  |  |
|  |  | 96000 (end year 10026) |  |  |  |  |  |  |  |  |  | O |  |
|  |  | `Integer.MAX_VALUE` |  |  |  |  |  |  |  |  |  |  | O |
|  | **anniversaryDay** | 2 | O |  |  | O |  | O |  |  |  | O | O |
|  |  | 31 |  | O | O |  |  |  |  |  |  |  |  |
|  |  | 1 |  |  |  |  | O |  |  |  | O |  |  |
|  |  | 0 |  |  |  |  |  |  | O |  |  |  |  |
|  |  | 32 |  |  |  |  |  |  |  | O |  |  |  |
| **Confirm** | **Return** | `2027-01-02T14:54:12Z` | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `2026-02-28T03:00:00Z` |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `2028-02-29T03:00:00Z` |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `2027-12-02T14:54:12Z` |  |  |  | O |  |  |  |  |  |  |  |
|  |  | `2026-02-28T18:00:00Z` |  |  |  |  | O |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT`, field `durationMonths` |  |  |  |  |  | O | O | O |  | O | O |
|  |  | `NullPointerException` |  |  |  |  |  |  |  |  | O |  |  |
|  | **Log Message** | "A positive month duration and valid anniversary day are required." |  |  |  |  |  | O | O | O |  |  |  |
|  |  | "Duration exceeds the supported billing-date range." |  |  |  |  |  |  |  |  |  | O | O |
|  |  | "start" |  |  |  |  |  |  |  |  | O |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | N | B | A | A | B | A | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |
