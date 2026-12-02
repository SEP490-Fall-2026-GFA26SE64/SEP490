# Subscription Payment – Test Cases

| Item | Value |
| --- | --- |
| Feature | Subscription Payment |
| Test requirement | Verify that user's payment is actually recorded and verified successfully |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) and the payOS webhook API | `TC-WF01-F07` – `TC-WF01-F09` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-F07-01` – `UT-WF01-F07-08` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F07 | Verify that the System Administrator can pay the order with payOS. | 1. Open the order page `/guest/checkout?order=<orderId>` (**Your workspace is taking shape**).<br>2. In **Payment details**, check that **Order total** is `4.900 VND` and note the **payOS order number**.<br>3. Click **Open payOS checkout**.<br>4. In the bank app, scan the payOS QR code and transfer exactly `4.900 VND` with the transfer content shown by payOS.<br>5. Wait until payOS returns to `/guest/payment-result?order=<orderId>`.<br>6. Review **Payment details**. | - The card title shows **Thank you for your payment** and the status badge shows **Payment confirmed**.<br>- **Amount received** is `4.900 VND` (equal to **Order total**) and **System confirmation time** is filled.<br>- `hoangsusp@gmail.com` receives the email "Payment received - Adapt-Learn-Graph". | - Application, mail server and payOS integration are running; the payOS webhook URL points to `/api/v1/payments/payos/webhook`.<br>- The Starter plan price is set to `4.900 VND`.<br>- A completed registration exists for `hoangsusp@gmail.com` (email verified, authenticator enrolled) and the administrator is signed in to it.<br>- A Starter payment order `<orderId>` was created less than 30 minutes ago, its status is **Pending** and its payOS checkout link is available.<br>- The tester has a bank app that supports VietQR. |
| TC-WF01-F08 | Verify that the system can record payment from PayOS webhook. | 1. Open `/guest/checkout?order=<orderId>` and note the **payOS order number** and the payment link ID (last part of the **Open payOS checkout** link `https://pay.payos.vn/web/<paymentLinkId>`).<br>2. Build the webhook `data` object: `orderCode` = payOS order number, `amount`: `4900`, `currency`: `"VND"`, `paymentLinkId` = noted link ID, `reference`: `"QA-WEBHOOK-0001"`, `code`: `"00"`, `desc`: `"success"`, `transactionDateTime`: `"2026-12-02 10:00:00"`, `description`: `"QA webhook"`, `accountNumber`: `"0000000000"`.<br>3. Compute `signature` = HMAC-SHA256 (hex) of the `data` fields sorted by key (`key=value&...`) using the payOS checksum key.<br>4. Send `POST /api/v1/payments/payos/webhook` with body `{"code":"00","desc":"success","success":true,"data":{...},"signature":"<signature>"}`.<br>5. Send the same request again with `amount` changed to `1` and the old signature.<br>6. Refresh `/guest/checkout?order=<orderId>` and review **Payment details**. | - Step 4 returns HTTP 200; step 5 returns HTTP 400 and does not change the order.<br>- The status badge shows **Payment confirmed** and **Amount received** is `4.900 VND`. | - Application and mail server are running with payOS enabled.<br>- The Starter plan price is set to `4.900 VND`.<br>- A completed registration exists for `hoangsusp@gmail.com` and the administrator is signed in to it.<br>- A Starter payment order `<orderId>` exists with status **Pending**, a payOS checkout link and no money transferred.<br>- The tester has the payOS checksum key and an API client (Postman / curl). |
| TC-WF01-F09 | Verify that the System Administrator can check payment status. | 1. Open `/guest/checkout?order=<orderId>` and check that the status badge shows **Pending**.<br>2. Click **Open payOS checkout**.<br>3. On the payOS page, cancel the payment without transferring money.<br>4. When payOS returns to `/guest/payment-result?order=<orderId>`, click **Check payment status**.<br>5. Wait about 3 seconds for the page to refresh and review **Payment details**. | - The status badge shows **Unpaid — retry eligible** and **Amount received** shows `0 VND`.<br>- **Open payOS checkout** is hidden and the **Choose a plan to try again** section is displayed. | - Application and payOS integration are running.<br>- The Starter plan price is set to `4.900 VND`.<br>- A completed registration exists for `hoangsusp@gmail.com` and the administrator is signed in to it.<br>- A Starter payment order `<orderId>` was created less than 30 minutes ago, its status is **Pending** and its payOS checkout link is available. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F07 – Pay with payOS | `UT-WF01-F07-01`, `UT-WF01-F07-02`, `UT-WF01-F07-05` |
| TC-WF01-F08 – Record payOS webhook | `UT-WF01-F07-03`, `UT-WF01-F07-04`, `UT-WF01-F07-05` |
| TC-WF01-F09 – Check payment status | `UT-WF01-F07-06`, `UT-WF01-F07-07`, `UT-WF01-F07-08`, `UT-WF01-F07-02`, `UT-WF01-F07-05` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-F07-01](#ut-wf01-f07-01--create-payos-checkout-link) | Create payOS checkout link | Verify that a payOS checkout link is created only for a valid order, and that a checkout answer from payOS that does not match the order is rejected. | The payOS connection is set up. | `PayOsPaymentGateway` | `create()` | 12 | 2 | 6 | 4 |
| [UT-WF01-F07-02](#ut-wf01-f07-02--process-queued-payment-work) | Process queued payment work | Verify that waiting payment work creates the checkout link or checks the payment with payOS, and is tried again later when payOS cannot give a final answer. | A payment order is waiting to be processed. | `PaymentProcessor` | `processNext()` | 13 | 6 | 3 | 4 |
| [UT-WF01-F07-03](#ut-wf01-f07-03--accept-payos-payment-notification) | Accept payOS payment notification | Verify that a payment notification from payOS is recorded only when payOS payments are switched on and the notification is genuine. | payOS payments are switched on for the environment. | `PaymentProcessor` | `webhook()` | 7 | 2 | 4 | 1 |
| [UT-WF01-F07-04](#ut-wf01-f07-04--verify-payos-notification-authenticity) | Verify payOS notification authenticity | Verify that only correctly signed and complete payOS payment notifications are accepted, and that changed or malformed notifications are rejected. | The payOS connection is set up. | `PayOsPaymentGateway` | `verifyWebhook()` | 13 | 2 | 7 | 4 |
| [UT-WF01-F07-05](#ut-wf01-f07-05--record-payment-result-on-the-order) | Record payment result on the order | Verify that a payment result updates the order correctly: full payment confirms it, partial payment needs checking, a cancelled checkout allows a new attempt, and wrong, reused or excess payments are flagged for review. | A payment order exists for the payOS order number. | `JpaPaymentProcessingStore` | `record()` | 13 | 4 | 5 | 4 |
| [UT-WF01-F07-06](#ut-wf01-f07-06--request-payment-status-check) | Request payment status check | Verify that only the person who placed the order, or an administrator allowed to see billing, can ask the system to check the payment status. | The user is signed in and a payment order exists. | `SubscriptionLifecycleService` | `reconcile()` | 8 | 2 | 4 | 2 |
| [UT-WF01-F07-07](#ut-wf01-f07-07--schedule-payment-status-check) | Schedule payment status check | Verify that a status check schedules the right next step for the order (create the checkout, check the payment or activate the subscription) without duplicating work. | A payment order exists. | `JpaPaymentProcessingStore` | `schedule()` | 9 | 4 | 2 | 3 |
| [UT-WF01-F07-08](#ut-wf01-f07-08--query-payment-status-from-payos) | Query payment status from payOS | Verify that the latest payment status is read from payOS, a checkout unknown to payOS is reported as not found, and an inconsistent or failed payOS answer is never treated as paid. | The payOS connection is set up and the order has been sent to payOS. | `PayOsPaymentGateway` | `query()` | 12 | 3 | 5 | 4 |
| **Total** | | | | | | **87** | 25 | 36 | 26 |

### 2.3 Unit Test Specifications

#### UT-WF01-F07-01 – Create payOS checkout link

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-01 |
| Function Name | Create payOS checkout link |
| Class Name | `PayOsPaymentGateway` |
| Method Signature | `Observation create(CreateRequest request)` |
| Test Class | `PayOsPaymentGatewayTest` |
| Test Requirement | Verify that a payOS checkout link is created only for a valid order, and that a checkout answer from payOS that does not match the order is rejected. |
| Created By | |
| Executed By | |
| Lines of Code | 33 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 2 | 6 | 4 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | payOS is configured with valid credentials (checksum key isolated-test-checksum) | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | payOS credentials are not configured |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | payOS answers with a signed pending checkout matching the order code, amount and expiry (VND) | O | O | O |  |  |  |  |  |  | O |  |  |
|  |  | payOS answers with a signed pending checkout whose amount is 1 VND instead of the order amount |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | payOS checkout is link-123 at https://pay.payos.vn/web/link-123 | O | O | O |  |  |  |  |  | O |  |  |  |
|  |  | payOS checkout is link-123 at the insecure address http://pay.example.test/web/link-123 |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | payOS fails with a server error (HTTP 500) |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **orderCode** | 123 | O |  | O |  | O | O | O | O | O | O | O | O |
|  |  | 1,234,567 |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **amount** | 4,900 | O | O | O | O |  | O | O | O | O | O | O | O |
|  |  | 0 |  |  |  |  | O |  |  |  |  |  |  |  |
|  | **planName** | "Starter" | O |  |  | O | O |  | O | O | O | O | O | O |
|  |  | "Gói Pro" |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "!!" |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | " " (blank) |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **expiresAt** | 2026-10-23T04:30:00Z | O | O | O | O | O | O |  |  | O | O | O | O |
|  |  | null |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Epoch second 2,147,483,648 (`Integer.MAX_VALUE + 1`) |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **returnUrl** | "https://example.test/guest/payment-result?order=order-starter" | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **cancelUrl** | "https://example.test/guest/payment-result?order=order-starter" | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Observation(123, link-123, 4900 VND, PENDING, https://pay.payos.vn/web/link-123, CREATE)` | O |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Observation(1234567, link-123, 4900 VND, PENDING, https://pay.payos.vn/web/link-123, CREATE)` |  | O |  |  |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT` |  |  |  | O | O | O | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `PAYMENT_EXCEPTION` |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` |  |  |  |  |  |  |  |  |  |  | O | O |
|  | **Log Message** | "Invalid provider order or expiry." |  |  |  | O | O | O | O | O |  |  |  |  |
|  |  | "The provider checkout response does not match the stored order." |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | "payOS did not confirm the operation. Reconcile the existing order before retrying." |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "payOS is not configured. Contact the platform operator." |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | B | A | A | B | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-02 – Process queued payment work

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-02 |
| Function Name | Process queued payment work |
| Class Name | `PaymentProcessor` |
| Method Signature | `boolean processNext()` |
| Test Class | `PaymentProcessorTest` |
| Test Requirement | Verify that waiting payment work creates the checkout link or checks the payment with payOS, and is tried again later when payOS cannot give a final answer. |
| Created By | |
| Executed By | |
| Lines of Code | 36 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 6 | 3 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-10-23T04:00:00Z (T0); site address is https://example.test | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | payOS payment is enabled | O | O | O |  | O | O | O | O | O | O | O | O |  |
|  |  | payOS payment is disabled |  |  |  | O |  |  |  |  |  |  |  |  | O |
|  |  | Order "order-starter": Starter plan, 4,900 VND, payOS order code 123 |  | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | No payment work is waiting | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Waiting work: activate the subscription of order "order-starter" |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Waiting work: create the payOS checkout of order "order-starter" |  |  | O | O | O | O |  | O |  | O |  |  | O |
|  |  | Waiting work: check the payment status of order "order-starter" |  |  |  |  |  |  | O |  | O |  | O | O |  |
|  |  | Order is already paid |  | O |  |  |  |  |  |  |  |  |  | O | O |
|  |  | Order was settled by the development payment bypass |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Order is a guest order with unknown payment state and no checkout link yet |  |  |  | O | O |  |  | O |  | O |  |  |  |
|  |  | Order is a workspace order of org-acme with unknown payment state and no checkout link yet |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Order is a guest order awaiting payment on checkout link-123 |  |  |  |  |  |  | O |  | O |  | O |  |  |
|  |  | Order expires in 30 minutes (T0 + 1800 s) |  |  |  | O | O | O | O |  | O | O | O |  |  |
|  |  | Order expires exactly now (T0) |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Organization org-acme has workspace address acme-learning |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | payOS has no checkout for order code 123 yet |  |  |  |  | O | O |  | O |  |  |  |  |  |
|  |  | payOS reports the order as paid (4,900 VND) |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | payOS cannot find checkout link-123 of order code 123 |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | payOS is unreachable when checking order code 123 |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | payOS answer for checkout link-123 does not match the order |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | payOS creates the checkout at https://pay.payos.vn/web/link-123 |  |  |  |  | O | O |  |  |  |  |  |  |  |
| **Confirm** | **Return** | `false` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `true` |  | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **Exception** | None | O | O | O | O | O | O | O |  |  | O | O | O | O |
|  |  | None (internal `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` is caught and turned into a retry) |  |  |  |  |  |  |  | O | O |  |  |  |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | B | N | N | N | N | N | N | B | A | A | A | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-03 – Accept payOS payment notification

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-03 |
| Function Name | Accept payOS payment notification |
| Class Name | `PaymentProcessor` |
| Method Signature | `void webhook(String payload)` |
| Test Class | `PaymentProcessorTest` |
| Test Requirement | Verify that a payment notification from payOS is recorded only when payOS payments are switched on and the notification is genuine. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 | 4 | 1 | 7 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-10-23T04:00:00Z | O | O | O | O | O | O | O |
|  |  | payOS payment is enabled | O | O | O | O | O | O |  |
|  |  | payOS payment is disabled |  |  |  |  |  |  | O |
|  |  | payOS notification is genuine and reports a payment of 4,900 VND | O |  |  |  |  |  |  |
|  |  | payOS notification is genuine and reports an unsuccessful payment of 4,900 VND |  | O |  |  |  |  |  |
|  |  | Notification fails the authenticity check |  |  | O |  |  |  |  |
|  |  | Notification is rejected for its size |  |  |  | O |  |  |  |
|  |  | Notification is genuine but misses required payment data |  |  |  |  | O |  |  |
|  |  | payOS credentials are not configured |  |  |  |  |  | O |  |
|  | **payload** | Payload of 262,145 bytes |  |  |  | O |  |  |  |
|  |  | "{}" |  |  |  |  |  |  | O |
|  | **orderCode** | 123 | O | O | O |  | O | O |  |
|  | **amount** | 4900 | O | O |  |  | O | O |  |
|  |  | 1 (changed after signing) |  |  | O |  |  |  |  |
|  | **code** | "00" | O |  | O |  | O | O |  |
|  |  | "01" |  | O |  |  |  |  |  |
|  | **reference** | "transfer-123" | O | O | O |  |  | O |  |
|  |  | "" (empty) |  |  |  |  | O |  |  |
|  | **transactionDateTime** | "2026-10-22 19:00:00" | O | O | O |  | O | O |  |
|  | **currency** | "VND" | O | O | O |  | O | O |  |
|  | **paymentLinkId** | "link-123" | O | O | O |  | O | O |  |
|  | **signature** | HMAC-SHA256 hex of `data` with checksum key isolated-test-checksum | O | O |  |  | O | O |  |
|  |  | HMAC-SHA256 hex of `data` computed while `amount` was 4900 (before change) |  |  | O |  |  |  |  |
| **Confirm** | **Return** | `void` | O | O |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT` (HTTP 400) |  |  | O | O | O |  |  |
|  |  | `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` (HTTP 503) |  |  |  |  |  | O | O |
|  | **Log Message** | "Webhook authenticity or format is invalid." |  |  | O |  |  |  |  |
|  |  | "Invalid webhook payload size." |  |  |  | O |  |  |  |
|  |  | "Incomplete verified webhook data." |  |  |  |  | O |  |  |
|  |  | "payOS is not configured. Contact the platform operator." |  |  |  |  |  | O |  |
|  |  | "PayOS is disabled in this development environment." |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |

#### UT-WF01-F07-04 – Verify payOS notification authenticity

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-04 |
| Function Name | Verify payOS notification authenticity |
| Class Name | `PayOsPaymentGateway` |
| Method Signature | `Observation verifyWebhook(String payload)` |
| Test Class | `PayOsPaymentGatewayTest` |
| Test Requirement | Verify that only correctly signed and complete payOS payment notifications are accepted, and that changed or malformed notifications are rejected. |
| Created By | |
| Executed By | |
| Lines of Code | 40 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 7 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | payOS is configured with valid credentials (checksum key isolated-test-checksum) | O | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | payOS credentials are not configured |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **payload** | "not-json" |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | null |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Payload of 262,145 bytes |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **orderCode** | 123 | O | O | O | O |  |  |  |  | O | O | O | O | O |
|  |  | "123" (text) |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  | **amount** | 4900 | O | O |  | O |  |  |  | O | O |  | O | O | O |
|  |  | 1 |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | 0 |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  | **code** | "00" | O |  | O | O |  |  |  | O | O | O | O | O | O |
|  |  | "01" |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  | **reference** | "transfer-123" | O | O | O | O |  |  |  | O |  | O | O | O | O |
|  |  | "" (empty) |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **transactionDateTime** | "2026-10-22 19:00:00" | O | O | O | O |  |  |  | O | O | O |  |  | O |
|  |  | "" (empty) |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "22/10/2026 19:00" |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **currency** | "VND" | O | O | O | O |  |  |  | O | O | O | O | O | O |
|  | **paymentLinkId** | "link-123" | O | O | O | O |  |  |  | O | O | O | O | O | O |
|  | **signature** | HMAC-SHA256 hex of `data` with checksum key isolated-test-checksum | O | O |  |  |  |  |  | O | O | O | O | O | O |
|  |  | HMAC-SHA256 hex of `data` computed while `amount` was 4900 (before change) |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "abc" |  |  |  | O |  |  |  |  |  |  |  |  |  |
| **Confirm** | **Return** | `Observation(123, link-123, 4900 VND, PAID, transfer-123, 2026-10-22T12:00:00Z, WEBHOOK)` | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Observation(123, link-123, 4900 VND, UNSUCCESSFUL, transfer-123, 2026-10-22T12:00:00Z, WEBHOOK)` |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Observation(123, link-123, 0 VND, PAID, transfer-123, 2026-10-22T12:00:00Z, WEBHOOK)` |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `Observation(123, link-123, 4900 VND, PAID, transfer-123, null, WEBHOOK)` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  |  |  | O | O |  |  |
|  |  | `SubscriptionFailure` – `INVALID_INPUT` |  |  | O | O | O | O | O | O | O |  |  | O |  |
|  |  | `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Webhook authenticity or format is invalid." |  |  | O | O | O |  |  | O |  |  |  |  |  |
|  |  | "Invalid webhook payload size." |  |  |  |  |  | O | O |  |  |  |  |  |  |
|  |  | "Incomplete verified webhook data." |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "The provider transaction timestamp has an unsupported format." |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "payOS is not configured. Contact the platform operator." |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | A | A | A | B | B | A | B | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-05 – Record payment result on the order

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-05 |
| Function Name | Record payment result on the order |
| Class Name | `JpaPaymentProcessingStore` |
| Method Signature | `void record(Observation observation, Instant now)` |
| Test Class | `JpaPaymentProcessingStoreTest` |
| Test Requirement | Verify that a payment result updates the order correctly: full payment confirms it, partial payment needs checking, a cancelled checkout allows a new attempt, and wrong, reused or excess payments are flagged for review. |
| Created By | |
| Executed By | |
| Lines of Code | 66 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 4 | 5 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-10-23T04:00:00Z (T0) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Order "order-starter": Starter plan, 4,900 VND, payOS order code 123, purchase intent "intent-starter" | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | Order is a guest order of registration "reg-acme", owned by owner@example.test | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | Order can be locked for update | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | Order code 123 is awaiting payment on checkout link-123, nothing paid yet | O | O |  |  | O | O |  | O | O | O |  | O | O |
|  |  | Order code 123 is already paid on checkout link-123 |  |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | Order code 123 is still creating its checkout (no link yet) |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Order code 123 is awaiting payment on checkout link-123, 2,000 VND already received |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | No order has payOS order code 999 |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | Transfer "transfer-123" is not used by any other order | O | O | O |  | O | O |  |  | O |  |  |  |  |
|  |  | Transfer "transfer-123" was already used by another order |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | This payment evidence is new | O |  | O | O | O | O | O | O | O | O | O | O | O |
|  |  | This payment evidence was already recorded |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Order has not been replaced by a newer order | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Order has been replaced by a newer order |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | No order has been applied to purchase intent "intent-starter" yet | O |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | No subscription activation is waiting for the order; order revision is 1 | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  |  | Payment-confirmed notice has not been queued before | O |  |  |  |  |  |  |  |  |  |  |  |  |
|  | **source** | "WEBHOOK" | O | O | O | O | O | O |  | O | O |  |  |  |  |
|  |  | "CREATE" |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "QUERY" |  |  |  |  |  |  |  |  |  | O | O | O | O |
|  | **status** | "PAID" | O | O | O | O | O | O |  | O |  |  |  | O | O |
|  |  | "PENDING" |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "UNSUCCESSFUL" |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "CANCELLED" |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  | **orderCode** | 123 | O | O | O |  | O | O | O | O | O | O | O | O | O |
|  |  | 999 (unknown) |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **amount** | 4900 | O | O | O | O |  |  | O | O | O | O | O | O | O |
|  |  | 2000 |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | 5000 |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  | **paidAmount** | null | O | O | O | O | O | O | O | O | O |  |  |  |  |
|  |  | 0 |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | 5000 |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | 4900 |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **currency** | "VND" | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **paymentLinkId** | "link-123" | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **reference** | "transfer-123" | O | O | O | O | O | O |  | O | O |  |  |  |  |
|  |  | null |  |  |  |  |  |  | O |  |  | O | O | O | O |
|  | **checkoutUrl** | null | O | O | O | O | O | O |  | O | O | O | O | O | O |
|  |  | "https://pay.payos.vn/web/link-123" |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **providerPaidAt** | 2026-10-22T12:00:00Z | O | O | O | O | O | O |  | O | O |  |  |  |  |
|  |  | null |  |  |  |  |  |  | O |  |  | O | O | O | O |
|  | **payloadDigest** | "a" repeated 64 times | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **now** | `T0` | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | A | B | A | N | A | N | N | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-06 – Request payment status check

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-06 |
| Function Name | Request payment status check |
| Class Name | `SubscriptionLifecycleService` |
| Method Signature | `Status reconcile(UUID orderId)` |
| Test Class | `SubscriptionLifecycleServiceTest` |
| Test Requirement | Verify that only the person who placed the order, or an administrator allowed to see billing, can ask the system to check the payment status. |
| Created By | |
| Executed By | |
| Lines of Code | 5 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 2 | 4 | 2 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-10-23T04:00:00Z | O | O | O | O | O | O | O | O |
|  |  | Signed in as owner@example.test within registration "reg-acme" | O |  |  | O |  |  |  | O |
|  |  | Signed in as owner@example.test within another registration ("reg-other") |  |  |  |  | O |  |  |  |
|  |  | Signed in as other@example.test within registration "reg-acme" |  |  |  |  |  | O |  |  |
|  |  | Signed in as a workspace member (no registration) |  | O | O |  |  |  | O |  |
|  |  | Order "order-starter" is a guest order of "reg-acme" by owner@example.test, awaiting payment | O |  |  |  | O | O |  |  |
|  |  | Order "order-starter" is a guest order of "reg-acme" by owner@example.test, already paid |  |  |  |  |  |  |  | O |
|  |  | Order "order-starter" is a workspace order of org-acme, awaiting payment |  | O |  |  |  |  | O |  |
|  |  | Order "order-starter" belongs to registration "reg-acme" without organization, awaiting payment |  |  | O |  |  |  |  |  |
|  |  | Order "order-starter" does not exist |  |  |  | O |  |  |  |  |
|  |  | Registration "reg-acme" has set up the workspace of org-acme | O |  | O |  |  |  |  | O |
|  |  | User is allowed to view billing of org-acme |  | O | O |  |  |  |  |  |
|  |  | User is not allowed to view billing of org-acme |  |  |  |  |  |  | O |  |
|  |  | Order has not been applied to a subscription yet | O | O | O |  |  |  |  | O |
|  | **orderId** | "order-starter" | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Status(order-starter PENDING, NOT_APPLIED, Setup(org-acme))` | O |  | O |  |  |  |  |  |
|  |  | `Status(order-starter PENDING, NOT_APPLIED, null)` |  | O |  |  |  |  |  |  |
|  |  | `Status(order-starter PAID, NOT_APPLIED, Setup(org-acme))` |  |  |  |  |  |  |  | O |
|  | **Exception** | None | O | O | O |  |  |  |  | O |
|  |  | `SubscriptionFailure` – `NOT_FOUND` |  |  |  | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `FORBIDDEN` |  |  |  |  | O | O | O |  |
|  | **Log Message** | "Order not found." |  |  |  | O |  |  |  |  |
|  |  | "This order belongs to another purchase context." |  |  |  |  | O | O |  |  |
|  |  | "Denied" (propagated unchanged from the access check) |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | A | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-07 – Schedule payment status check

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-07 |
| Function Name | Schedule payment status check |
| Class Name | `JpaPaymentProcessingStore` |
| Method Signature | `void schedule(UUID orderId, Instant now)` |
| Test Class | `JpaPaymentProcessingStoreTest` |
| Test Requirement | Verify that a status check schedules the right next step for the order (create the checkout, check the payment or activate the subscription) without duplicating work. |
| Created By | |
| Executed By | |
| Lines of Code | 8 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 9 | 4 | 2 | 3 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is 2026-10-23T04:00:00Z (T0) | O | O | O | O | O | O | O | O | O |
|  |  | Order "order-starter" belongs to purchase intent "intent-starter" | O | O | O | O | O | O | O |  | O |
|  |  | Order is a guest order of "reg-acme" awaiting payment on checkout link-123 | O |  |  |  | O |  |  |  | O |
|  |  | Order is a guest order of "reg-acme" partially paid on checkout link-123 |  | O |  |  |  |  |  |  |  |
|  |  | Order is a guest order of "reg-acme" fully paid on checkout link-123 |  |  | O |  |  |  |  |  |  |
|  |  | Order is a guest order of "reg-acme" still creating its checkout (no link yet) |  |  |  | O |  |  |  |  |  |
|  |  | Order is a workspace order of org-acme awaiting payment on checkout link-123 |  |  |  |  |  | O |  |  |  |
|  |  | Order is a guest order of "reg-acme" flagged for payment review on checkout link-123 |  |  |  |  |  |  | O |  |  |
|  |  | Order "order-starter" does not exist |  |  |  |  |  |  |  | O |  |
|  |  | No matching follow-up work is waiting for the order | O | O | O | O |  | O | O |  | O |
|  |  | A payment status check is already waiting for the order |  |  |  |  | O |  |  |  |  |
|  |  | Order revision is 4 | O | O | O | O |  | O | O |  |  |
|  |  | Order revision cannot be read |  |  |  |  |  |  |  |  | O |
|  | **orderId** | "order-starter" | O | O | O | O | O | O | O | O | O |
|  | **now** | `T0` | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O | O | O | O | O | O | O |  |  |
|  | **Exception** | None | O | O | O | O | O | O | O |  |  |
|  |  | `NoSuchElementException` |  |  |  |  |  |  |  | O | O |
|  | **Log Message** | "No value present" |  |  |  |  |  |  |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | B | B | N | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |

#### UT-WF01-F07-08 – Query payment status from payOS

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-F07-08 |
| Function Name | Query payment status from payOS |
| Class Name | `PayOsPaymentGateway` |
| Method Signature | `Optional<Observation> query(long orderCode, String verifiedLinkId, String verifiedCurrency)` |
| Test Class | `PayOsPaymentGatewayTest` |
| Test Requirement | Verify that the latest payment status is read from payOS, a checkout unknown to payOS is reported as not found, and an inconsistent or failed payOS answer is never treated as paid. |
| Created By | |
| Executed By | |
| Lines of Code | 27 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 3 | 5 | 4 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | payOS is configured with valid credentials (checksum key isolated-test-checksum) | O | O | O | O | O | O | O | O | O | O | O |  |
|  |  | payOS credentials are not configured |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | payOS reports checkout link-123 of order 123 as fully paid (4,900 of 4,900 VND) | O |  |  | O | O |  |  |  |  |  |  |  |
|  |  | payOS reports checkout link-123 of order 123 as pending (0 of 4,900 VND paid) |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | payOS reports checkout link-123 of order 123 as cancelled (0 VND paid) |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | payOS answers with paid data for a different order code (124) |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | payOS reports the checkout as not found (HTTP 404, code 101) |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | payOS reports that the payment link does not exist (HTTP 200, code 101, no data) |  |  |  |  |  |  |  | O | O |  |  |  |
|  |  | payOS fails with a server error (HTTP 500, code 101) |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | payOS answers with an empty body (HTTP 200) |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **orderCode** | 123 | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **verifiedLinkId** | "link-123" | O | O | O |  |  |  |  |  | O |  |  |  |
|  |  | "another-link" |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | null |  |  |  | O |  | O | O | O |  | O | O | O |
|  | **verifiedCurrency** | "VND" | O | O | O |  | O |  |  |  | O |  |  |  |
|  |  | null |  |  |  | O |  | O | O | O |  | O | O | O |
| **Confirm** | **Return** | `Optional(Observation(123, link-123, 4900, paid 4900, VND, PAID, QUERY))` | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `Optional(Observation(123, link-123, 4900, paid 0, VND, PENDING, QUERY))` |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `Optional(Observation(123, link-123, 4900, paid 0, VND, CANCELLED, QUERY))` |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | `Optional(Observation(123, link-123, 4900, paid 4900, null, PAID, QUERY))` |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | `Optional.empty()` |  |  |  |  |  |  | O | O |  |  |  |  |
|  | **Exception** | None | O | O | O | O |  |  | O | O |  |  |  |  |
|  |  | `SubscriptionFailure` – `PAYMENT_EXCEPTION` |  |  |  |  | O | O |  |  |  |  |  |  |
|  |  | `SubscriptionFailure` – `PROVIDER_UNAVAILABLE` |  |  |  |  |  |  |  |  | O | O | O | O |
|  | **Log Message** | "The provider status response does not match the stored order." |  |  |  |  | O | O |  |  |  |  |  |  |
|  |  | "payOS did not confirm the operation. Reconcile the existing order before retrying." |  |  |  |  |  |  |  |  | O | O | O |  |
|  |  | "payOS is not configured. Contact the platform operator." |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | B | A | A | B | B | B | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |
