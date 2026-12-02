# Department Management – Test Cases

| Item | Value |
| --- | --- |
| Feature | Department Management |
| Test requirement | Verify that system administrator can create, edit and delete department |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F25 | Verify that the System Administrator can create a department | 1. Open **Departments** (`/workspace/<slug>/admin/departments`).<br>2. Click **Create Department**.<br>3. Enter **Department Code**, **Department Name** and **Department Description & Responsibilities**.<br>4. Select a job position and click **Add Job Position**.<br>5. Click **Create Department**. | - Toast **Department Created** is displayed.<br>- The new department is listed with status **ACTIVE**.<br>- **Total Departments** increases by 1. | - Signed in as the System Administrator.<br>- The workspace has job positions. |
| TC-WF01-F26 | Verify that the System Administrator can edit a department | 1. Open **Departments** (`/workspace/<slug>/admin/departments`).<br>2. Click **Edit Department** on a department.<br>3. Change the name, description or connected job positions.<br>4. Click **Save Changes**. | - Toast **Department Updated** is displayed.<br>- The department row shows the new values. | - Signed in as the System Administrator.<br>- At least one department exists. |
| TC-WF01-F27 | Verify that the System Administrator can delete a department | 1. Open **Departments** (`/workspace/<slug>/admin/departments`).<br>2. Click **Delete Department** on a department.<br>3. Click **Delete Department** in the confirmation dialog. | - Toast **Department Removed** is displayed.<br>- The department is removed from the list.<br>- Members of the department have no department assigned. | - Signed in as the System Administrator.<br>- At least one department exists. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID; `X` marks values not used.

Test data: code `ENG-QA`, name `Quality Assurance`.

### TC-WF01-F25 – Create department

| Function Code | TC-WF01-F25 | Function Name | Create department |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can create a department | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 6 | 2 / 2 / 2 | 6 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O | O |
|  | Department Code | `ENG-QA` | O | O | X | O | O | X |
|  |  | `eng-qa` (lowercase) | X | X | O | X | X | X |
|  |  | 15 characters | X | X | X | X | X | O |
|  | Department Name | `Quality Assurance` | O | O | O | X | X | X |
|  |  | Empty | X | X | X | O | X | X |
|  |  | Spaces only | X | X | X | X | O | X |
|  |  | 80 characters | X | X | X | X | X | O |
|  | Job position | None | O | X | O | O | O | O |
|  |  | One added | X | O | X | X | X | X |
| **Confirm** | Return | Department listed, **ACTIVE**, **Total Departments** +1 | O | X | X | X | X | O |
|  |  | Department listed with the job position, **Connected Job Positions** +1 | X | O | X | X | X | X |
|  |  | Department listed with code `ENG-QA` | X | X | O | X | X | X |
|  |  | Dialog stays open, not created | X | X | X | O | O | X |
|  | Exception | None | O | O | O | O | O | O |
|  | Log message | "Created Quality Assurance (ENG-QA) successfully." | O | O | O | X | X | X |
|  |  | "Created <name> (<code>) successfully." | X | X | X | X | X | O |
|  |  | "Please fill out this field." | X | X | X | O | X | X |
|  |  | "Department name and unique code are required." | X | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | A | A | B |
| | Passed / Failed | |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |

### TC-WF01-F26 – Edit department

| Function Code | TC-WF01-F26 | Function Name | Edit department |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can edit a department | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 5 | 3 / 1 / 1 | 5 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O | O |
|  | Department Name | Changed to `QA & Testing` | O | X | X | X | X |
|  |  | Unchanged | X | O | O | X | O |
|  |  | Spaces only | X | X | X | O | X |
|  | Job position | Unchanged | O | X | X | O | O |
|  |  | One added | X | O | X | X | X |
|  |  | One removed (**Remove connection**) | X | X | O | X | X |
|  | Action | Click **Save Changes** | O | O | O | O | X |
|  |  | Click **Cancel** | X | X | X | X | O |
| **Confirm** | Return | Row shows the new name | O | X | X | X | X |
|  |  | Row shows the added job position | X | O | X | X | X |
|  |  | Row no longer shows the removed job position | X | X | O | X | X |
|  |  | Dialog stays open, not saved | X | X | X | O | X |
|  |  | Dialog closed, department unchanged | X | X | X | X | O |
|  | Exception | None | O | O | O | O | O |
|  | Log message | None | X | X | X | X | O |
|  |  | "Successfully modified <name> in the organization catalog." | O | O | O | X | X |
|  |  | "Department name and unique code are required." | X | X | X | O | X |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | N | A | B |
| | Passed / Failed | |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |

### TC-WF01-F27 – Delete department

| Function Code | TC-WF01-F27 | Function Name | Delete department |
| --- | --- | --- | --- |
| Created By | | Executed By | |
| Lines of code | | Lack of test cases | |
| Test requirement | Verify that the System Administrator can delete a department | | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 4 | 2 / 0 / 2 | 4 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Server connected | O | O | O | O |
|  | Department | Without members | O | X | O | X |
|  |  | With assigned members | X | O | X | X |
|  |  | Only department in the workspace | X | X | X | O |
|  | Action | Click **Delete Department** in the dialog | O | O | X | O |
|  |  | Click **Cancel** | X | X | O | X |
| **Confirm** | Return | Department removed, **Total Departments** −1 | O | X | X | X |
|  |  | Department removed, members have no department | X | O | X | X |
|  |  | Dialog closed, department still listed | X | X | O | X |
|  |  | "No departments created yet" | X | X | X | O |
|  | Exception | None | O | O | O | O |
|  | Log message | None | X | X | O | X |
|  |  | "<name> has been removed from the directory." | O | O | X | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | B |
| | Passed / Failed | |  |  |  |  |
| | Executed Date | |  |  |  |  |
| | Defect ID | |  |  |  |  |
