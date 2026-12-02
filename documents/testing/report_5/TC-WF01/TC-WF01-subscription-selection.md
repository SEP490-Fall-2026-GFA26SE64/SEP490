# Subscription Selection – Test Cases

| Item | Value |
| --- | --- |
| Feature | Subscription Selection |
| Test requirement | Verify that user can select available subscription plans |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F04 | Verify that the System Administrator can view the available subscription plans. | 1. After completing the registration, click **Continue to subscription plans** (or open `/guest/plans`).<br>2. Wait until the page **Choose a plan for your team** finishes loading.<br>3. Review each plan card. | - The page **Choose a plan for your team** is displayed.<br>- Every available plan is displayed as a card with its **name**, **total price (VND)**, **Total for _n_ month(s)**, **description**, **number of employee accounts**, **duration** and a **Select _plan name_** button. | - The registration is complete and the browser has the registration session.<br>- No payment order exists for this registration.<br>- At least one subscription plan is configured by the Platform Administrator. |
| TC-WF01-F05 | Verify that the System Administrator can select a subscription plan and review its purchase terms. | 1. On **Choose a plan for your team**, click **Select _plan name_** on one plan card.<br>2. In the **Confirm purchase terms** dialog, review the plan name, duration, employee accounts and total price. | - The **Confirm purchase terms** dialog is opened.<br>- The dialog shows the same name, duration, employee accounts and total price as the selected plan card.<br>- No payment order is created until **Create payment order** is clicked. | - The page **Choose a plan for your team** displays the plan cards. |
| TC-WF01-F06 | Verify that the System Administrator can create a payment order for the selected plan. | 1. In the **Confirm purchase terms** dialog of the selected plan, click **Create payment order**.<br>2. Wait until the request finishes. | - A payment order is created for the selected plan.<br>- The user is redirected to `/guest/checkout?order=<orderId>` and the page **Your workspace is taking shape** shows the order and payment status. | - The **Confirm purchase terms** dialog of the selected plan is open.<br>- The payment provider (payOS) or development bypass is configured. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID. Passed/Failed, Executed Date and Defect ID are filled in when the tests are run.

Test data (seeded plans): **Starter** – 4.900 VND, 1 month, 20 seats; **Growth** – 12.250 VND, 1 month, 50 seats; **Enterprise** – 24.500 VND, 1 month, 200 seats.

### TC-WF01-F04 – View available plans

| Function Code | TC-WF01-F04 | Function Name | View available subscription plans |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can view the available subscription plans | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 / 3 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | X | O | O |
|  |  | Database unavailable | X | X | X | X | O | X | X |
|  |  | Browser offline | X | X | X | X | X | O | X |
|  | Registration | Complete | O | O | X | O | O | O | X |
|  |  | Incomplete (MFA not enrolled) | X | X | O | X | X | X | X |
|  |  | None (signed out) | X | X | X | X | X | X | O |
|  | Plans | 3 plans | O | X | O | X | O | O | O |
|  |  | 0 plans | X | X | X | O | X | X | X |
|  |  | 3 plans, order already exists | X | O | X | X | X | X | X |
|  | Action | Open `/guest/plans` | O | O | O | O | O | O | O |
| **Confirm** | Return | 3 plan cards displayed | O | X | X | X | X | X | X |
|  |  | Existing order status displayed | X | O | X | X | X | X | X |
|  |  | **Resume registration** link displayed | X | X | O | X | X | X | O |
|  |  | Empty plan list | X | X | X | O | X | X | X |
|  |  | Error alert displayed | X | X | X | X | O | O | X |
|  | Exception | None | O | O | O | O | X | X | O |
|  |  | SERVICE_UNAVAILABLE | X | X | X | X | O | X | X |
|  |  | Network error | X | X | X | X | X | O | X |
|  | Log message | None | O | O | X | X | X | X | X |
|  |  | "Sign in to view your saved registration and payment." | X | X | O | X | X | X | O |
|  |  | "No plans are available. Contact the platform administrator." | X | X | X | O | X | X | X |
|  |  | "Service is temporarily unavailable. Please retry in a few moments." | X | X | X | X | O | X | X |
|  |  | "Unable to connect to the server. Please check your connection and try again." | X | X | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | A | B | A | A | B |
| | Passed / Failed | |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |

### TC-WF01-F05 – Select plan

| Function Code | TC-WF01-F05 | Function Name | Select subscription plan and review purchase terms |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can select an available subscription plan | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 3 / 0 / 3 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  |  | Plan cards displayed | O | O | O | O | O | O |
|  | Selected plan | Starter | O | X | X | O | O | X |
|  |  | Growth | X | O | X | X | X | X |
|  |  | Enterprise | X | X | O | X | X | X |
|  |  | Starter → Growth | X | X | X | X | X | O |
|  | Action | Click **Select** | O | O | O | X | X | X |
|  |  | **Select** → **X** | X | X | X | O | X | X |
|  |  | **Select** → **Esc** | X | X | X | X | O | X |
|  |  | **Select** → **X** → **Select** | X | X | X | X | X | O |
| **Confirm** | Return | Dialog shows selected plan terms | O | O | O | X | X | X |
|  |  | Dialog closed, no order | X | X | X | O | O | X |
|  |  | Dialog shows Growth terms | X | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O | O |
|  | Log message | None | O | O | O | O | O | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | B | B | B |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F06 – Create payment order

| Function Code | TC-WF01-F06 | Function Name | Create payment order for the selected plan |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can create a payment order for the selected plan | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 / 3 / 1 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  |  | Starter dialog open | O | O | O | O | O | O |
|  |  | Plan unchanged | O | O | X | O | O | X |
|  |  | Plan changed after page load | X | X | O | X | X | O |
|  |  | Order created in another tab | X | X | X | O | X | X |
|  |  | Database unavailable | X | X | X | X | O | X |
|  | Action | Click **Create payment order** | O | X | O | O | O | X |
|  |  | Double-click **Create payment order** | X | O | X | X | X | X |
|  |  | **Try again** → **Select** → **Create payment order** | X | X | X | X | X | O |
| **Confirm** | Return | 1 order created, redirect to `/guest/checkout` | O | O | X | X | X | X |
|  |  | 1 order with latest terms, redirect to `/guest/checkout` | X | X | X | X | X | O |
|  |  | Error in dialog, no order | X | X | O | O | O | X |
|  | Exception | None | O | O | X | X | X | O |
|  |  | CONFLICT | X | X | O | O | X | X |
|  |  | SERVICE_UNAVAILABLE | X | X | X | X | O | X |
|  | Log message | None | O | O | X | X | X | O |
|  |  | "Plan terms changed. Review and confirm the latest version." | X | X | O | X | X | X |
|  |  | "Reconcile the existing order before starting another payment." | X | X | X | O | X | X |
|  |  | "Subscription storage is unavailable. Retry later." | X | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | B | A | A | A | N |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |
