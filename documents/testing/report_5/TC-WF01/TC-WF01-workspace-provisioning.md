# Workspace Provisioning – Test Cases

| Item | Value |
| --- | --- |
| Feature | Workspace provisioning |
| Test requirement | Verify if system can provide a complete workspace to guest |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F13 | Verify that the system creates the workspace and System Administrator account for the guest | 1. Open the **Sign in** page (`/login`).<br>2. Fill the registered login email and password.<br>3. Fill the authenticator code.<br>4. Click **Sign in**. | - The System Administrator signs in successfully.<br>- The user is redirected to `/workspace/<slug>/admin/dashboard` of the registered workspace address. | - The registration is complete with MFA enrolled.<br>- A payment order exists for this registration. |
| TC-WF01-F14 | Verify that the system applies the paid subscription plan to the workspace | 1. Sign in as the System Administrator.<br>2. Open **Organization subscription** (`/workspace/<slug>/admin/subscription`).<br>3. Review **Current plan**, **Current subscription period** and **Used / allocated seats**. | - **Current plan** shows the paid plan.<br>- **Current subscription period** starts at the payment time and lasts the plan duration.<br>- **Used / allocated seats** shows `0 / <plan seats>`. | - The payment is confirmed and the workspace is ready. |
| TC-WF01-F15 | Verify that the system imports the organization structure into the workspace | 1. Sign in as the System Administrator.<br>2. Open **Departments** (`/workspace/<slug>/admin/departments`).<br>3. Review the department list. | - The departments and job positions from the registration structure file are displayed.<br>- The workspace becomes ready only after the import succeeds. | - The payment is confirmed.<br>- An organization structure file was imported in the registration **Business details** step (if any). |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used. Test data: Starter 20 seats, Growth 50 seats, Enterprise 200 seats, 1 month each.

### TC-WF01-F13 – Create workspace

| Function Code | TC-WF01-F13 | Function Name | Create workspace and System Administrator |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the system creates the workspace and System Administrator account for the guest | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 4 | 1 / 2 / 1 | 4 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O |
|  |  | Registration complete, MFA enrolled | O | O | O | O |
|  | Payment | Pending | X | O | X | X |
|  |  | Payment confirmed | O | X | O | O |
|  | Setup | Not started | X | O | X | X |
|  |  | In progress | X | X | O | X |
|  |  | Completed | O | X | X | X |
|  |  | Failed | X | X | X | O |
|  | Credentials | Registered email, password, valid authenticator code | O | O | O | O |
|  | Action | Click **Sign in** | O | O | O | O |
| **Confirm** | Return | Redirect to `/workspace/<slug>/admin/dashboard` | O | X | X | X |
|  |  | Stays on **Sign in**, error displayed | X | O | O | O |
|  | Exception | None | O | X | X | X |
|  |  | FORBIDDEN | X | O | O | O |
|  | Log message | None | O | X | X | X |
|  |  | "No active, ready workspace membership is available. Resume onboarding or contact your administrator." | X | O | O | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | A | B | A |
| | Passed / Failed | |  |  |  |  |
| | Executed Date | |  |  |  |  |
| | Defect ID | |  |  |  |  |

### TC-WF01-F14 – Apply subscription

| Function Code | TC-WF01-F14 | Function Name | Apply paid subscription to workspace |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the system applies the paid subscription plan to the workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 4 | 2 / 1 / 1 | 4 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | X |
|  |  | Server disconnected | X | X | X | O |
|  |  | Signed in as System Administrator | O | O | O | O |
|  | Paid plan | Starter | O | X | X | O |
|  |  | Growth | X | O | X | X |
|  |  | Enterprise | X | X | O | X |
|  | Action | Open `/workspace/<slug>/admin/subscription` | O | O | O | O |
| **Confirm** | Return | Starter, 1 calendar month, seats `0 / 20` | O | X | X | X |
|  |  | Growth, 1 calendar month, seats `0 / 50` | X | O | X | X |
|  |  | Enterprise, 1 calendar month, seats `0 / 200` | X | X | O | X |
|  |  | Error alert displayed | X | X | X | O |
|  | Exception | None | O | O | O | X |
|  |  | Network error | X | X | X | O |
|  | Log message | None | O | O | O | X |
|  |  | "Unable to connect to the server. Please check your connection and try again." | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | A |
| | Passed / Failed | |  |  |  |  |
| | Executed Date | |  |  |  |  |
| | Defect ID | |  |  |  |  |

### TC-WF01-F15 – Import organization structure

| Function Code | TC-WF01-F15 | Function Name | Import organization structure |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the system imports the organization structure into the workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 4 | 1 / 1 / 2 | 4 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O |
|  |  | Payment confirmed | O | O | O | O |
|  | Structure file | Imported at registration | O | X | O | O |
|  |  | Not imported | X | O | X | X |
|  | Import | Succeeded | O | O | X | X |
|  |  | Retrying | X | X | O | X |
|  |  | Failed after 5 attempts | X | X | X | O |
|  | Action | Open `/workspace/<slug>/admin/departments` | O | O | X | X |
|  |  | Open `/guest/checkout?order=<orderId>` | X | X | O | O |
| **Confirm** | Return | Imported departments and job positions listed | O | X | X | X |
|  |  | "No departments created yet" | X | O | X | X |
|  |  | Setting up workspace, no **Enter workspace** | X | X | O | X |
|  |  | Setup failed, failure code `CATALOG_IMPORT_FAILED` | X | X | X | O |
|  | Exception | None | O | O | O | O |
|  | Log message | None | O | O | O | X |
|  |  | "Processing needs attention. Your recorded payment is preserved. Refresh the status or contact your platform administrator with the order number." | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | B | B | A |
| | Passed / Failed | |  |  |  |  |
| | Executed Date | |  |  |  |  |
| | Defect ID | |  |  |  |  |
