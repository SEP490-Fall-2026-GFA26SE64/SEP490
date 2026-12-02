# Subscription Payment – Test Cases

| Item | Value |
| --- | --- |
| Feature | Subscription Payment |
| Test requirement | Verify that user's payment is actually recorded and verified successfully |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F07 | Verify that the System Administrator can pay the order with payOS. | 1. On **Your workspace is taking shape** (`/guest/checkout?order=<orderId>`), click **Open payOS checkout**.<br>2. Scan the bank QR code and transfer the exact amount and transfer content shown by payOS.<br>3. Wait until payOS returns to `/guest/payment-result?order=<orderId>`.<br>4. Review **Payment details**. | - The title shows **Thank you for your payment**.<br>- **Payment details** shows **Amount received** equal to **Order total** and a **System confirmation time**.<br>- A payment confirmation email is sent to the login email. | - A payment order for Starter (4.900 VND) exists with status **Pending**.<br>- payOS is enabled and the webhook URL is registered.<br>- The tester has a bank app that supports VietQR. |
| TC-WF01-F08 | Verify that the system can record payment from PayOS webhook. | 1. Build a payOS webhook payload for the order's payOS order number.<br>2. Sign the `data` object with the payOS checksum key.<br>3. Send `POST /api/v1/payments/payos/webhook` with the payload.<br>4. Open `/guest/checkout?order=<orderId>` and review the payment status. | - The webhook is accepted (HTTP 200).<br>- The order status becomes **Payment confirmed** only when the signature is valid, the code is `00` and the amount equals the order total. | - A payment order for Starter (4.900 VND) exists with status **Pending**.<br>- payOS is enabled; the tester has the payOS checksum key and an API client (Postman / curl). |
| TC-WF01-F09 | Verify that the System Administrator can check payment status. | 1. On **Your workspace is taking shape**, click **Check payment status**.<br>2. Wait for the page to refresh (about 3 seconds). | - The system queries payOS and updates the order with the payOS result.<br>- **Payment details** and the payment status show the latest verified result. | - A payment order for Starter (4.900 VND) exists and is not **Payment confirmed**.<br>- payOS is enabled. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used. Passed/Failed, Executed Date and Defect ID are filled in when the tests are run.

Test data: Starter order – total 4.900 VND; checkout expires 30 minutes after the order is created.

### TC-WF01-F07 – Pay with payOS

| Function Code | TC-WF01-F07 | Function Name | Pay subscription order with payOS |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can pay the order with payOS | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 2 / 1 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  |  | Order status Pending | O | O | O | O | O |
|  | Checkout time | Within 30 minutes | O | O | O | O | X |
|  |  | More than 30 minutes | X | X | X | X | O |
|  | Amount transferred | 4.900 VND (exact) | O | X | X | X | X |
|  |  | 2.000 VND (partial) | X | X | O | X | X |
|  |  | None | X | O | X | O | O |
|  | Action | Pay on payOS | O | X | O | X | X |
|  |  | Cancel on payOS | X | X | X | O | X |
|  |  | Open order page only | X | O | X | X | O |
| **Confirm** | Return | Payment confirmed, Amount received 4.900 VND, confirmation email sent | O | X | X | X | X |
|  |  | Pending, Amount received "Not yet known" | X | O | X | X | X |
|  |  | Payment needs reconciliation, Amount received 2.000 VND | X | X | O | X | X |
|  |  | Unpaid — retry eligible, **Choose a plan to try again** displayed (within 1 minute) | X | X | X | O | X |
|  |  | **Open payOS checkout** hidden | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O |
|  | Log message | "Thank you for your payment" | O | X | X | X | X |
|  |  | "Complete your payment" | X | O | X | O | X |
|  |  | "The full amount has not been verified. Do not create another order; check this payment first." | X | X | O | X | X |
|  |  | "The checkout deadline has passed. Check payment status before trying again; a delayed transfer may still be processing." | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | A | B | B |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |

### TC-WF01-F08 – Verify payOS webhook

| Function Code | TC-WF01-F08 | Function Name | Verify and record payOS payment webhook |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the system can record payment from PayOS webhook | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 1 / 4 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O | O |
|  |  | payOS enabled | O | O | O | O | O | O | X |
|  |  | payOS disabled (development) | X | X | X | X | X | X | O |
|  |  | Same webhook already recorded | X | O | X | X | X | X | X |
|  | Signature | Valid | O | O | X | O | O | O | O |
|  |  | Invalid | X | X | O | X | X | X | X |
|  | orderCode | Order's payOS order number | O | O | O | O | O | X | O |
|  |  | Unknown order number | X | X | X | X | X | O | X |
|  | amount | 4.900 (equal) | O | O | O | X | X | O | O |
|  |  | 2.000 (less) | X | X | X | O | X | X | X |
|  |  | 5.000 (greater) | X | X | X | X | O | X | X |
|  | code | "00" | O | O | O | O | O | O | O |
| **Confirm** | Return | HTTP 200, order Payment confirmed | O | X | X | X | X | X | X |
|  |  | HTTP 200, order unchanged (Payment confirmed, no duplicate) | X | O | X | X | X | X | X |
|  |  | HTTP 400, order unchanged | X | X | O | X | X | X | X |
|  |  | HTTP 200, order Payment needs reconciliation | X | X | X | O | X | X | X |
|  |  | HTTP 200, order Payment exception — action required | X | X | X | X | O | X | X |
|  |  | HTTP 200, no order changed | X | X | X | X | X | O | X |
|  |  | HTTP 503, order unchanged | X | X | X | X | X | X | O |
|  | Exception | None | O | O | X | O | X | O | X |
|  |  | INVALID_INPUT | X | X | O | X | X | X | X |
|  |  | PROVIDER_TERMS_MISMATCH | X | X | X | X | O | X | X |
|  |  | PROVIDER_UNAVAILABLE | X | X | X | X | X | X | O |
|  | Log message | None | O | O | X | O | O | O | X |
|  |  | "Webhook authenticity or format is invalid." | X | X | O | X | X | X | X |
|  |  | "PayOS is disabled in this development environment." | X | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | B | A | B | A | A | A |
| | Passed / Failed | |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |

### TC-WF01-F09 – Check payment status

| Function Code | TC-WF01-F09 | Function Name | Check payment status with payOS |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can check payment status | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 2 / 1 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  |  | payOS reachable | O | O | O | O | X |
|  |  | payOS unreachable | X | X | X | X | O |
|  | payOS result | Paid 4.900 VND, webhook not received | O | X | X | X | X |
|  |  | Not paid, checkout open | X | O | X | X | O |
|  |  | Not paid, checkout expired | X | X | O | X | X |
|  |  | Paid 2.000 VND | X | X | X | O | X |
|  | Action | Click **Check payment status** | O | O | O | O | O |
| **Confirm** | Return | Payment confirmed, Amount received 4.900 VND | O | X | X | X | X |
|  |  | Pending | X | O | X | X | X |
|  |  | Unpaid — retry eligible, **Choose a plan to try again** displayed | X | X | O | X | X |
|  |  | Payment needs reconciliation, Amount received 2.000 VND | X | X | X | O | X |
|  |  | Status unchanged, warning with order failure code | X | X | X | X | O |
|  | Exception | None | O | O | O | O | X |
|  |  | PROVIDER_UNAVAILABLE | X | X | X | X | O |
|  | Log message | None | O | O | O | X | X |
|  |  | "The full amount has not been verified. Do not create another order; check this payment first." | X | X | X | O | X |
|  |  | "Processing needs attention. Your recorded payment is preserved. Refresh the status or contact your platform administrator with the order number." | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | B | A |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |
