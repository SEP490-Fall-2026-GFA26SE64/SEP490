# Organization Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Organization Management |
| Test requirement | Verify that platform can view and suspend organizations. |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F22 | Verify that the Platform Administrator can view the organizations | 1. Open **Organizations** (`/platform-admin/organizations`).<br>2. Review the statistic cards and the organization list.<br>3. Search by name or select the **All organizations** / **Active** / **Suspended** filter.<br>4. Click **View details** on an organization. | - The cards **Provisioned organizations**, **Active workspace access**, **Suspended workspace access** and **Active subscriptions** are displayed.<br>- Each row shows the organization, System Administrator, subscription and period, and workspace status.<br>- The **Organization details** dialog shows the organization profile, administrators and subscription. | - Signed in as the Platform Administrator.<br>- At least one organization is provisioned. |
| TC-WF01-F23 | Verify that the Platform Administrator can suspend an organization's workspace | 1. Open **Organizations** (`/platform-admin/organizations`).<br>2. Click **Suspend workspace** on an active organization.<br>3. Click **Confirm suspension** in the **Suspend workspace?** dialog. | - The dialog closes.<br>- **Workspace access** of the organization changes to **Suspended**.<br>- The **Suspended workspace access** count increases by 1.<br>- The action button changes to **Reactivate**. | - Signed in as the Platform Administrator.<br>- The organization's workspace access is **Active**. |
| TC-WF01-F24 | Verify that members of a suspended organization cannot access the workspace | 1. Sign in as a member of the suspended organization.<br>2. Open a workspace page (`/workspace/<slug>/...`). | - The **Workspace access** page is displayed instead of the requested page.<br>- The member cannot use workspace functions. | - The organization's workspace access is **Suspended**.<br>- The member account is active. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used.

### TC-WF01-F22 – View organizations

| Function Code | TC-WF01-F22 | Function Name | View organizations |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the Platform Administrator can view the organizations | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 4 / 2 / 1 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O | X |
|  |  | Server disconnected | X | X | X | X | X | X | O |
|  | User | Platform Administrator | O | O | O | O | O | X | O |
|  |  | Organization Administrator | X | X | X | X | X | O | X |
|  | Search | Empty | O | X | O | O | X | O | O |
|  |  | Existing organization name | X | O | X | X | X | X | X |
|  |  | Not matching any organization | X | X | X | X | O | X | X |
|  | Filter | **All organizations** | O | O | X | O | O | O | O |
|  |  | **Suspended** | X | X | O | X | X | X | X |
|  | Action | Open `/platform-admin/organizations` | O | O | O | X | O | O | O |
|  |  | Click **View details** | X | X | X | O | X | X | X |
| **Confirm** | Return | Statistic cards and organization list displayed, 10 per page | O | X | X | X | X | X | X |
|  |  | Only matching organizations listed | X | O | X | X | X | X | X |
|  |  | Only **Suspended** organizations listed | X | X | O | X | X | X | X |
|  |  | **Organization details** dialog: profile, administrators, subscription | X | X | X | O | X | X | X |
|  |  | "No organizations match your search or filter." | X | X | X | X | O | X | X |
|  |  | **Workspace access** page displayed | X | X | X | X | X | O | X |
|  |  | **Unable to complete this operation**, **Try again** displayed | X | X | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O | O | X |
|  |  | Network error | X | X | X | X | X | X | O |
|  | Log message | None | O | O | O | O | O | X | X |
|  |  | "Your authenticated role cannot enter this workspace." | X | X | X | X | X | O | X |
|  |  | "Unable to connect to the server. Please check your connection and try again." | X | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | N | B | A | A |
| | Passed / Failed | |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |

### TC-WF01-F23 – Suspend organization workspace

| Function Code | TC-WF01-F23 | Function Name | Suspend organization workspace |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the Platform Administrator can suspend an organization's workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 2 / 1 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | X |
|  |  | Server disconnected | X | X | X | X | O |
|  | Workspace access | Active | O | O | O | X | O |
|  |  | Suspended | X | X | X | O | X |
|  | Action | Click **Suspend workspace** in the list | O | X | O | X | O |
|  |  | Click **Suspend workspace** in **Organization details** | X | O | X | X | X |
|  |  | Click **Confirm suspension** | O | O | X | X | O |
|  |  | Click **Cancel** | X | X | O | X | X |
| **Confirm** | Return | **Workspace access**: Suspended, count +1 | O | O | X | X | X |
|  |  | Dialog closed, status unchanged | X | X | O | X | X |
|  |  | **Reactivate** displayed, no **Suspend workspace** | X | X | X | O | X |
|  |  | **Unable to complete this operation** in the dialog | X | X | X | X | O |
|  | Exception | None | O | O | O | O | X |
|  |  | Network error | X | X | X | X | O |
|  | Log message | None | X | X | O | O | X |
|  |  | "Workspace access will be blocked. Subscription periods will not change." | O | O | X | X | X |
|  |  | "Unable to connect to the server. Please check your connection and try again." | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | B | A |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |

### TC-WF01-F24 – Suspended workspace access

| Function Code | TC-WF01-F24 | Function Name | Block suspended workspace access |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that members of a suspended organization cannot access the workspace | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 1 / 2 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  | Workspace access | Active | O | X | X | X | X |
|  |  | Suspended | X | O | O | O | O |
|  | User | Organization Administrator | O | O | X | O | O |
|  |  | Employee | X | X | O | X | X |
|  | URL | `/workspace/<slug>/admin/dashboard` | O | O | X | X | X |
|  |  | `/workspace/<slug>/employee/overview` | X | X | O | X | X |
|  |  | `/workspace/<slug>/admin/users` | X | X | X | O | X |
|  |  | `/workspace/<slug>/admin/subscription` | X | X | X | X | O |
| **Confirm** | Return | Page opens | O | X | X | X | O |
|  |  | **Workspace access** page displayed | X | O | O | O | X |
|  | Exception | None | O | X | X | O | O |
|  |  | FORBIDDEN | X | O | O | X | X |
|  | Log message | None | O | X | X | X | O |
|  |  | "Workspace access is not permitted for this account and entitlement." | X | O | O | X | X |
|  |  | "Your authenticated role cannot enter this workspace." | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | A | A | B | B |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |
