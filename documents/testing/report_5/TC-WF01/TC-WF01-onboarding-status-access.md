# Onboarding Status and Access – Test Cases

| Item | Value |
| --- | --- |
| Feature | Onboarding Status and Access |
| Test requirement | Verify and track onboarding status and access to the workspace |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F10 | Verify that the System Administrator can track the onboarding status | 1. Open `/guest/checkout?order=<orderId>`.<br>2. Review **What happens next**: **Subscription activation** and **Workspace readiness**.<br>3. Wait for the page to refresh (every 3 seconds). | - **Subscription activation** and **Workspace readiness** show the current status.<br>- The status updates automatically until the workspace is ready.<br>- **Enter workspace** is displayed only when the subscription is activated and the workspace is ready. | - The registration is complete and the browser has the registration session.<br>- A payment order exists for this registration. |
| TC-WF01-F11 | Verify that the System Administrator can enter the workspace | 1. On **Your workspace is taking shape**, click **Enter workspace**. | - The registration session is exchanged for a workspace session.<br>- The user is redirected to `/workspace/<slug>/admin/subscription`. | - The order is **Payment confirmed**, **Subscription activated** and **Workspace ready**. |
| TC-WF01-F12 | Verify that only permitted users can access the workspace | 1. Open a workspace URL `/workspace/<slug>/<page>`.<br>2. Review the displayed page. | - A signed-in member of an active, paid workspace can open the page.<br>- Other users are redirected to sign in or shown an access message. | - The organization workspace `<slug>` has been created. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used. Passed/Failed, Executed Date and Defect ID are filled in when the tests are run.

### TC-WF01-F10 – Track onboarding status

| Function Code | TC-WF01-F10 | Function Name | Track onboarding status |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can track the onboarding status | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 2 / 2 / 1 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  |  | Registration session | O | O | O | O | X |
|  |  | No registration session | X | X | X | X | O |
|  | Payment | Pending | X | X | O | X | X |
|  |  | Payment confirmed | O | O | X | O | O |
|  | Setup | In progress | O | X | X | X | X |
|  |  | Completed | X | O | X | X | O |
|  |  | Failed | X | X | X | O | X |
|  |  | Not started | X | X | O | X | X |
|  | Action | Open `/guest/checkout?order=<orderId>` | O | O | O | O | O |
| **Confirm** | Return | Not activated / Setting up workspace, **Refresh setup status** displayed | O | X | X | X | X |
|  |  | Subscription activated / Workspace ready, **Enter workspace** displayed | X | O | X | X | X |
|  |  | Not activated / Workspace not ready, no **Enter workspace** | X | X | O | X | X |
|  |  | Setup failed, warning with failure code, **Refresh setup status** displayed | X | X | X | O | X |
|  |  | **Resume registration** link displayed | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O |
|  | Log message | None | O | O | X | X | X |
|  |  | "Complete your payment" | X | X | O | X | X |
|  |  | "Processing needs attention. Your recorded payment is preserved. Refresh the status or contact your platform administrator with the order number." | X | X | X | O | X |
|  |  | "Sign in to view your saved registration and payment." | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | A | A |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |

### TC-WF01-F11 – Enter workspace

| Function Code | TC-WF01-F11 | Function Name | Enter workspace after onboarding |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can enter the workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 4 | 1 / 2 / 1 | 4 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O |
|  |  | Workspace ready | O | O | O | X |
|  |  | Setup in progress | X | X | X | O |
|  | Session | Registration session valid | O | X | X | O |
|  |  | Signed out in another tab | X | O | X | X |
|  |  | Account deactivated | X | X | O | X |
|  | Action | Click **Enter workspace** | O | O | O | X |
|  |  | Open order page only | X | X | X | O |
| **Confirm** | Return | Redirect to `/workspace/<slug>/admin/subscription` | O | X | X | X |
|  |  | Stays on order page, **Workspace sign in** and **Resume registration** links displayed | X | O | O | X |
|  |  | **Enter workspace** hidden | X | X | X | O |
|  | Exception | None | O | X | X | O |
|  |  | UNAUTHENTICATED | X | O | X | X |
|  |  | FORBIDDEN | X | X | O | X |
|  | Log message | None | O | X | X | O |
|  |  | "Your session is missing, expired or revoked. Sign in again." | X | O | X | X |
|  |  | "This operation is not permitted for the current authentication stage." | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | A | A | B |
| | Passed / Failed | |  |  |  |  |
| | Executed Date | |  |  |  |  |
| | Defect ID | |  |  |  |  |

### TC-WF01-F12 – Workspace access

| Function Code | TC-WF01-F12 | Function Name | Control workspace access |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that only permitted users can access the workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 / 3 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O | O |
|  | User | Organization Administrator of `<slug>` | O | X | O | O | O | O | O |
|  |  | Signed out | X | O | X | X | X | X | X |
|  | Workspace | Active, paid | O | O | O | X | X | X | O |
|  |  | Suspended | X | X | X | O | X | O | X |
|  |  | Subscription expired | X | X | X | X | O | X | X |
|  | URL | `/workspace/<slug>/admin/departments` | O | O | X | O | O | X | X |
|  |  | `/workspace/<other-slug>/admin/departments` | X | X | O | X | X | X | X |
|  |  | `/workspace/<slug>/admin/subscription` | X | X | X | X | X | O | X |
|  |  | `/admin/departments` (no slug) | X | X | X | X | X | X | O |
| **Confirm** | Return | Page opens | O | X | X | X | X | O | X |
|  |  | Redirect to `/login?next=...` | X | O | X | X | X | X | X |
|  |  | **Workspace not found**, **Go to your workspace** displayed | X | X | O | X | X | X | X |
|  |  | **Workspace access**, **Subscription and recovery** link displayed | X | X | X | O | O | X | X |
|  |  | Redirect to `/workspace/<slug>/admin/departments` | X | X | X | X | X | X | O |
|  | Exception | None | O | O | O | X | X | O | O |
|  |  | FORBIDDEN | X | X | X | O | O | X | X |
|  | Log message | None | O | X | X | X | X | O | O |
|  |  | "Redirecting to sign in…" | X | O | X | X | X | X | X |
|  |  | "This workspace does not exist or you do not have access to it." | X | X | O | X | X | X | X |
|  |  | "Workspace access is not permitted for this account and entitlement." | X | X | X | O | O | X | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | A | A | A | B | B | N |
| | Passed / Failed | |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |
