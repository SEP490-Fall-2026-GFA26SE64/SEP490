# User Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | User Management |
| Test requirement | Verify creating, edit and deactivate organization's member account. |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F16 | Verify that the System Administrator can create a member account | 1. Open **User Accounts** (`/workspace/<slug>/admin/users`).<br>2. Click **Create User**.<br>3. Fill **Full name** and **Email**.<br>4. Select an **Organization role**.<br>5. Assign a **Department** and **Job position**.<br>6. Click **Send activation link**. | - The toast **Invitation sent** is displayed.<br>- The new user is listed with status **Awaiting activation**.<br>- An activation email is sent to the user. | - Signed in as the System Administrator.<br>- The subscription is active and seats are available.<br>- The workspace has active departments and job positions. |
| TC-WF01-F17 | Verify that the System Administrator can edit a member account | 1. Open **User Accounts** (`/workspace/<slug>/admin/users`).<br>2. Click **Edit** on a member.<br>3. Update **Full name**, **Organization role**, **Department** or **Job position**.<br>4. Click **Save changes**. | - The toast **User saved** is displayed.<br>- The member row shows the updated details.<br>- **Email** cannot be changed. | - Signed in as the System Administrator.<br>- The subscription is active.<br>- The organization has an active member account. |
| TC-WF01-F18 | Verify that the System Administrator can deactivate a member account | 1. Open **User Accounts** (`/workspace/<slug>/admin/users`).<br>2. Click **Deactivate** on an active member.<br>3. In **Confirm membership change**, click **Confirm**. | - The toast **Membership updated** is displayed.<br>- The member status changes to **Inactive** and the seat is released.<br>- The deactivated member can no longer sign in to the workspace. | - Signed in as the System Administrator.<br>- The workspace is not suspended.<br>- The organization has an active member account. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used. Test data: `employee01@lotus-digital.example.com`, Department `ENG - Engineering`, Job position `Software Developers`.

### TC-WF01-F16 – Create member

| Function Code | TC-WF01-F16 | Function Name | Create member account |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can create a member account | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 / 2 / 2 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  |  | Seats available | O | O | O | O | O | X |
|  |  | Seat limit reached | X | X | X | X | X | O |
|  | Email | New email | O | O | X | X | O | O |
|  |  | Existing account email | X | X | O | X | X | X |
|  |  | Invited < 60 seconds ago | X | X | X | O | X | X |
|  | Organization role | Employee | O | X | O | O | O | O |
|  |  | L&D Manager | X | O | X | X | X | X |
|  | Department | `ENG - Engineering` | O | O | O | O | O | O |
|  | Job position | `Software Developers` | O | X | O | O | X | O |
|  |  | Empty | X | O | X | X | O | X |
|  | Action | Click **Send activation link** | O | O | O | O | X | X |
|  |  | Click **Create User** | X | X | X | X | X | O |
| **Confirm** | Return | **Invitation sent**, status **Awaiting activation** | O | O | X | X | X | X |
|  |  | Error displayed in **Create User** | X | X | O | O | X | X |
|  |  | **Send activation link** disabled | X | X | X | X | O | X |
|  |  | **Create User** disabled | X | X | X | X | X | O |
|  | Exception | None | O | O | X | X | O | O |
|  |  | CONFLICT | X | X | O | O | X | X |
|  | Log message | None | O | O | X | X | O | X |
|  |  | "An account already exists for this email." | X | X | O | X | X | X |
|  |  | "An activation is pending. Wait before resending." | X | X | X | O | X | X |
|  |  | "Seat limit reached. Upgrade subscription to add more users." | X | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | A | B | A | B |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F17 – Edit member

| Function Code | TC-WF01-F17 | Function Name | Edit member account |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can edit a member account | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 3 / 2 / 1 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  |  | Subscription active | O | O | O | O | O | X |
|  |  | Subscription expired | X | X | X | X | X | O |
|  |  | Member changed by another session | X | X | X | O | X | X |
|  | Full name | Updated name | O | X | X | O | X | X |
|  |  | Unchanged | X | O | O | X | X | O |
|  |  | Empty | X | X | X | X | O | X |
|  | Organization role | Unchanged | O | O | X | O | O | O |
|  |  | Employee → Expert | X | X | O | X | X | X |
|  | Department / Job position | Unchanged | O | X | O | O | O | O |
|  |  | Changed to another active pair | X | O | X | X | X | X |
|  | Action | Click **Save changes** | O | O | O | O | O | X |
|  |  | Open **User Accounts** | X | X | X | X | X | O |
| **Confirm** | Return | **User saved**, row updated | O | O | O | X | X | X |
|  |  | Error displayed in **Edit User** | X | X | X | O | X | X |
|  |  | Not saved, **Full name** required | X | X | X | X | O | X |
|  |  | **Edit** disabled | X | X | X | X | X | O |
|  | Exception | None | O | O | O | X | O | O |
|  |  | CONFLICT | X | X | X | O | X | X |
|  | Log message | None | O | O | O | X | X | O |
|  |  | "Membership changed. Refresh and retry." | X | X | X | O | X | X |
|  |  | "Please fill out this field." | X | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | A | A | B |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F18 – Deactivate member

| Function Code | TC-WF01-F18 | Function Name | Deactivate member account |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can deactivate a member account | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 1 / 2 / 2 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  |  | Member changed by another session | X | X | X | O | X |
|  | Member | Active Employee | O | O | X | O | X |
|  |  | Last active Administrator | X | X | O | X | X |
|  |  | Deactivated Employee | X | X | X | X | O |
|  | Action | Click **Deactivate**, then **Confirm** | O | X | X | O | X |
|  |  | Click **Deactivate**, then **Cancel** | X | O | X | X | X |
|  |  | Hover **Deactivate** | X | X | O | X | X |
|  |  | Member signs in at `/login` | X | X | X | X | O |
| **Confirm** | Return | **Membership updated**, status **Inactive** | O | X | X | X | X |
|  |  | Dialog closed, status **Active** | X | O | X | X | X |
|  |  | **Deactivate** disabled | X | X | O | X | X |
|  |  | Error displayed in **Confirm membership change** | X | X | X | O | X |
|  |  | Stays on **Sign in**, error displayed | X | X | X | X | O |
|  | Exception | None | O | O | O | X | X |
|  |  | CONFLICT | X | X | X | O | X |
|  |  | FORBIDDEN | X | X | X | X | O |
|  | Log message | None | O | O | X | X | X |
|  |  | "The last active Administrator must remain." | X | X | O | X | X |
|  |  | "Membership changed. Refresh and retry." | X | X | X | O | X |
|  |  | "No active, ready workspace membership is available. Resume onboarding or contact your administrator." | X | X | X | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | B | B | A | A |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |
